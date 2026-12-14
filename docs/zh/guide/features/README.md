# 功能总览

站点内置的功能分成两类：阅读能力，以及评论、页内编辑、音乐这三项集成功能。**所有功能默认全部开启。** 三项集成在凭据缺失时会优雅降级 —— 评论显示占位提示、编辑器退回细粒度令牌、音乐只播本地歌单 —— 所以即使还没配好，默认开启也是安全的。

核心开关在 `docs/config/features.config.js`；评论、编辑、音乐三个集成开关单独放在 `docs/config/integrations.config.js`。关闭之后，对应的脚本、样式和第三方依赖都不会加载，也不会发出任何网络请求 —— 不是把界面藏起来，是真的不加载。

## 默认开启

这些不需要任何配置，开箱就有。

| 功能 | 开关名 | 说明 | 文档 |
| :--- | :--- | :--- | :--- |
| 全文搜索 | `search` | 本地索引，中英文都支持 | [搜索](search.md) |
| 深浅色主题 | `darkMode` | 跟随系统，可手动切换 | [主题](theme.md) |
| 多级侧边栏 | `sidebarFold` | 分组折叠，记住展开状态 | [侧边栏](sidebar.md) |
| 数学公式 | `math` | KaTeX，含 mhchem 化学式 | [Markdown 扩展](markdown-ext.md) |
| 流程图 | `mermaid` | 流程图、时序图、类图 | [Markdown 扩展](markdown-ext.md) |
| 代码增强 | `codeEnhance` | 语言名、复制、折叠 | [Markdown 扩展](markdown-ext.md) |
| 表格增强 | `tableEnhance` | 数字右对齐、`^` 纵向合并 | [Markdown 扩展](markdown-ext.md) |
| 字数统计 | `wordCount` | 页面上显示本页字数 | [Markdown 扩展](markdown-ext.md) |
| 图片缩放 | `zoomImage` | 点击图片放大 | [Markdown 扩展](markdown-ext.md) |
| 上下篇分页 | `pagination` | 按侧边栏顺序 | — |
| 多语言 | `i18n` | 英文在 `/`，中文在 `/zh/` | [多语言](i18n.md) |
| 标签 / 归档 | `tags` `archive` | 由脚本从文章元信息生成 | [标签与归档](tags.md) |
| 自动统计 | `statistics` | 字数、代码量、提交活跃度 | [自动统计](stats.md) |
| 作品集 | `portfolio` | 独立运行的单页 HTML | — |
| 页脚 | `footer` | 文案与链接可配置，**默认关闭** | — |

## 集成功能

默认开启。没有凭据时各自降级，关闭状态下不加载任何相关代码。

| 功能 | 开关名 | 你需要准备 | 文档 |
| :--- | :--- | :--- | :--- |
| giscus 评论 | `comments` | 开启 Discussions、装 giscus App、拿两个 ID | [评论](comment.md) |
| 网页内编辑 | `onlineEditor` | GitHub OAuth App 或细粒度访问令牌 | [编辑器](editor.md) |
| 音乐播放器 | `music` | 音源文件，可选的自建音乐接口 | [音乐](music.md) |

OAuth 的完整配置流程单独讲在 [GitHub OAuth](oauth.md) 里。

## 怎么关掉一个集成功能

改 `docs/config/integrations.config.js`，把那项改成 `false`：

```javascript
window.DOCUMENT_INTEGRATIONS = {
    comments: false,      // 关闭后不加载 giscus
    music: false,         // 关闭后不加载 APlayer
    onlineEditor: false,  // 关闭后不加载编辑器
};
```

然后去对应的配置指南里填凭据。凭据放在 `docs/config/services.config.js`。

## 配置文件的区别

| 文件 | 放什么 | 举例 |
| :--- | :--- | :--- |
| `site.config.js` | 站点自身的信息 | 站点名、作者、仓库、主题色、语言 |
| `features.config.js` | 核心功能开关 | `search: true` |
| `integrations.config.js` | 评论 / 编辑 / 音乐开关 | `music: true` |
| `services.config.js` | 第三方服务凭据 | giscus 的 repoId、OAuth 的 clientId |

## 部署相关

站点地址、子路径、自定义域名的配置方式见 [部署配置](deploy-config.md)。

## 加自己的功能

想加一个模板没有的功能，不建议直接改 `assets/js/core/`。正确做法是在 `docs/assets/js/plugins/` 下新建一个文件：

```javascript
(function () {
    'use strict';
    if (!window.Document) return;

    Document.register('my-feature', 'myFeature', function (hook) {
        hook.doneEach(function () {
            // 在这里操作 DOM
        });
    });
})();
```

然后在 `features.config.js` 里加上 `myFeature: true`，并在 `docsify-config.js` 的 `PLUGIN_FILES` 里登记这个文件。

`Document.register` 会自动去重，重复注册不会绑定两次事件。
