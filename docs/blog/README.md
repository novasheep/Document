# 博客

这里放技术笔记与年度记录。文章按年份归档在 `docs/blog/<年份>/` 目录下，文件名用英文短横线命名，方便链接稳定。

## 归档

| 年份 | 主题 | 入口 |
| :--- | :--- | :--- |
| 2026 | 年终小结、站点改造记录 | [2026 年度归档](/blog/2026/README.md) |

## 写作约定

- **一篇一文件**：每个主题单独一个 `.md`，避免超长文件难以维护。
- **首行写一级标题**：`# 标题`，统计脚本会读取它作为文章名。
- **图片放同级 `images/` 目录**：引用写成 `./images/xxx.png`，相对路径在站点内可直接访问。
- **加目录**：写完后在 `docs/_sidebar.md` 的「博客」下补一行。
- **命名**：目录用 `kebab-case`（如 `actions-cache`），中文标题写在文件里。

## 推荐结构

```markdown
# 文章标题

> 一句话摘要，说明这篇文章解决什么问题。

## 背景

## 正文

## 小结
```

## 新建一篇

```bash
# 1. 新建目录与文件
mkdir docs/blog/2026/hello-actions
echo "# 用 Actions 部署文档站" > docs/blog/2026/hello-actions/README.md

# 2. 在 docs/_sidebar.md 增加一行
#    - [用 Actions 部署文档站](blog/2026/hello-actions/README.md)

# 3. 双击根目录 sync.bat 提交推送
```
> 提示：文章里可以放 Mermaid 图、KaTeX 公式、代码块，站点已内置这些插件。
