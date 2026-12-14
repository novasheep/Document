# 第一节 文档结构

站点根目录是 `docs/`，GitHub Pages 发布的就是这个目录。整体结构如下：

```bash
Document
├─ docs/                  <--- 站点根目录（Pages 发布源）
│  ├─ README.md           <--- 首页
│  ├─ _coverpage.md       <--- 封面
│  ├─ _sidebar.md         <--- 侧边栏目录
│  ├─ index.html          <--- docsify 配置（评论、插件）
│  ├─ blog/               <--- 博客文章（按年份归档）
│  │  ├─ README.md        <--- 博客索引
│  │  └─ 2026/
│  │     ├─ README.md     <--- 年度归档
│  │     └─ xxx.md        <--- 单篇文章
│  ├─ showcase/           <--- 作品集（独立 HTML）
│  │  ├─ README.md        <--- 作品总览
│  │  └─ xxx.html         <--- 单页作品
│  ├─ guide/              <--- 使用指南
│  ├─ stats/              <--- 统计页（脚本生成）
│  ├─ en/                 <--- 英文文档
│  │  ├─ README.md
│  │  ├─ _sidebar.md
│  │  └─ guide/
│  ├─ assets/             <--- 公共静态资源
│  ├─ logo.svg
│  └─ .nojekyll           <--- 防止 GitHub 忽略下划线开头文件
├─ code/                  <--- Python 脚本
├─ data/                  <--- 统计数据输出
├─ oauth/                 <--- GitHub OAuth 令牌交换（Worker）
├─ scripts/               <--- 一键同步脚本
├─ sync.bat               <--- 双击同步入口
├─ .github/workflows/     <--- 部署 / 校验 / 统计工作流
├─ .gitignore
├─ CONTRIBUTING.md        <--- 分支与提交规范
├─ README_en.md
└─ README.md
```

## 三条放置规则

| 内容类型 | 放哪 | 说明 |
| :--- | :--- | :--- |
| 能写成 Markdown 的文章 | `docs/blog/<年份>/` | 技术笔记、年度总结 |
| 必须整页独立运行的页面 | `docs/showcase/` | 单文件 HTML，自带样式与脚本 |
| 讲站点自身怎么用的文档 | `docs/guide/` | 结构、语法、部署、评论 |

## 几个关键文件

- **`docs/_sidebar.md`**：侧边栏目录。新增文章后必须在这里补一行，否则页面上找不到入口。
- **`docs/index.html`**：docsify 的全部配置。评论、搜索、插件都在这里，改之前建议先备份。
- **`docs/.nojekyll`**：空文件，作用是告诉 GitHub Pages 不要用 Jekyll 处理，否则下划线开头的 `_sidebar.md`、`_coverpage.md` 会被吃掉。
- **`docs/stats/README.md`**：由 `code/analyze_docs.py` 生成，**不要手改**，下次运行会被覆盖。

## 英文文档

`docs/en/` 是英文镜像目录，结构与中文一致，`_sidebar.md` 独立。docsify 通过 `alias` 把 `en/` 下的路径映射到英文侧边栏：

```javascript
alias: {
    '/en/_sidebar.md': '/en/_sidebar.md',
    '/en/.*/_sidebar.md': '/en/_sidebar.md',
    '/.*/_sidebar.md': '/_sidebar.md'
}
```

英文内容不是必须同步翻译，可以只维护重点页面。
