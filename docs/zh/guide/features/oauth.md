# GitHub OAuth

为页内编辑提供「点一下按钮、在 GitHub 官方页面授权」的登录方式。**默认关闭**，要让链路跑起来需要你自己注册 OAuth App、部署一个换令牌的小服务。配合 [页内在线编辑](/zh/guide/features/editor.md) 使用。

## 配置

| 配置项 | 所在文件 | 默认值 | 说明 |
| :--- | :--- | :--- | :--- |
| `onlineEditor` | `docs/config/features.config.js` | `false` | 编辑功能总开关，关闭时 OAuth 入口也不会出现 |
| `oauth.clientId` | `docs/config/services.config.js` | `''` | OAuth App 的 Client ID，前端可见，可以公开 |
| `oauth.exchangeUrl` | `docs/config/services.config.js` | `''` | 你自建的令牌交换服务地址（推荐） |
| `oauth.allowPublicProxy` | `docs/config/services.config.js` | `false` | 是否允许使用第三方公共 CORS 代理 |
| `oauth.scope` | `docs/config/services.config.js` | `'public_repo'` | 授权申请的 scope，写公开仓库足够 |
| `oauth.proxyUrl` | 仅旧版 `window.__GITHUB_OAUTH.proxyUrl` | 无 | 公共代理地址，`services.config.js` 里目前没有这个默认项 |

`client_secret` 永远不要写进前端配置，它只放在 Worker 的环境变量里。

## 为什么需要一个小服务

GitHub 的令牌端点 `https://github.com/login/oauth/access_token` 不返回 CORS 头，浏览器里的静态站点直接 `fetch` 拿不到结果；传统流程还要求 `client_secret`，放进前端等于公开泄露。所以纯静态站点换令牌必须经过一个服务端转发：前端只发 `code` 和 PKCE 的 `code_verifier`，服务端拿着 `client_secret` 去换，再把 `access_token` 返回给浏览器。

## 授权流程

1. 点「页内编辑」→「使用 GitHub 授权」。`editor.js` 生成 64 位 `verifier` 和 20 位 `state`，存进 localStorage，计算 `S256` challenge，在新标签页打开 `https://github.com/login/oauth/authorize`。
2. GitHub 授权后带着 `?code=&state=` 跳回站点根地址。常驻脚本 `docs/config/../assets/js/core/oauth-callback.js`（实际路径 `docs/assets/js/core/oauth-callback.js`）把授权码写进 localStorage 的 `docsify-edit-code`，清掉地址栏 query，再跳回原来的 hash 路由。
3. 原页面收到 `storage` 事件后调用 `exchangeCode()`，以 `application/x-www-form-urlencoded` POST 到 `oauth.exchangeUrl`，参数是 `client_id`、`code`、`redirect_uri`、`code_verifier`。
4. 转发服务返回 JSON 里的 `access_token`，编辑器校验身份和写权限后进入编辑状态。

PKCE 的意义是：授权码即使泄露，没有本地保存的 `verifier` 也换不出 token。

## 注册 OAuth App

1. 打开 <https://github.com/settings/developers>，点 **New OAuth App**。
2. **Homepage URL** 和 **Authorization callback URL** 填站点根地址，例如 `https://<owner>.github.io/<repo>/`。回调地址必须与浏览器实际地址完全一致，末尾带 `/`；本地调试可以另建一个 App，回调填 `http://localhost:3000/`。
   代码里回调用的是 `location.origin + location.pathname`，不包含 hash，所以不需要带 `#/...`。
3. 注册后复制 **Client ID** 填进 `services.oauth.clientId`。可以再生成一个 Client secret 给 Worker 用。

## 自建 Cloudflare Worker

仓库的 `oauth/worker.js` 就是现成的转发服务，免费额度对个人站点足够。`oauth/README.md` 有网页控制台和 wrangler 两种部署方式：

1. 把 `oauth/worker.js` 部署成 Worker；
2. 在 Worker 的环境变量里配置 `GITHUB_CLIENT_SECRET`（Secret）和 `ALLOWED_ORIGIN`（站点来源，如 `https://<owner>.github.io`）；
3. 把 Worker 地址填进 `services.oauth.exchangeUrl`。

Worker 只接受 POST，会按 CORS 头返回 `ALLOWED_ORIGIN`，响应里只保留 `access_token`、`token_type`、`scope`。

> **当前实现有一处不一致：** `editor.js` 用 `application/x-www-form-urlencoded` 提交，而 `worker.js` 用 `request.json()` 读取请求体，直接部署会返回 `invalid_json`。两端对齐即可：把 Worker 改成 `await request.formData()`（或 `URLSearchParams(await request.text())`）读取，或者让前端改发 JSON。部署前请先确认这一点。
>
> `oauth/README.md` 里「把配置填进 `docs/index.html` 的 `window.__GITHUB_OAUTH`」也已过期，现在应该填 `docs/config/services.config.js` 的 `oauth` 段。

## 为什么默认关闭公共代理

`allowPublicProxy` 默认是 `false`。公共 CORS 代理由第三方提供，请求会经过别人的服务器，可能被记录，也可能随时限流或下线；把它作为默认回退等于把登录链路交给不可控的基础设施。需要用时得显式打开，并且代码里还要求存在 `proxyUrl`（只从旧的 `window.__GITHUB_OAUTH.proxyUrl` 或手动加的 `services.oauth.proxyUrl` 读取，光打开 `allowPublicProxy` 并不会生效），所以推荐还是走 `exchangeUrl`。

## 开关

开关是 `features.config.js` 里的 `onlineEditor`，默认 `false`。关闭后 `editor.js` 不加载，不会出现「使用 GitHub 授权」按钮，也不会发起登录或换令牌请求；源码里的 `oauth-callback.js` 虽常驻加载，但没有 `code` 参数时直接返回。没配 `clientId` 或没有可用的换令牌通道时，`canExchangeToken()` 为假，编辑器自动退回令牌弹窗或 github.dev。

## 安全提醒

- 只申请 `public_repo`，不要为省事扩大 `scope`；
- 前端拿到的 `access_token` 会先存 sessionStorage，再写 localStorage（详见编辑指南），撤销要在 GitHub 设置里操作；
- Worker 的 `ALLOWED_ORIGIN` 按你的站点域名填，避免被别的网站当成免费换令牌通道。
