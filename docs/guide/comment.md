# 评论配置（giscus）

站点用 [giscus](https://giscus.app) 做评论：评论数据存在本仓库的 GitHub Discussions 里，不需要自建后端、不需要数据库，也没有第三方账号门槛——访客用 GitHub 账号登录即可发言。

## 为什么是 giscus

| 方案 | 需要后端 | 数据归属 | 接入成本 |
| :--- | :--- | :--- | :--- |
| giscus | 否 | 自己的仓库 Discussions | 填两个 ID |
| utterances | 否 | 自己的仓库 Issues | 填两个字段 |
| Disqus | 否 | 第三方 | 广告与隐私问题 |
| 自建 | 是 | 自己 | 需要服务器与运维 |

本站选 giscus，是因为讨论串与文章一一对应，数据完全存在自己的仓库里，而且中文界面完整。

## 当前配置状态

**已启用。** 本仓库的配置如下：

| 项 | 值 |
| :--- | :--- |
| 仓库 | `novasheep/Document` |
| `repo-id` | `R_kgDOQnof-w` |
| 分类 | `Announcements` |
| `category-id` | `DIC_kwDOQnof-84DMYQj` |
| 映射 | `specific`（按 docsify 路由） |

配置写在 `docs/index.html` 的 `GISCUS` 对象里。

## 一次性配置步骤

> 以下步骤已经完成，留作换仓库或重建站点时的参考。

### 1. 开启 Discussions

仓库 → **Settings** → **General** → 勾选 **Discussions** → **Set up discussions**。

### 2. 安装 giscus App

打开 <https://github.com/apps/giscus> → **Install** → 选择 `novasheep/Document` 仓库（或 All repositories）。

> 这一步授权 giscus 代表访客在你的仓库里创建讨论串，只授予 Discussions 读写权限。

> **验证方法**：访问 `https://giscus.app/api/discussions/categories?repo=novasheep/Document`，返回 JSON 里带 `repositoryId` 和 `categories` 就说明前两步都成功了。如果返回 `giscus is not installed on this repository`，说明 App 没装好。

### 3. 在 giscus.app 生成配置

打开 <https://giscus.app/zh-CN>，依次填写：

- **仓库**：`novasheep/Document`（必须是公开仓库）
- **Discussion 分类**：建议新建一个 `Comments` 分类（类型选 **Announcements**，只有维护者能建讨论串，避免垃圾内容）
- **页面 ↔ discussion 映射**：选 **特定术语（specific）**，不是 pathname

> ⚠️ **映射必须选 `specific`**。本站是 docsify 的 hash 路由，`location.pathname` 永远是 `/Document/`，选 `pathname` 会导致所有文章共用同一个讨论区。

页面下方会生成一段 `<script>`，里面有两个关键值：

```html
data-repo-id="R_kgDOQnof-w"
data-category-id="DIC_kwDOQnof-84DMYQj"
```

### 4. 填入站点配置

打开 `docs/index.html`，找到 `GISCUS` 配置块（在最后一个 `function(hook, vm)` 插件里），填入两个 ID 并确认 `enabled` 为 `true`：

```javascript
var GISCUS = {
    enabled: true,
    repo: 'novasheep/Document',
    repoId: 'R_kgDOQnof-w',                    // ← data-repo-id
    category: 'Announcements',
    categoryId: 'DIC_kwDOQnof-84DMYQj',        // ← data-category-id
    mapping: 'specific',                       // ← 必须 specific
    strict: '0',
    reactionsEnabled: '1',
    emitMetadata: '0',
    inputPosition: 'top',
    theme: 'preferred_color_scheme',
    lang: 'zh-CN',
    loading: 'lazy'
};
```

`data-term` 由插件在运行时按当前路由自动注入（例如 `/blog/2026/site-refactor.md`），每篇文章对应一个独立讨论串。

保存 → 双击 `sync.bat` 推送 → Actions 部署完成后刷新页面，每篇文章底部就会出现评论区。

> **实现细节**：giscus 是从 `document.currentScript.dataset` 读取配置的，所以 `data-*` 属性必须写在 `<script>` 标签上。写在容器 `<div>` 上不会生效——这是很容易踩的坑。

## 未配置时的表现

`enabled` 为 `false` 时，页面底部显示一段虚线占位提示，引导到本页——不会报错，也不会留白。

封面页（`/`）和统计页（`/stats/`）不挂评论区，避免和导航混淆。

## 常见问题

**评论不显示？**
先确认仓库是公开的、Discussions 已开启、giscus App 已安装，再检查浏览器控制台是否有 `giscus` 相关报错。首次加载需要几秒。

**所有文章共用同一个讨论区？**
`mapping` 写成了 `pathname`。docsify 是 hash 路由，`location.pathname` 恒为 `/Document/`，必须改成 `specific`。

**评论区一片空白，控制台报配置缺失？**
`data-*` 属性写到了容器 `<div>` 上。giscus 只从 `document.currentScript.dataset` 读取，必须写在 `<script>` 上。

**换了主题想改配色？**
把 `theme` 改成 `'light'`、`'dark'`、`'preferred_color_scheme'`，或自定义主题 URL。当前用的是 `preferred_color_scheme`，跟随系统深浅色。

**想按标题而不是路由映射？**
把 `mapping` 改成 `'title'`。注意：改标题会导致旧评论失联，一般不建议。

**评论数据在哪？**
仓库的 **Discussions** 标签页，每个页面一个讨论串，可以像普通讨论一样回复、锁定或删除。讨论串在第一条评论发出时才会创建。
