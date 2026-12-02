# GitHub 官方授权登录（OAuth App + Worker）

站点是纯静态托管（GitHub Pages），而 GitHub 的令牌端点 `/login/oauth/access_token`
不返回 CORS 头、且传统流程要求 `client_secret`，所以**必须有一个很小的服务端**帮忙换令牌。
这里用 Cloudflare Workers 免费额度（每天 10 万次请求，个人博客完全够用）实现一次性配置。

配好之后：点「编辑」→ 弹出 GitHub 官方授权窗口 → 点 `Authorize` → 直接在本页改 Markdown，
保存即提交到仓库并触发 Actions 部署。**不再需要手动粘贴访问令牌。**

---

## 一、注册 OAuth App（约 2 分钟）

1. 打开 <https://github.com/settings/developers> → `New OAuth App`
2. 三个必填项这样填：

   | 字段 | 值 |
   | --- | --- |
   | Application name | `Document 文档站（自用）`，随便起 |
   | Homepage URL | `https://novasheep.github.io/Document/` |
   | Authorization callback URL | `https://novasheep.github.io/Document/` |

   > 回调地址必须和站点根地址**完全一致**（末尾带 `/`）。本地调试时可以再建一个
   > OAuth App，回调地址填 `http://127.0.0.1:3280/`。

3. 点 `Register application`，页面上的 **Client ID** 就是下面要填的值。
   （`Client secrets` 里可以再生成一个 secret，用不用都行，见第二步。）

## 二、部署令牌交换 Worker（约 3 分钟）

### 方式 A：网页控制台（不用装任何工具）

1. 打开 <https://dash.cloudflare.com/> → `Workers & Pages` → `Create` → `Worker`
2. 起个名字（例如 `document-oauth`），把本目录 `worker.js` 的内容整段粘贴进去，`Deploy`
3. 进入该 Worker 的 `Settings` → `Variables and Secrets`，添加：

   | 名称 | 类型 | 值 |
   | --- | --- | --- |
   | `GITHUB_CLIENT_SECRET` | Secret | OAuth App 页面里生成的 Client secret |
   | `ALLOWED_ORIGIN` | Text | `https://novasheep.github.io` |

   只填 `GITHUB_CLIENT_ID` + 前端带 PKCE 也能换到令牌，但加上 secret 更稳妥。
4. 记下 Worker 的地址，形如 `https://document-oauth.<你的子域>.workers.dev`

### 方式 B：命令行

```bash
npm i -g wrangler
cd oauth
wrangler init --name document-oauth   # 选“Use existing worker”，指向 worker.js
wrangler secret put GITHUB_CLIENT_SECRET
wrangler deploy
```

## 三、填进 `docs/index.html`

文件顶部有一段配置：

```js
window.__GITHUB_OAUTH = {
    clientId: '',          // 第一步拿到的 Client ID
    exchangeUrl: '',       // 第二步的 Worker 地址
    scope: 'public_repo'
};
```

填好 `clientId` 与 `exchangeUrl` 后提交，等下这次部署完成：
「编辑」弹窗会只剩一个 **使用 GitHub 授权** 按钮，走的就是 GitHub 官方授权页。

## 四、安全说明

- 授权只申请 `public_repo`（写公开仓库所需的最小权限），令牌存在**当前标签页**的
  `sessionStorage` 里，关掉标签页即失效，不会写进 localStorage。
- 提交前会用 `GET /repos/{owner}/{repo}` 校验 `permissions.push`，没有写权限的账号
  即使授权成功也不能保存。
- PKCE（S256）保证授权码只能被发起授权的这个浏览器换取令牌；即使授权码泄露，
  没有 `code_verifier` 也换不出 token。
- Worker 只接受 `POST` 且限制了 `ALLOWED_ORIGIN`，不是通用的开放代理。

## 五、没配置 OAuth 时怎么办

不填这两个值也能用：弹窗会回退到「在 GitHub 中编辑此页」（跳 `github.dev`，
用你已登录的 GitHub 会话，无需令牌），以及可选的手动令牌方式。
