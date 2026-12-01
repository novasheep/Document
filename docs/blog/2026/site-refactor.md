# 站点重构：从模板到个人博客

> 2026-12-01 · 记录把 docsify 模板改造成个人博客站的完整过程，包含目录规划、作品集迁移与自动化。

## 起因

这个仓库原本是 docsify 的文档模板：`chapter1`、`chapter2` 只讲怎么写 Markdown、怎么部署。内容本身没错，但它不是"我的"博客——没有作品，没有记录，也没有可持续的写作结构。

这次改造想解决四件事：

1. 目录要能长期扩展，而不是只有两个教学章节；
2. 之前放在 `newyear` 仓库的几个前端作品要收进来；
3. 提交和部署要足够省事，双击一次就够；
4. 首页保持原来的简约风格，不要花哨。

## 目录怎么分

最终分成四个区：

```text
docs/
├─ blog/       # 技术笔记与年度记录，按年份归档
├─ showcase/   # 独立 HTML 作品，整页展示
├─ guide/      # 站点自身的写作与部署指南
└─ stats/      # 脚本生成的统计页
```

判断标准很简单：**能写进 Markdown 的放 `blog`，必须整页独立运行的放 `showcase`，讲站点自身怎么用的放 `guide`**。这样以后加文章时不用再纠结放哪里。

## 作品集迁移

`newyear` 仓库里有五个页面：

| 原文件 | 处理 | 原因 |
| :--- | :--- | :--- |
| `index.html` | → `showcase/new-year-countdown.html` | 2026 新年倒计时 |
| `2026.html` | → `showcase/new-year-2026.html` | 盛世繁花跨年倒计时 |
| `nanjing.html` | → `showcase/nanjing-trip-2026.html` | 南京旅行手账 |
| `webStuck.html` | → `showcase/browser-routing-lab.html` | 浏览器路由栈演示 |
| `band.html` | 不迁移 | 项目已结束，配套 14.6MB 图片一并舍弃 |

迁移时只改了 `<title>`（换成更具体的页面名）和补上缺失的 `viewport`，其余 HTML/CSS/JS 原样保留——这些页面自带样式，塞进 docsify 的 Markdown 里反而会被覆盖。

由于它们不是 Markdown，侧边栏要用 `':ignore'` 标记，让 docsify 直接跳转到静态页面而不是尝试解析：

```markdown
- [2026 新年倒计时](showcase/new-year-countdown.html ':ignore')
```

## 评论与统计

- **评论**用 giscus，基于 GitHub Discussions，不需要自建后端。配置见 [评论配置](/guide/comment.md)。
- **统计**用 `code/analyze_docs.py` 扫仓库，生成 `docs/stats/README.md` 和 `data/stats.json`，字数、代码行数、提交活跃度都有。

统计脚本只依赖标准库，所以在 Actions 里跑不需要额外装依赖：

```yaml
- name: 生成统计
  run: python code/analyze_docs.py
```

## 一键同步

根目录放了 `sync.bat`，双击等于执行：

```text
git add -A → git commit -m "chore: 自动同步" → git pull --rebase → git push
```

脚本会检查是否有冲突、是否配置了远程、当前在哪个分支，出错时停住并提示，不会闷头把仓库搞乱。

## 小结

改造的核心不是加功能，而是**先把目录和流程定下来**。目录定好，写文章时不用决策；流程定好，发布只需要双击。剩下的就是持续往里填内容。

下一步想做的：

- [ ] 给作品集加缩略图预览
- [ ] 博客按标签聚合
- [ ] 统计页加历史趋势
