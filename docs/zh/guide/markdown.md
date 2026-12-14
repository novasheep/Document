# 第二节 写作语法

> <a href="https://markdown.com.cn" title="Markdown 教程">Markdown 教程</a>

本站所有文章都用 Markdown 编写，docsify 在浏览器里实时解析。建议使用 **Chrome** 或 **Edge** 浏览器，体验最佳效果。

Markdown 是一种轻量级的「标记语言」，用纯文本写内容，靠符号表达格式。下面按常用程度整理，写博客时查这一页就够。

## 1 Markdown简介

- Markdown是一种轻量级标记语言。
- 由约翰·格鲁伯（John Gruber）创建。
- 它允许用户使用易读易写的纯文本格式编写文档，然后转换成有效的XHTML或HTML文档。

## 2 Markdown语法教程

### 2.1 标题

不同数量的`#`可以完成不同的标题，如下：

```bash 
# 一级标题

## 二级标题

### 三级标题
```

### 2.2 字体

粗体、斜体、粗体和斜体，删除线，需要在文字前后加不同的标记符号。如下：

**这个是粗体**

*这个是斜体*

***这个是粗体加斜体***

~这里想用删除线~~

注：如果想给字体换颜色、字体或者居中显示，需要使用内嵌HTML来实现。

### 2.3 无序列表

无序列表的使用，在符号`-`后加空格使用。如下：

- 无序列表 1
- 无序列表 2
- 无序列表 3

如果要控制列表的层级，则需要在符号`-`前使用空格。如下：

- 无序列表 1
- 无序列表 2
    - 无序列表 2.1
    - 无序列表 2.2

- 无序列表 1
- 无序列表 2
    - 无序列表 2.1
      - 无序列表 2.1.1
    - 无序列表 2.2
      - 无序列表 2.2.1

### 2.4 有序列表

有序列表的使用，在数字及符号`.`后加空格后输入内容，如下：

1. 有序列表 1
2. 有序列表 2
3. 有序列表 3

### 2.5 引用

引用的格式是在符号`>`后面书写文字。如下：

> 读一本好书，就是在和高尚的人谈话。 ——歌德

> 雇用制度对工人不利，但工人根本无力摆脱这个制度。 ——阮一峰

### 2.7 链接

链接文本放在中括号内，链接地址放在后面的括号中，链接title可选。

超链接Markdown语法代码：`[超链接显示名](超链接地址 "超链接title")`

对应的HTML代码：`<a href="超链接地址" title="超链接title">超链接显示名</a>`

```bash 
这是一个链接 [Markdown语法](https://markdown.com.cn)。
```

渲染效果如下：

