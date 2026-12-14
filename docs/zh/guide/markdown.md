# 写作语法

站点由 docsify 在浏览器里解析 Markdown，没有构建步骤。这页只列**本站真正支持、写作真用得上**的写法，示例可直接复制。

## 标题

```markdown
# 一级标题（每篇只用一次，放第一行）
## 二级标题
### 三级标题
```

一级标题是脚本取文章名的依据（`analyze_docs.py`、`build_tags.py` 都读它）。标题自动生成锚点 ID：英文转小写、去 ASCII 标点、空格换 `-`；中文与全角标点原样保留。`## 目录结构` → `目录结构`，`## Node 与 Python` → `node-与-python`。指定固定锚点：`## 自定义锚点 :id=my-anchor`。

## 强调与列表

```markdown
**粗体**  *斜体*  ***粗斜体***  ~~删除线~~
`行内代码里的 **符号** 不解析`

- 无序项
    - 二级缩进
1. 有序项
- [ ] 未完成（复选框只展示）
- [x] 已完成
```

## 引用

```markdown
> 单行引用
>
> 第二段引用
```

本站支持 docsify 的两种提示块，分别渲染为 `.tip`、`.warn` 样式；`> [!NOTE]` 这类 GitHub callout 不会渲染：

```markdown
!> 重要提示

?> 小贴士
```

## 链接

```markdown
[外部链接](https://docsify.js.org)
[带标题](https://docsify.js.org "hover 提示")
```

站内链接必须写根绝对路径：中文页面用 `/zh/` 开头，英文页面用 `/` 开头。

```markdown
[目录结构](/zh/guide/structure.md)        ← 写在 docs/zh/ 下
[Project structure](/guide/structure.md)  ← 写在 docs/ 下
[倒计时](/zh/showcase/new-year-countdown.html ':ignore')   ← 直接开真实文件
```

> 别用相对链接（`structure.md`、`./structure.md`），docsify 会解析成 `#/structure.md`，路由错乱。

## 图片

图片放文章同级 `images/` 目录，用相对路径；`image-path.js` 会修正成站点绝对路径，子目录文章也能找到。点图可放大（`zoomImage` 开关）。以 `/` 或 `http(s)://` 开头的 `src` 保持原样。

```markdown
![截图](./images/screenshot.png)
![Logo](/logo.svg)
```

## 表格

```markdown
| 左对齐 | 居中 | 右对齐 |
| :--- | :----: | ----: |
| a | b | c |
```

**数字列自动右对齐**，不用写对齐冒号（纯数字单元格会加 `.num` 类）：

```markdown
| 项目 | 数量 | 占比 |
| :--- | :--- | :--- |
| 博客 | 12 | 46% |
| 作品集 | 4 | 15% |
```

**纵向合并**：单元格写 `^` 表示与上一行同列合并。

```markdown
| 分类 | 条目 | 说明 |
| :--- | :--- | :--- |
| 写文章 | 新建 Markdown | 放 `docs/zh/blog/` |
| ^ | 补侧边栏 | 在 `docs/zh/_sidebar.md` 加一行 |
| 做页面 | 单文件 HTML | 放 `docs/zh/showcase/` |
```

## 代码块

行内代码用单反引号。代码块第一行反引号后写语言标识，会显示语言名、复制按钮、折叠箭头：

````markdown
```python
def hello(name: str) -> str:
    return f"你好，{name}"
```
````

已做中文名映射的标识：`bash` `sh` `shell` `python` `py` `javascript` `js` `typescript` `ts` `json` `yaml` `yml` `html` `css` `markdown` `md` `text` `txt`。其它语言（`sql`、`diff`、`java`、`cpp` 等）照常高亮，标题栏显示大写标识。`diff` 带增删配色：

````markdown
```diff
+ 新增的行
- 删除的行
```
````

## 数学公式

行内 `$...$`，块级 `$$...$$`（KaTeX + mhchem）：

```markdown
行内 $E = mc^2$，块级：

$$
H(D_2) = -\left(\frac{2}{4}\log_2 \frac{2}{4}\right) = 1
$$

化学式：$$\ce{Hg^2+ ->[I-] HgI2 ->[I-] [Hg^{II}I4]^2-}$$
```

纯数字 `$100` 不会被当成公式。正文要显示美元符号又不触发公式，用实体写 `&#36;E = mc^2&#36;`。

## 流程图（Mermaid）

用 `mermaid` 代码块，支持流程图、时序图、类图、甘特图：

````markdown
```mermaid
flowchart LR
    A[写 Markdown] --> B{推送到 main}
    B -->|是| C[Actions 部署]
    B -->|否| D[继续改]
```
````

## 脚注

正文写 `[^1]`，页面底部生成可跳转的脚注块。定义必须用 `<p>` 包起来：

```markdown
正文里需要出处的地方[^1]。

<p>[^1]: 脚注内容写在这里。</p>
```

裸写 `[^1]: 内容` 不会生成脚注块——docsify 会把它并进上一段，`footnote.js` 只认被 `<p>` 包裹的定义。

## 目录（TOC）

docsify **没有** `[TOC]` 语法，写了会原样输出。手写链接即可，锚点按标题规则生成：

```markdown
## 目录

- [标题](#标题)
- [表格](#表格)
- [自定义锚点](#my-anchor)
```

侧边栏的多级目录来自 `docs/zh/_sidebar.md` 的嵌套列表，与正文无关。

## 分隔线与原生 HTML

```markdown
---
```

紧贴文字下一行的 `---` 会被当成 setext 标题（二级标题），上下各留一个空行才是分隔线。原生 HTML 可内联，样式全部内联——站点 CSS 不认识你临时起的类名：

```html
<div align="center"><strong>居中加粗</strong></div>
```

## 本站不支持的写法

| 写法 | 现状 |
| :--- | :--- |
| 注音符号 `{汉字\|hàn zì}` | 无插件，原样显示 |
| 横屏幻灯片 `<![图1](a.jpg),![图2](b.jpg)>` | 无插件，原样显示 |
| `[TOC]` 自动目录 | 不支持，手写链接或用侧边栏 |
| `> [!NOTE]` / `> [!TIP]` | 不渲染，用 `!>` / `?>` 代替 |
| 代码块里套代码块 | 外层用四个反引号 |

需要这些能力时，在 `docs/assets/js/plugins/` 下加插件，并在 `docsify-config.js` 的 `PLUGIN_FILES` 与 `features.config.js` 里登记。
