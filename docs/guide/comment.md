# 评论配置（giscus）

站点用 [giscus](https://giscus.app) 做评论：评论数据存在本仓库的 GitHub Discussions 里，不需要自建后端、不需要数据库，也没有第三方账号门槛——访客用 GitHub 账号登录即可发言。

## 为什么是 giscus

| 方案 | 需要后端 | 数据归属 | 接入成本 |
| :--- | :--- | :--- | :--- |
| giscus | 否 | 自己的仓库 Discussions | 填两个 ID |
| utterances | 否 | 自己的仓库 Issues | 填两个字段 |
| Disqus | 否 | 第三方 | 广告与隐私问题 |
| 自建 | 是 | 自己 | 需要服务器与运维 |

本站选 giscus，是因为它按页面路径映射讨论串，文章改名后评论不会丢，而且中文界面完整。

## 一次性配置步骤

### 1. 开启 Discussions

仓库 → **Settings** → **General** → 勾选 **Discussions** → **Set up discussions**。

### 2. 安装 giscus App

打开 <https://github.com/apps/giscus> → **Install** → 选择 `novasheep/Document` 仓库（或 All repositories）。

> 这一步授权 giscus 代表访客在你的仓库里创建讨论串，只授予 Discussions 读写权限。

### 3. 在 giscus.app 生成配置

打开 <https://giscus.app/zh-CN>，依次填写：

- **仓库**：`novasheep/Document`（必须是公开仓库）
- **Discussion 分类**：建议新建一个 `Comments` 分类（类型选 **Announcements**，只有维护者能建讨论串，避免垃圾内容）
- **页面 ↔ discussion 映射**：选 `pathname`
- **特性**：开启反应、评论框放顶部（按喜好）

页面下方会生成一段 `<script>`，里面有两个关键值：

```html
data-repo-id="R_kgDOxxxxxxx"
data-category-id="DIC_kwDOxxxxxxxxxx"
```

### 4. 填入站点配置

打开 `docs/index.html`，找到 `GISCUS` 配置块（在最后一个 `function(hook, vm)` 插件里），把两个 ID 填进去并把 `enabled` 改成 `true`：

```javascript
var GISCUS = {
    enabled: true,                       // ← 改成 true
    repo: 'novasheep/Document',
    repoId: 'R_kgDOxxxxxxx',             // ← 粘贴 data-repo-id
    category: 'Comments',
    categoryId: 'DIC_kwDOxxxxxxxxxx',    // ← 粘贴 data-category-id
    mapping: 'pathname',
    strict: '0',
    reactionsEnabled: '1',
    emitMetadata: '0',
    inputPosition: 'top',
    theme: 'light',
    lang: 'zh-CN',
    loading: 'lazy'
};
```

保存 → 双击 `sync.bat` 推送 → Actions 部署完成后刷新页面，每篇文章底部就会出现评论区。

## 未配置时的表现

`enabled` 为 `false` 时，页面底部显示一段虚线占位提示，引导到本页——不会报错，也不会留白。

封面页（`/`）和统计页（`/stats/`）不挂评论区，避免和导航混淆。

## 常见问题

**评论不显示？**
先确认仓库是公开的、Discussions 已开启、giscus App 已安装，再检查浏览器控制台是否有 `giscus` 相关报错。首次加载需要几秒。

**换了主题想改配色？**
把 `theme` 改成 `'light'`、`'dark'`、`'preferred_color_scheme'`，或自定义主题 URL。

**想按标题而不是路径映射？**
把 `mapping` 改成 `'title'`。注意：改标题会导致旧评论失联，一般不建议。

**评论数据在哪？**
仓库的 **Discussions** 标签页，每个页面一个讨论串，可以像普通讨论一样回复、锁定或删除。
