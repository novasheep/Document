# 页内在线编辑

在页面上直接改当前这篇 Markdown，保存后通过 GitHub API 提交到仓库。**默认开启**，凭据留空时会优雅降级（退回令牌方式），所以可以安全地保持开启。

## 配置

| 配置项 | 所在文件 | 默认值 | 说明 |
| :--- | :--- | :--- | :--- |
| `onlineEditor` | `docs/config/integrations.config.js` | `true` | 编辑功能开关，打开后加载 `editor.js` |
| `repository.owner` | `docs/config/site.config.js` | `'novasheep'` | 提交目标的仓库 owner |
| `repository.name` | `docs/config/site.config.js` | `Document` | 仓库名 |
| `repository.branch` | `docs/config/site.config.js` | `'main'` | 提交到哪个分支，也用于编辑链接 |
| `oauth.clientId` | `docs/config/services.config.js` | `''` | GitHub OAuth App 的 Client ID |
| `oauth.exchangeUrl` | `docs/config/services.config.js` | `''` | 自建令牌交换服务地址，见 [GitHub OAuth](/zh/guide/features/oauth.md) |
| `oauth.allowPublicProxy` | `docs/config/services.config.js` | `false` | 是否允许回退到公共 CORS 代理，默认关闭 |
| `oauth.scope` | `docs/config/services.config.js` | `'public_repo'` | 授权申请的权限范围 |

`editor.js` 也兼容旧的 `window.__GITHUB_OAUTH` 对象，但配置中心里的 `oauth` 段优先。

## 开关

开关是 `integrations.config.js` 里的 `onlineEditor`，默认 `true`。关闭后 `editor.js` 不会加载，页面没有编辑按钮，也不会向 GitHub API 发任何请求。`assets/js/core/oauth-callback.js` 是常驻脚本，但它只在地址栏带 `code` 或 `error` 参数时才执行，平时零动作。

打开后，正文右上角（紧跟字数统计）会出现一排按钮：**页内编辑**、**网页编辑**、**在线编辑**，已授权时多一个**退出**。旁边的胶囊开关可以把这排按钮收起或展开，状态记在 localStorage 的 `docsify-edit-ui`。

## 三种编辑方式

### 1. GitHub 官方授权（推荐）

需要同时配好 `oauth.clientId` 和可用的令牌交换通道（`oauth.exchangeUrl`）。点「页内编辑」后进入授权对话框，点「使用 GitHub 授权」会在新标签页打开 GitHub 授权页；同意后由 `oauth-callback.js` 把授权码存进 localStorage，再回到原页面换取令牌，直接进入编辑器。

授权只申请 `public_repo`。保存时用 `PUT /repos/{owner}/{repo}/contents/{path}` 提交，提交通过后浏览器会稍等片刻自动刷新，等 Actions 部署完成。

### 2. 细粒度访问令牌

没有配置 OAuth，或 OAuth 不可用时，点「页内编辑」会弹出令牌输入框。到 <https://github.com/settings/personal-access-tokens/new> 新建一个 Fine-grained token：

- **Repository access** 只选 `owner/name`；
- **Permissions → Contents** 设为 **Read and write**；
- 其他权限可以都不给。

令牌前缀需要是 `github_pat_` 或 `ghp_`，插件会先调 `GET /repos/{owner}/{repo}` 校验 `permissions.push`，再调 `GET /user` 拿登录名。账号对仓库没有写权限时会直接提示失败。

### 3. 跳转到 github.dev / GitHub 网页

不需要令牌。**在线编辑**打开 `https://github.dev/{owner}/{repo}`（整个仓库的浏览器版 VS Code）；**网页编辑**打开 `https://github.com/{owner}/{repo}/edit/{branch}/{path}`。两者都依赖你在浏览器里已登录 GitHub，改动需要自己提交。适合只偶尔改一次、不想给站点授权的场景。

## 权限要求

无论走 OAuth 还是令牌，都要求当前 GitHub 账号对 `owner/name` 有 push 权限。公开仓库用 `public_repo` 或 Contents 读写权限即可；私有仓库要另外调整 OAuth scope 和令牌权限。

## 令牌存储：需要说清楚的地方

源码 `saveToken()` 会把令牌同时写进 **localStorage 和 sessionStorage**，键是 `docsify-edit-token`。也就是说：

- 关掉标签页只会清掉 sessionStorage 那一份，localStorage 仍然保留，下次打开页面会自动校验并复用；
- 点「退出」或清浏览器站点数据，只是删掉本地保存的副本；
- **令牌本身在 GitHub 侧依然有效**，直到过期或被撤销。要真正作废，必须到 GitHub 账号设置里撤销：Fine-grained token 在 <https://github.com/settings/personal-access-tokens>，OAuth 授权在 <https://github.com/settings/applications>。

旧弹窗文案里「令牌保存在本标签页的 sessionStorage 中」与现在的实现不一致，以本节说明为准。OAuth 的 `code_verifier`、`state`、授权码存在 localStorage（键分别是 `docsify-oauth-verifier`、`docsify-oauth-state`、`docsify-edit-code`），换完令牌后授权码会被清掉。

## 保存时的提醒

- 409 表示文件已被别处修改，需要退出重进，避免覆盖别人的提交；
- 401 表示令牌失效，插件会清掉本地令牌；
- 编辑区是 textarea，本身不渲染 Markdown，但右侧会实时预览；`Ctrl/Cmd+S` 保存，`Esc` 退出，Tab 插入两个空格；
- 保存提交的消息默认是 `docs: 更新 <文件路径>`，可以在 `saveFile()` 里调整。
