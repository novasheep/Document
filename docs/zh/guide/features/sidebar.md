# 侧边栏与导航

左侧目录树来自每一个 Markdown 目录下的 `_sidebar.md`，支持多级分组和折叠记忆。**默认开启**，由 `loadSidebar: true` 驱动，折叠能力由 `sidebarFold` 开关控制。

## 配置

| 配置项 | 所在文件 | 默认值 | 说明 |
| :--- | :--- | :--- | :--- |
| `sidebarFold` | `docs/config/features.config.js` | `true` | 侧边栏折叠插件开关 |
| `navigation.collapsibleGroups` | `docs/config/site.config.js` | `true` | 设为 `false` 时 `sidebar-fold.js` 直接返回，功能等同关闭 |
| `navigation.auto2top` | `docs/config/site.config.js` | `true` | 切换页面后自动回到顶部，映射为 `$docsify.auto2top` |
| `navigation.pagination` | `docs/config/site.config.js` | `true` | 上下篇分页，与 `features.pagination` 同时为真才生效 |
| `navigation.expandActive` | `docs/config/site.config.js` | `true` | 保留字段，当前 `sidebar-fold.js` 不读取；当前页所在分组总是展开 |
| `subMaxLevel` | `docs/assets/js/core/docsify-config.js` | `0` | 侧边栏是否附带文章内标题；`0` 表示不附带 |

另外 `loadSidebar: true` 打开侧边栏，`alias` 把任意子目录的 `_sidebar.md` 都映射回对应语言的根侧边栏：`/.*/_sidebar.md` → `/_sidebar.md`，`/zh/(.*)/_sidebar.md` → `/zh/_sidebar.md`。

## 开关

开关是 `features.config.js` 里的 `sidebarFold`，默认 `true`。关闭后：

- `docsify-config.js` 不注入 `assets/js/plugins/sidebar-fold.js`；
- 侧边栏仍由 docsify 正常渲染，但不会把分组改造成可折叠标题，也没有展开/收起箭头；
- 不读写 localStorage 的 `docsify-nav-fold-v2`。

把 `navigation.collapsibleGroups` 设为 `false` 的效果相同，只是脚本会被加载但立刻返回。

## `_sidebar.md` 怎么写

每个语言根目录各有一份：英文 `docs/_sidebar.md`、中文 `docs/zh/_sidebar.md`。写法是普通的 Markdown 嵌套列表：

```markdown
- [首页](README.md)
- 快速开始
    - [五分钟上手](guide/getting-started.md)
    - [目录结构](guide/structure.md)
- 功能配置
    - [功能总览](guide/features/README.md)
    - 阅读体验
        - [全文搜索](guide/features/search.md)
        - [深浅色主题](guide/features/theme.md)
```

规则：

- 带链接的 `- [文字](路径)` 是可点击条目；
- 没有链接的 `- 分组名` 下面缩进一层，就是分组；
- 分组下面还可以继续嵌分组，层级不限；当前样式给了一级到四级不同字号；
- 入口文件必须存在，否则 CI 的 `check_links.py` 会报死链；
- 独立 HTML 页面（作品集）用 `':ignore'` 标记，例如 `[农历新年倒计时](showcase/new-year-countdown.html ':ignore')`，让 docsify 不要把它当站内 Markdown 路由；
- 路径相对于站点根目录解析，英文和中文侧边栏都按各自根目录写。

新增页面后要手动在对应语言的 `_sidebar.md` 里补一行，站点不会自动生成目录。

## 折叠机制

`sidebar-fold.js` 在每次 `doneEach` 和 `mounted` 后处理 `.sidebar-nav`：

1. **准备分组**：找到带直接子 `ul` 的 `li`，把标题文字提取出来做成 `.fold-title`，右侧放一个箭头 `.fold-arrow`。带链接的分组标题本身就是链接，点标题跳转，点箭头才折叠；纯文字分组的整行标题可点。
2. **初始状态**：
   - 一级分组（根级 `li`）加 `flat-group`，永远展开、不显示箭头，也不可折叠；
   - 当前页所在的分组（包含 `.active` 链接）强制展开；
   - 更深层级如果 localStorage 里有记录就按记录，没有记录默认收起。
3. **记忆状态**：折叠/展开时把「从根到当前分组的标题路径」作为 key 写入 localStorage 的 `docsify-nav-fold-v2`，值为 `0`（收起）或 `1`（展开）。用标题路径而不是索引，侧边栏重排后状态也不会串。
4. **重新渲染**：用 `MutationObserver` 监听侧边栏变化，检测到分组数量多于已生成的标题数时重建，避免 docsify 重绘后失去折叠。

## `subMaxLevel` 怎么调

`docsify-config.js` 里的 `subMaxLevel: 0` 表示侧边栏只显示 `_sidebar.md` 的内容，不在下面展开当前文章的小标题。如果想显示文章内标题，把它改成大于 1 的数字（例如 `2`），docsify 会在侧边栏底部追加 `.app-sub-sidebar`；折叠插件会跳过这类子目录（选择器里排除了 `.app-sub-sidebar`）。

注意 `subMaxLevel` 改动后可能让侧边栏变长，和 `sidebarFold` 的默认收起策略叠加使用时效果需要自己确认。

## 其他导航配置

- `pagination: true`：在正文底部显示「上一章节 / 下一章节」，需要 `features.pagination` 也为 `true`，否则不加载 `docsify-pagination`；英文页的文案是 `Previous` / `Next`，中文是「上一章节 / 下一章节」。
- `navigation.auto2top`：设为 `false` 时切换路由不再自动回到顶部。
- 侧边栏顶部还有搜索框（`search: true` 时）和语言/主题切换按钮，这些由独立插件负责，关闭对应功能后相应元素不会出现。

## 常见问题

| 现象 | 原因 |
| :--- | :--- |
| 折叠箭头不出现 | 检查 `sidebarFold` 是否开启，以及 `navigation.collapsibleGroups` 是否为 `false` |
| 根级分组想折叠 | 当前实现明确不支持，根级固定 `flat-group`，样式隐藏了箭头 |
| 点分组名没反应 | 带链接的分组只有点箭头才折叠，点文字是跳转 |
| 状态记不住 | 可能禁用了 localStorage，或被其他页面重置 |
| 中文页显示英文目录 | 检查是否误用了根目录 `_sidebar.md`；`/zh/` 下应映射到 `/zh/_sidebar.md` |
