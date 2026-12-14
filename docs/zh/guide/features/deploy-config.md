# 部署配置

站点通过 GitHub Pages 发布 `docs/` 目录，配置里和部署路径直接相关的是 `deploy.baseUrl` 与 `deploy.subPath`。**默认留空即可工作**，不需要额外开关。

## 配置

| 配置项 | 所在文件 | 默认值 | 说明 |
| :--- | :--- | :--- | :--- |
| `deploy.baseUrl` | `docs/config/site.config.js` | `''` | 站点根地址，结尾必须带 `/`；留空按当前访问地址自动推断 |
| `deploy.subPath` | `docs/config/site.config.js` | `''` | 仓库根是否带子目录；**当前代码没有读取此键**，保留备用 |
| `deploy.yml` 发布源 | `.github/workflows/deploy.yml` | `path: "./docs"` | 只上传 `docs/` 作为 Pages artifact |
| `repository.owner` / `name` | `docs/config/site.config.js` | `novasheep` / `Document` | 影响编辑跳转、评论仓库与 `repo` 链接 |

## 开关

部署配置没有对应的功能开关。`deploy.yml` 在推送到 `main` 且改动涉及 `docs/**` 或工作流本身时触发，也可以在 Actions 页面手动触发。`features.config.js` 里没有和部署相关的键；`rss`、`sitemap` 目前处于关闭状态，也没有生成 feed 或 sitemap 的脚本。

## 三种 Pages 地址

| 类型 | 地址形态 | `baseUrl` 示例 |
| :--- | :--- | :--- |
| 用户站 / 组织站（仓库名 `用户名.github.io`） | `https://用户名.github.io/` | `https://用户名.github.io/` |
| 项目站（普通仓库） | `https://用户名.github.io/仓库名/` | `https://用户名.github.io/仓库名/` |
| 自定义域名 | `https://example.com/`（或带子路径） | `https://example.com/` |

当前仓库是项目站：`head` 在 `main`，仓库名 `Document`，默认地址是 `https://novasheep.github.io/Document/`。

## `baseUrl` 留空的自动推断规则

`bootstrap.js` 的 `resolveBaseUrl()` 逻辑：

1. 如果 `deploy.baseUrl` 非空：返回它；末尾没有 `/` 会自动补一个。
2. 如果为空：取 `window.location.pathname`，去掉末尾的文件名，只保留目录部分；再拼上 `window.location.origin`。

实际效果：

- 访问 `https://user.github.io/repo/#/guide/` → pathname 是 `/repo/` → `baseUrl` 为 `https://user.github.io/repo/`；
- 访问 `http://localhost:3000/#/` → pathname 是 `/` → `baseUrl` 为 `http://localhost:3000/`；
- 访问 `https://example.com/docs/index.html#/` → pathname 去掉 `index.html` 后是 `/docs/` → `baseUrl` 为 `https://example.com/docs/`。

因此「留空」对项目站、用户站、自定义域名、本地预览都适用，换域名不用改配置，这也是注释里推荐留空的原因。只有一种情况需要显式填写：站点通过与非根路径不同的路由、反向代理或 CDN 重写暴露，导致浏览器地址栏的 pathname 不能反映真实目录时。

`bootstrap.js` 还导出 `Document.baseUrl` 和 `Document.assetUrl(path)`，用于把相对站点根的路径拼成绝对地址。目前插件里基本用的是相对站点根的写法（如 `fetch('./assets/music/local.json')`、`assets/js/plugins/...`），没有统一走 `assetUrl`。

## 子路径部署为什么要注意

docsify 是 hash 路由，页面地址里的路径部分（`/Document/`）始终不变；所有资源都以 `index.html` 所在目录为基准解析。子路径部署时容易踩的点：

- **绝对路径开头要带子路径**：Markdown 里写成 `/guide/x.md` 的链接，经过 docsify 路由处理通常没问题，但手写 HTML、script、img 的 `/assets/...` 会直接指到域名根目录，项目站会 404。仓库里本来就是这么处理的：`docsify-config.js` 注入的是 `assets/js/plugins/...` 相对路径，`docs/index.html` 用 `config/...`、`assets/...` 相对路径。
- **带子目录的路径映射**：如果仓库不是发布 `docs/`，而是发布仓库根、站点放在 `/docs/` 下，就需要处理「仓库根路径是否带子目录」；`deploy.subPath` 就是为此预留的字段，但当前没有代码读取它，自动推断也不会用到它，所以现在按 `docs/` 作为 Pages 根部署是最省心的。
- **OAuth 回调**：回调地址是 `location.origin + location.pathname`，项目站会得到 `https://user.github.io/repo/`，注册 OAuth App 时要填同样的地址，包括末尾 `/`。
- **自定义 404**：hash 路由刷新页面不会请求深层路径，一般不需要配置 404.html。
- **`.nojekyll`**：`docs/.nojekyll` 是空文件，告诉 Pages 不要用 Jekyll 处理，否则 `_sidebar.md`、`_coverpage.md` 等下划线开头文件会被忽略。

## 部署链路

```text
本地改 docs/ → 提交并推送到 main
            → Actions 触发 deploy.yml
            → upload-pages-artifact 上传 ./docs
            → deploy-pages 发布
            → 访问 https://<owner>.github.io/<repo>/
```

首次部署前要在仓库 **Settings → Pages** 把 **Source** 设为 **GitHub Actions**。`deploy.yml` 需要 `pages: write` 和 `id-token: write` 权限，缺少会报 `Resource not accessible by integration`。

## 常见问题

| 现象 | 排查 |
| :--- | :--- |
| 页面样式丢失、脚本 404 | 是否用了 `/assets/...` 绝对路径；项目站要带仓库名前缀 |
| 刷新后页面正常但子页面 404 | 检查是否误用了 `routerMode: 'history'`；当前是 hash 路由 |
| 换自定义域名后请求旧地址 | `baseUrl` 留空时按当前地址推断，通常不用改；若写死了旧域名，清空即可 |
| OAuth 回调报 redirect_uri 不匹配 | OAuth App 里的回调地址要与站点根地址完全一致，含末尾 `/` 和仓库名 |
| 部署成功但内容旧 | Pages 有缓存，等一两分钟；配置和 Markdown 也可以 `Ctrl+F5` 强制刷新 |

## 与自定义域名相关的顺序

1. 在仓库 Settings → Pages 的 Custom domain 填域名，保存；
2. 等 GitHub 签发证书；
3. 把 `site.config.js` 的 `deploy.baseUrl` 留空或改成新域名（带 `/`）；
4. 改了 `baseUrl` 后，OAuth App 的回调地址和 giscus 不需要跟着改，但页内编辑的 `repository`、评论的 `giscus.repo` 是独立配置，不受部署地址影响。
