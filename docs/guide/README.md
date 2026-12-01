# 使用指南

这几页讲的是**这个站自己**怎么运作：目录怎么分、Markdown 怎么写、怎么发到线上、评论怎么配。

如果你只是想读文章，这部分可以跳过。如果你想照着搭一个类似的站点，从第一篇开始看就行。

| 页面 | 讲什么 |
| :--- | :--- |
| [文档结构](structure.md) | 目录怎么划分，文件放哪里 |
| [写作语法](markdown.md) | 常用的 Markdown 写法速查 |
| [部署与 Actions](deploy.md) | 从提交到上线的完整链路 |
| [评论配置](comment.md) | giscus 怎么接、踩过哪些坑 |

## 一句话版本

站点就是 `docs` 目录，全是 Markdown。浏览器打开时由 docsify 现场解析，没有构建步骤。推到 `main` 后由 GitHub Actions 发布到 Pages。

## 想自己搭一个

1. 装 [Node.js](https://nodejs.org/) 或直接用 Python 起个静态服务器；
2. 复制 `docs` 目录，改 `index.html` 里的 `name`、`repo`；
3. 推到一个新仓库，在 **Settings → Pages** 里把 Source 设成 **GitHub Actions**；
4. 把 `.github/workflows/deploy.yml` 一起复制过去。

不需要 Webpack、不需要 Vite，也不需要在本地跑构建。
