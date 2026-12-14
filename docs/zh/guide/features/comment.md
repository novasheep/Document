# giscus 评论

给文章底部挂一个 GitHub Discussions 评论区，评论数据存在你自己的仓库里。**默认关闭**，需要你自己申请 giscus 配置后才能用。

## 配置

| 配置项 | 所在文件 | 默认值 | 说明 |
| :--- | :--- | :--- | :--- |
| `comments` | `docs/config/features.config.js` | `false` | 评论总开关，打开后加载 `comments.js` |
| `giscus.repo` | `docs/config/services.config.js` | `''` | 评论仓库，写成 `用户名/仓库名` |
| `giscus.repoId` | `docs/config/services.config.js` | `''` | giscus 生成的仓库 ID，形如 `R_kgDOxxxxxx` |
| `giscus.category` | `docs/config/services.config.js` | `'Announcements'` | Discussions 分类名 |
| `giscus.categoryId` | `docs/config/services.config.js` | `''` | 分类 ID，形如 `DIC_kwDOxxxxxx` |
| `giscus.mapping` | `docs/config/services.config.js` | `'specific'` | 映射方式，hash 路由下必须保持 `specific` |
| `giscus.strict` | `docs/config/services.config.js` | `'0'` | 是否严格匹配标题 |
| `giscus.inputPosition` | `docs/config/services.config.js` | `'top'` | 评论输入框位置，`top` 或 `bottom` |
| `giscus.lang` | `docs/config/services.config.js` | `'zh-CN'` | giscus 界面语言 |
| `giscus.theme` | `docs/config/services.config.js` | `'preferred_color_scheme'` | 保留字段，当前插件不读取，主题跟随站点明暗自动切换 |

## 开关

开关是 `features.config.js` 里的 `comments`，默认 `false`。关闭时 `docsify-config.js` 不会注入 `assets/js/plugins/comments.js`，页面不插入 giscus 的 `client.js`，也不会发出任何 giscus 请求，文章底部没有评论区。打开后如果 `repoId` 或 `categoryId` 还空着，插件只显示占位提示，同样不会加载 giscus。

封面页和 `/stats/` 统计页不显示评论区，其余页面会在正文末尾追加 `#page-comments` 容器。

## 接入步骤

1. 打开仓库的 **Settings → General**，在 Features 里勾选 **Discussions**。
2. 打开 <https://github.com/apps/giscus>，安装到你的仓库，授予它读写 Discussions 的权限。
3. 打开 <https://giscus.app/zh-CN>，填仓库名、选分类、映射方式选 **specific**，页面会给出 `data-repo-id` 和 `data-category-id`。
4. 把仓库名、两个 ID、分类名填进 `docs/config/services.config.js` 的 `giscus` 段。
5. 把 `features.config.js` 里的 `comments` 改成 `true`，刷新页面。

想先确认前两步是否生效，可以访问：

```text
https://giscus.app/api/discussions/categories?repo=用户名/仓库名
```

返回 `repositoryId` 和分类列表就说明 App 装对了。

## 两个坑

**映射必须用 specific。** 站点是 hash 路由，`location.pathname` 始终是站点根路径，用 `pathname` 映射会让所有文章挤进同一个讨论串。插件会把当前 hash 路由（去掉查询串，例如 `/zh/guide/features/comment.md`）作为 `data-term` 传给 giscus，中英文页面各自独立。

**`data-*` 必须挂在 script 标签上。** giscus 通过 `document.currentScript.dataset` 读配置，写进外层 `div` 不会报错也不生效。插件里是用 `document.createElement('script')` 创建标签后逐个 `setAttribute('data-...')`，自己改代码时保持这个写法。

## 行为说明

- 主题：`comments.js` 根据 `body.theme-dark` 决定初始主题，切换明暗模式时由 `theme.js` 用 `postMessage` 通知 iframe 同步。
- 唯一性：同一路由只挂一次脚本，路由变化时移除旧容器重建；记住逻辑里 `mountedFor` 用来避免重复注入。
- 发第一条评论时才会创建 Discussion；控制台里出现 `Discussion not found` 只是还没人评论，不是错误。
- 评论区需要的 `repo` 必须是公开仓库，否则访客看不到讨论。

## 注意事项

源码里占位提示仍写着「填入 `docs/index.html` 中的 `GISCUS` 配置」，那是旧版说明；当前配置以 `docs/config/services.config.js` 为准。
