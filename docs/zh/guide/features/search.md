# 全文搜索

在侧边栏顶部提供本地全文搜索框，检索标题和正文。**默认开启**，使用 docsify 自带的 search 插件，索引保存在浏览器 localStorage，不依赖后端。

## 配置

| 配置项 | 所在文件 | 默认值 | 说明 |
| :--- | :--- | :--- | :--- |
| `search` | `docs/config/features.config.js` | `true` | 搜索开关 |
| `searchPaths` | `docs/assets/js/core/docsify-config.js` | 见下方列表 | 需要建索引的站点路径 |
| `search.depth` | `docs/assets/js/core/docsify-config.js` | `6` | 索引到几级标题，越大越细也越慢 |
| `search.maxAge` | `docs/assets/js/core/docsify-config.js` | `86400000` | 索引缓存时长，单位毫秒，默认一天 |
| `search.placeholder` | `docs/assets/js/core/docsify-config.js` | `{'/zh/': '搜索', '/': 'Search'}` | 搜索框占位文字，按路径前缀匹配 |
| `search.noData` | `docs/assets/js/core/docsify-config.js` | `{'/zh/': '找不到结果', '/': 'No Results'}` | 无结果提示 |
| `count.*` | `docs/assets/js/core/docsify-config.js` | `language: 'chinese'` | 字数统计配置，不属于搜索但同处一处 |

## 开关

开关是 `features.config.js` 里的 `search`，默认 `true`。关闭后：

- `docsify-config.js` 不会加载 `docsify@4/lib/plugins/search.min.js`；
- 不会生成 `$docsify.search` 配置；
- 侧边栏没有搜索框，不会请求任何 Markdown 文件来建立索引。

修改 `searchPaths` 后，旧的搜索索引还在 localStorage 里，可能没有立刻生效。可以清掉站点 localStorage，或者等 `maxAge` 过期后刷新。

## 可搜索路径怎么改

路径写在 `docs/assets/js/core/docsify-config.js` 的 `searchPaths` 数组里，当前是：

```javascript
var searchPaths = [
    '/', '/blog/', '/blog/demo/', '/showcase/',
    '/guide/', '/guide/features/',
    '/zh/', '/zh/blog/', '/zh/blog/demo/', '/zh/showcase/',
    '/zh/guide/', '/zh/guide/features/'
];
```

这是被搜索的目录（或文件）前缀列表，和 docsify 的路径一致：`/` 对应 `docs/README.md`，`/zh/` 对应 `docs/zh/README.md`。新增一个栏目时：

1. 把新栏目目录加进 `searchPaths`，比如新开 `/notes/`；
2. 如果它只在某个语言下，例如 `/zh/notes/`，也加进去；
3. 刷新页面并清一次索引缓存。

也可以把 `search.paths` 设成 `'auto'`，让 docsify 从侧边栏链接自动收集路径，不过本项目当前用手写列表，便于控制范围。

注意 `/guide/features/` 和 `/zh/guide/features/` 都在列表里，新增功能文档后不需要改这里；但如果你新建了分区目录，忘了加就会搜不到。

## 中英文 placeholder

`placeholder` 和 `noData` 都是「路径前缀 → 文案」的对象，docsify 会用当前页面路径去匹配。当前：

- 访问 `/zh/...` 页面显示「搜索」「找不到结果」；
- 其他页面显示 `Search` / `No Results`。

英文页面是根路径，所以 `/` 作为兜底键必须保留。想改成中文优先、英文也保留，顺序无关，按前缀匹配即可。

## 搜索行为

- 输入框固定在侧边栏顶部，`/`、`Ctrl+K`、`Cmd+K` 可以聚焦搜索框；
- 结果按标题命中权重高于正文排序，正文里会高亮关键词；
- 索引在 `mounted` 时构建，按 `searchPaths` 逐个拉取 Markdown 并解析，标题层级由 `depth: 6` 决定；
- 结果只包含标题和片段，本身不展示全文；索引缓存键是 `docsify.search.index` 和 `docsify.search.expires`。

## 常见问题

| 现象 | 排查 |
| :--- | :--- |
| 新文章搜不到 | 确认目录在 `searchPaths` 中，清站点缓存后再试，或确认文件名拼写 |
| 英文页显示中文「搜索」 | 检查 `placeholder` 的路径前缀，根路径页面应匹配 `/` |
| 搜索框完全没出现 | 检查 `search` 开关和 CDN 是否被拦截 |
| 搜索结果里出现旧内容 | 清除 localStorage 中 `docsify.search.*` 后刷新 |
