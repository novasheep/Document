# giscus 评论

给文章底部挂一个 GitHub Discussions 评论区，评论数据存在你自己的仓库里。**默认开启**，凭据留空时会优雅降级（只显示占位提示），所以可以安全地保持开启。

## 配置

| 配置项 | 所在文件 | 默认值 | 说明 |
| :--- | :--- | :--- | :--- |
| `comments` | `docs/config/integrations.config.js` | `true` | 评论总开关，打开后加载 `comments.js` |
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

开关是 `integrations.config.js` 里的 `comments`，默认 `true`。关闭时 `docsify-config.js` 不会注入 `assets/js/plugins/comments.js`，页面不插入 giscus 的 `client.js`，也不会发出任何 giscus 请求，文章底部没有评论区。打开后如果 `repoId` 或 `categoryId` 还空着，插件只显示占位提示，同样不会加载 giscus。

封面页和 `/stats/` 统计页不显示评论区，其余页面会在正文末尾追加 `#page-comments` 容器。

## 接入步骤

1. 打开仓库的 **Settings → General**，在 Features 里勾选 **Discussions**。
2. 打开 <https://github.com/apps/giscus>，安装到你的仓库，授予它读写 Discussions 的权限。
3. 打开 <https://giscus.app/zh-CN>，填仓库名、选分类、映射方式选 **specific**，页面会给出 `data-repo-id` 和 `data-category-id`。
4. 把仓库名、两个 ID、分类名填进 `docs/config/services.config.js` 的 `giscus` 段。
5. `integrations.config.js` 里的 `comments` 默认已是 `true`，确认开启即可，刷新页面。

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
- 唯一性：同一路由只挂一次脚本，路由变化时移除旧容器重建；`mountedFor` 记录已挂载的路由，避免重复注入。
- 发第一条评论时才会创建 Discussion；控制台里出现 `Discussion not found` 只是还没人评论，不是错误。
- 评论区需要的 `repo` 必须是公开仓库，否则访客看不到讨论。

## 评论不显示怎么查

1. 打开浏览器控制台，看有没有 `giscus is not installed`：有的话是第二步 App 没装到对应仓库。
2. 看到 `Discussion not found` 不用慌，这是还没人发过言，第一条评论发出后才会创建讨论串。
3. 检查 `giscus.repo` 与 `giscus.repoId` 是否属于同一个仓库；换了仓库要重新在 giscus.app 生成。
4. 检查 `services.config.js` 里的 `category` 和 `categoryId` 是否对应同一个分类，分类被删或改名都会挂不上。
5. 页面是 `file://` 直接打开时不会工作，必须走 HTTP 服务（`preview.bat` 或 `python -m http.server`）。

## 备注

- 源码头部的注释和占位提示里还留着 `docs/index.html` 中 `GISCUS` 配置、`enabled: true` 的旧说法；当前实际读取的是 `docs/config/services.config.js` 的 `giscus` 段，开关在 `integrations.config.js`。
- 占位提示里的「详细步骤见 评论配置指南」链接指向旧路径 `#/guide/comment`，中文站点应访问 `/zh/guide/features/comment.md`。
- 想改 giscus 的颜色，最省事的是跟随全局明暗（默认行为）；要固定主题，可在 `comments.js` 里把 `theme` 改成 `light`、`dark` 或 `preferred_color_scheme`。
- 评论数据存在仓库的 Discussions 标签页，想删、想锁跟普通讨论一样操作。