这是一个链接 [Markdown语法](https://markdown.com.cn)。

### 2.8 图片

插入图片，格式如下：
`![这里写图片描述](../logo.svg)`

![这里写图片描述](../logo.svg)

支持 jpg、png、gif、svg 等图片格式。

### 2.9 分割线

可以在一行中用三个以上的减号来建立一个分隔线，同时需要在分隔线的上面空一行。如下：

---

### 2.10 表格

可以使用冒号来定义表格的对齐方式，如下：

| 姓名   | 年龄 |     工作 |
| :----- | :--: | -------: |
| 小可爱 |  18  | 吃可爱多 |
| 小小勇敢 |  20  | 爬棵勇敢树 |
| 小小小机智 |  22  | 看一本机智书 |

多列、单元格里带行内代码也常用，样式会自动生效（细边框 + 斑马纹）：

| 工具 | 特点 | 适用场景 | 性能表现 |
| :--- | :--- | :--- | :--- |
| PyMuPDF4LLM | PDF → Markdown，OCR + 表格识别 | 科研文献、技术手册 | 开源免费，GPU 加速 |
| TextLoader | 基础文本文件加载 | 纯文本处理 | 轻量高效 |
| DirectoryLoader | 批量目录文件处理 | 混合格式文档库 | 支持多格式扩展 |
| Unstructured | 多格式文档解析 | `PDF`、`Word`、`HTML` | 统一接口，智能解析 |
| LlamaParse | 深度 PDF 结构解析 | 法律合同、学术论文 | 解析精度高，商业 API |

**纯数字自动右对齐**（不用写冒号，脚本会识别），配合左对齐的文字列更好读：

| 项目 | 说明 | 数量 | 占比 |
| :--- | :--- | :--- | :--- |
| 博客 | 技术笔记与年度记录 | 12 | 46% |
| 作品集 | 独立运行的单页 | 4 | 15% |
| 指南 | 站点自身的使用说明 | 4 | 15% |
| 统计 | 脚本自动生成 | 1 | 4% |

**纵向合并**：单元格写 `^` 表示与上一行同列合并成一个格子。

| 分类 | 条目 | 说明 |
| :--- | :--- | :--- |
| 写文章 | 新建 Markdown | 放到 `docs/blog/年份/` |
| ^ | 补侧边栏 | 在 `_sidebar.md` 加一行 |
| ^ | 提交推送 | 双击 `sync.bat` |
| 做页面 | 单文件 HTML | 放到 `docs/showcase/` |
| ^ | 注册入口 | 侧边栏加 `':ignore'` 链接 |



## 3. 特殊语法

### 3.1 脚注


脚注与链接的区别如下所示：

```markdown
链接：[文字](链接)
脚注：[文字](脚注解释 "脚注名字")
```

有人认为在[大前端时代](https://en.wikipedia.org/wiki/Front-end_web_development "Front-end web development")的背景下，移动端开发（Android、IOS）将逐步退出历史舞台。

[全栈工程师](https://en.wikipedia.org/wiki/Full_stack_developer "什么是全栈工程师")是指掌握多种技能，并能利用多种技能独立完成产品的人，在业务开发流程中起到了至关重要的作用。

脚注内容请拉到最下面观看。

### 3.2 代码块


如果在一个行内需要引用代码，只要用反引号``引起来就好，如下：

Use the `printf()` function.

在需要高亮的代码块的前一行及后一行使用三个反引号，同时**第一行反引号后面表示代码块所使用的语言**，如下：

```java
// FileName: HelloWorld.java
public class HelloWorld {
  // Java 入口程序，程序从此入口
  public static void main(String[] args) {
    System.out.println("Hello,World!"); // 向控制台打印一条语句
  }
}
```

支持以下语言种类：

```
bash
clojure，cpp，cs，css
dart，dockerfile, diff
erlang
go，gradle，groovy
haskell
java，javascript，json，julia
kotlin
lisp，lua
makefile，markdown，matlab
objectivec
perl，php，python
r，ruby，rust
scala，shell，sql，swift
tex，typescript
verilog，vhdl
xml
yaml
```


diff 不能同时和其他语言的高亮同时显示，使用效果如下:

```diff
+ 新增项
- 删除项
```

**其他主题不带行号，可自定义是否换行，代码大小与当前编辑器一致**

### 3.3 数学公式

行内公式使用方法，比如这个化学公式：$\ce{Hg^2+ ->[I-] HgI2 ->[I-] [Hg^{II}I4]^2-}$

块公式使用方法如下：

$$H(D_2) = -\left(\frac{2}{4}\log_2 \frac{2}{4} + \frac{2}{4}\log_2 \frac{2}{4}\right) = 1$$

矩阵：

$$
\begin{pmatrix}
1 & a_1 & a_1^2 & \cdots & a_1^n \\
1 & a_2 & a_2^2 & \cdots & a_2^n \\
\vdots & \vdots & \vdots & \ddots & \vdots \\
1 & a_m & a_m^2 & \cdots & a_m^n \\
\end{pmatrix}
$$

### 3.3.1 流程图（Mermaid）

用 `mermaid` 代码块画流程图，站点会自动渲染成图。

**横向流程（最常用）**：

```mermaid
flowchart LR
    A[写 Markdown] --> B{推送到 main}
    B -->|是| C[Actions 部署]
    B -->|否| D[继续修改]
    C --> E[线上可见]
```

**带样式的流程链**（方框里写中文、给节点配色，适合画架构图）：

```mermaid
flowchart LR
    A[图数据库] --> B[文档构建] --> C[文档分块] --> D[向量化] --> E[Milvus 索引]
    style A fill:#e8f2fd,stroke:#4a6fa5
    style E fill:#e8f7ef,stroke:#42b883
```

**纵向 + 分支**：

```mermaid
flowchart TD
    S[开始] --> Q{内容类型?}
    Q -->|文章| M[docs/blog/年份/]
    Q -->|独立页面| H[docs/showcase/]
    Q -->|使用说明| G[docs/guide/]
    M --> P[补一行 _sidebar.md]
    H --> P
    G --> P
    P --> Z[提交并部署]
```

也支持时序图、类图、甘特图等：

```mermaid
sequenceDiagram
    participant D as 你
    participant G as GitHub
    participant A as Actions
    D->>G: git push origin main
    G->>A: 触发 deploy.yml
    A->>G: 上传 docs/ 产物
    G-->>D: 站点更新完成
```

详见 [Mermaid 文档](https://mermaid.js.org/)。

### 3.4 TOC


TOC 全称为 Table of Content，列出全部标题。

[TOC]


### 3.5 注音符号


支持注音符号，用法如下：

Markdown Nice 这么好用，简直是{喜大普奔|hē hē hē hē}呀！

### 3.6 横屏滑动幻灯片


通过`<![](url),![](url)>`这种语法设置横屏滑动滑动片，具体用法如下：

<![蓝1](https://markdown.com.cn/images/blue.jpg),![绿2](https://markdown.com.cn/images/green.jpg),![红3](https://markdown.com.cn/images/red.jpg)>

## 4 其他语法

### 4.1 HTML

支持原生 HTML 语法，请写内联样式，如下：

<span style="display:block;text-align:right;color:orangered;">橙色居右</span>
<span style="display:block;text-align:center;color:orangered;">橙色居中</span>


## 5 文献格式

[^1]: [Genesis, J. (2025). *Retrieval-Augmented Text Generation: Methods, Challenges, and Applications*](https://www.researchgate.net/publication/391141346_Retrieval-Augmented_Generation_Methods_Applications_and_Challenges).

[^2]: [Gao et al. (2023). *Retrieval-Augmented Generation for Large Language Models: A Survey*](https://arxiv.org/abs/2312.10997).

[^3]: [Lewis et al. (2020). *Retrieval-Augmented Generation for Knowledge-Intensive NLP Tasks*](https://arxiv.org/abs/2005.11401).

[^4]: [Gao et al. (2024). *Modular RAG: Transforming RAG Systems into LEGO-like Reconfigurable Frameworks*](https://arxiv.org/abs/2407.21059).

[^5]: [*RAG: Why Does It Matter, What Is It, and Does It Guarantee Accuracy?*](https://www.lawdroidmanifesto.com/p/rag-why-does-it-matter-what-is-it).

[^6]: [*TinyRAG: GitHub项目*](https://github.com/KMnO4-zx/TinyRAG). 

