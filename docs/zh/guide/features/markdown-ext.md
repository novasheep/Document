# Markdown 扩展能力

站点在标准 Markdown 之上挂了几个增强插件，覆盖代码块、表格、流程图、数学公式、脚注和图片。**这些增强默认全部开启**，都可以在 `docs/config/features.config.js` 里单独关闭。

## 配置

| 配置项 | 所在文件 | 默认值 | 说明 |
| :--- | :--- | :--- | :--- |
| `codeEnhance` | `docs/config/features.config.js` | `true` | 代码块标题栏、复制、折叠 |
| `tableEnhance` | `docs/config/features.config.js` | `true` | 表格数字右对齐、`^` 纵向合并 |
| `mermaid` | `docs/config/features.config.js` | `true` | Mermaid 流程图 |
| `math` | `docs/config/features.config.js` | `true` | KaTeX 公式与 mhchem 化学式 |
| `zoomImage` | `docs/config/features.config.js` | `true` | 图片点击放大 |
| `wordCount` | `docs/config/features.config.js` | `true` | 字数统计（附带在正文末尾） |
| `pagination` | `docs/config/features.config.js` | `true` | 上下篇分页（与 `navigation.pagination` 联合判断） |
| 脚注增强 | `docs/assets/js/core/docsify-config.js` | 常驻 | `footnote.js` 的 `feature` 为 `null`，没有独立开关 |
| 图片路径修正 | `docs/assets/js/core/docsify-config.js` | 常驻 | `image-path.js`，同样没有独立开关 |

## 开关

这些增强项各自由 `features.config.js` 里的键控制：`codeEnhance`、`tableEnhance`、`mermaid`、`math`、`zoomImage`、`wordCount`、`pagination`，默认都是 `true`。关闭某一项后，`docsify-config.js` 不再注入对应的第三方脚本和样式（例如关 `math` 不加载 KaTeX 的 CSS/JS 和 mhchem，关 `mermaid` 不加载 mermaid 与 docsify-mermaid，关 `zoomImage` 不加载 `zoom-image.min.js`），也不加载对应的自定义插件，页面上不会发起相关请求，对应语法退化成普通 Markdown 或纯文本显示。脚注和图片路径修正是常驻插件，没有独立开关；`footnote.js` 和 `image-path.js` 在 `PLUGIN_FILES` 里的 `feature` 是 `null`，始终加载。

## 各功能开关的影响

| 功能 | 开关 | 关闭后 |
| :--- | :--- | :--- |
| 代码块 | `codeEnhance` | 不加载 `docsify-copy-code` 和 `code-enhance.js`，代码块没有语言标题栏、复制按钮和折叠，恢复成普通 `pre` 样式 |
| 表格增强 | `tableEnhance` | 不加载 `table-enhance.js`，数字列不再自动右对齐，`^` 合并也不会处理，页面显示原来的 `^` 文本 |
| Mermaid | `mermaid` | 不加载 mermaid 和 docsify-mermaid，`mermaid` 代码块只表现为普通代码块，不渲染图 |
| 数学公式 | `math` | 不加载 KaTeX CSS/JS、mhchem 和 `math.js`，`$...$`、`$$...$$` 原样显示 |
| 图片缩放 | `zoomImage` | 不加载 `zoom-image.min.js`，点图片不会放大 |
| 字数统计 | `wordCount` | 不加载 `countable.js`，正文末尾没有字数统计 |
| 脚注 | 无 | 无法通过开关关闭；`footnote.js` 始终加载 |

## 代码块

用三个反引号加语言标识即可：

```bash
python -m http.server 3000 --directory docs
```

`code-enhance.js` 会在每个代码块顶部插入 `.code-head`，包含 macOS 风格圆点、语言名、**复制**按钮和折叠箭头。语言名来自语言标识，常见映射有 `js` → JavaScript、`ts` → TypeScript、`py` → Python、`sh`/`bash` → Shell/Bash、`yml` → YAML、`md` → Markdown，不认识的标识会原样大写。点击标题栏折叠代码，点「复制」从当前代码块取文本（优先 Clipboard API，失败回退 `execCommand`）。`docsify-copy-code` 自己生成的原生按钮会被隐藏，避免重复。

## 表格增强

纯数字（支持加减号、千分位、小数、百分号）的 `td` 会自动加 `.num` 类并右对齐；表头 `th` 不参与。想跳过某一格，显式写居中或右对齐即可，例如 `| :---: |`。

纵向合并：在单元格里写 `^`，表示与上一行同列合并：

```markdown
| 分类 | 条目 | 说明 |
| :--- | :--- | :--- |
| 写文章 | 新建 Markdown | 放到 `docs/blog/年份/` |
| ^ | 补侧边栏 | 在 `_sidebar.md` 加一行 |
```

插件会向上找可合并的同列单元格，把上方单元格 `rowSpan +1` 并移除当前单元格。如果上面没有可合并的单元格或标签不同（`th` / `td`），这个 `^` 会原样保留。插件会在渲染后多次尝试，并用 `MutationObserver` 监听正文变化，保证动态更新后的表格也能处理。

## Mermaid

把代码块语言写成 `mermaid`，站点会加载 `mermaid@11` 与 `docsify-mermaid`，初始化时设置 `startOnLoad: false`，由插件接管渲染。流程图、时序图、类图、甘特图等都可以用：

```mermaid
flowchart LR
    A[写 Markdown] --> B{推送到 main}
    B -->|是| C[Actions 部署]
    B -->|否| D[继续修改]
```

关闭 `mermaid` 后，上面这段只会显示成普通代码。

## KaTeX / mhchem

行内公式用 `$...$`，块级公式用 `$$...$$`，插件在 `beforeEach` 阶段替换成 KaTeX 的 HTML；加载了 `mhchem` 扩展，所以 `\ce{...}` 化学式也能渲染。

```markdown
行内：$E = mc^2$

块级：
$$
\int_0^1 x^2 \, dx = \frac{1}{3}
$$
```

纯数字的 `$100` 不会被当成公式（正则排除了纯数字和空内容）；公式渲染出错时显示 `.katex-error` 提示而不是整页报错。KaTeX 的 CSS 由 `math` 开关控制，关闭后公式源码原样显示。行内 `$` 匹配不跨行，若正文里有普通美元符号需要自己转义或避免成对出现。

## 脚注

语法是标准的 `[^id]` 引用和 `[^id]: 内容` 定义。`footnote.js` 在渲染前把引用替换成上标链接，渲染后把定义转成 `.footnote` 区块并加返回箭头；点击链接会在同页平滑滚动，不会刷新页面。

```markdown
正文里写[^1]。

[^1]: 脚注内容写在这里，页面底部会自动生成跳转链接。
```

## 图片缩放与路径

图片使用普通 Markdown 语法，`zoomImage` 开启时点击可放大查看。`image-path.js` 常驻，负责把文章里的相对图片路径按当前路由目录补全成绝对路径，避免子目录文章里 `./images/a.png` 被解析到错误位置；`http(s)://` 开头、`//` 开头或以 `/` 开头的地址不会被改写。

## 常见组合提醒

- 代码块里的 `$...$` 会先被 math 插件的 `beforeEach` 处理，代码块里想保留美元符号，避免写成成对的行内公式；
- 表格里的 `^` 是保留语法，想显示字面量 `^` 可以放到行内代码里；
- Mermaid 与 `codeEnhance` 同时开启时，Mermaid 代码块会被渲染成图，不会留在代码块标题栏里。
