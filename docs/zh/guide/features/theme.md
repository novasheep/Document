# 主题与深浅色模式

控制站点主色、侧边栏宽度、默认明暗模式和右上角的切换按钮。**默认开启**，开箱即用，不需要外部服务。

## 配置

| 配置项 | 所在文件 | 默认值 | 说明 |
| :--- | :--- | :--- | :--- |
| `theme.mode` | `docs/config/site.config.js` | `'auto'` | 初始模式：`auto` 跟随系统、`light`、`dark` |
| `theme.primaryColor` | `docs/config/site.config.js` | `'#42b883'` | 主色，注入为 CSS 变量 `--theme-color` |
| `theme.darkModeToggle` | `docs/config/site.config.js` | `true` | 是否显示右上角切换按钮；设为 `false` 时 `theme.js` 直接返回 |
| `theme.sidebarWidth` | `docs/config/site.config.js` | `'300px'` | 侧边栏宽度，注入为 CSS 变量 `--sidebar-width` |
| `darkMode` | `docs/config/features.config.js` | `true` | 深色切换插件开关，关闭后不加载 `theme.js` |

注意：`--sidebar-width` 虽然由 `bootstrap.js` 写进了根元素，但当前样式表用的是固定值（例如 `00-base.css` 里 `.content { left: 300px; }`），没有引用这个变量，所以改 `sidebarWidth` 暂时不会改变侧边栏宽度，需要同步改 CSS。

## 开关

开关是 `features.config.js` 里的 `darkMode`，默认 `true`。关闭后：

- 不注入 `assets/js/plugins/theme.js`；
- 右上角没有太阳/月亮按钮；
- 初始主题仍由 `bootstrap.js` 的 `applyTheme()` 按 `theme.mode` 应用，系统明暗变化时也会更新根元素的 `dark-scheme`；但 `body.theme-dark` 会一直不存在，而样式表里不少组件级深色规则写的是 `body.theme-dark ...`，所以关掉后深色模式只生效一部分（变量变暗、部分标题和表格没有跟着反色）。要的是完整深色效果，保留 `darkMode: true`。

如果只想隐藏按钮但保留深色能力，把 `site.config.js` 里的 `theme.darkModeToggle` 设为 `false`：`theme.js` 加载后直接返回，不注入按钮；但这也意味着 `body.theme-dark` 不会被加，和直接关 `darkMode` 的效果相同。

## 深色模式原理

站点深色模式靠两层 class：

- **`html.dark-scheme`**：由 `bootstrap.js` 在页面最早期根据 localStorage 的 `docsify-theme` 或 `theme.mode` 加上；`docs/index.html` 的 `<head>` 里还有一段内联脚本，在 CSS 加载前先把 `dark-scheme` 恢复，避免刷新时闪白。
- **`body.theme-dark`**：由 `theme.js` 在应用/切换时加到 `body` 上，样式表里大部分深色规则写的是 `body.theme-dark ...`。

`00-base.css` 里同时用 `body.theme-dark, html.dark-scheme body` 定义了一套深色 CSS 变量，所以只要根元素带 `dark-scheme`，颜色变量就会切到深色；`theme.js` 负责把 `body.theme-dark` 也同步上，保证第三方组件和 iframe（如 giscus）能读到。

切换按钮的优先级：localStorage 里的 `docsify-theme`（`dark` / `light`）> `theme.mode` > 系统 `prefers-color-scheme`。点按钮会写入 `docsify-theme`，之后覆盖系统设置。

## 改配色

最小改法：改 `theme.primaryColor`。`bootstrap.js` 会在启动时执行 `root.style.setProperty('--theme-color', theme.primaryColor)`，覆盖 `:root` 里的默认值。所有引用 `var(--theme-color)` 的地方（侧边栏激活状态、链接、按钮、代码块强调、标签云等）会跟着变。

如果还要改深色模式下的主色、背景、文字等，改 `docs/assets/css/00-base.css`：

- `:root { ... }` 定义浅色变量；
- `body.theme-dark, html.dark-scheme body { ... }` 定义深色变量，例如深色主色默认是 `#4ec99a`，浅色主题色 `#42b883` 在深色下会略亮一点。

常见变量：`--theme-color`、`--theme-soft`、`--bg`、`--text-main`、`--text-body`、`--border-soft`、`--code-bg`、`--table-border`。改这些比逐个覆盖组件颜色更省事。

## 其他说明

- 封面页会重建 `.app-nav`，`theme.js` 会在每次 `doneEach` 补回按钮；
- 切换主题时 `theme.js` 会给 `iframe.giscus-frame` 发 `postMessage` 同步 giscus 配色；
- `theme.mode` 和按钮的区别：`mode` 是初始值，用户点过按钮后以 localStorage 为准；
- 关闭深色模式想彻底去掉深色样式，可以删掉 `00-base.css` 里的深色变量块，否则系统或旧缓存仍可能触发。

## 开关与按钮的组合

| 设置 | 结果 |
| :--- | :--- |
| `darkMode: false` | 不加载 `theme.js`，无按钮；初始主题仍按 `mode` 生效 |
| `darkMode: true` + `darkModeToggle: false` | 加载 `theme.js` 但立即返回，无按钮 |
| `darkMode: true` + `darkModeToggle: true` | 有按钮，可手动切换并记忆 |
