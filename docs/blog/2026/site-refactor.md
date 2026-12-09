# 把这个模板改成了自己的博客

> 2026-12-01
>
> 标签：站点改造 / docsify / 记录

这个仓库原来是 docsify 的文档模板，`chapter1` 讲怎么写 Markdown，`chapter2` 讲怎么部署。内容没问题，但放了大半年，除了那两章什么也没长出来。

问题出在结构上：一个只有教学章节的仓库，很难让人产生"往里写点自己的东西"的念头。所以这次干脆重做了一遍。

## 先把目录定下来

以前写东西最纠结的是"这篇该放哪"，纠结几次就不想写了。这次先想清楚分区，之后就不用再决策：

```text
docs/
├─ blog/       能写成 Markdown 的，都放这里
├─ showcase/   必须整页独立运行的，放这里
├─ guide/      讲这个站自己的，放这里
└─ stats/      脚本生成，不用管
```

判断标准只有一句话：能写进 Markdown 的就是 blog，不能的就是 showcase。这条线划完，剩下的都顺了。

## 把旧仓库的页面搬过来

之前有个 `newyear` 仓库，里面堆了五个独立页面。挑了四个搬过来：

| 原来的文件 | 现在的位置 |
| :--- | :--- |
| `index.html` | `showcase/new-year-countdown.html` |
| `2026.html` | `showcase/new-year-2026.html` |
| `nanjing.html` | `showcase/nanjing-trip-2026.html` |
| `webStuck.html` | `showcase/browser-routing-lab.html` |

`band.html` 没搬。那是个已经结束的项目，配的 14.6MB 图片也就没必要跟着过来。

搬家的时候只动了两个地方：把 `<title>` 换成更具体的名字，补上漏掉的 `viewport`。CSS 和 JS 一行没改——这些页面自带完整样式，塞进 docsify 的 Markdown 里反而会被主题覆盖掉。

因为它们不是 Markdown，侧边栏引用时要加 `':ignore'`，让 docsify 直接跳转，别去解析：

```markdown
- [2026 新年倒计时](showcase/new-year-countdown.html ':ignore')
```

## 评论

用 giscus，评论存在仓库的 Discussions 里，不用自己搭后端。

配的时候踩了个坑：docsify 是 hash 路由，`location.pathname` 永远是 `/Document/`，用默认的 `pathname` 映射会让所有文章共用一个讨论区。改成 `specific` 加运行时传 `data-term` 才行。

还有个更隐蔽的：giscus 是从 `document.currentScript.dataset` 读配置的，`data-*` 必须写在 `<script>` 标签上。写在容器 `<div>` 上不会报错，但也不生效，排查起来很费时间。

## 统计

`code/analyze_docs.py` 扫一遍仓库，生成统计页和一份 JSON。字数、代码行数、提交次数、贡献者都在里面。

脚本只用了标准库，所以 Actions 里不用装任何依赖，一行 `python code/analyze_docs.py` 就跑完了。

## 发布

根目录的 `sync.bat` 双击一下，依次执行：

```text
git add -A → commit → pull --rebase → push
```

推上去之后 Actions 自动部署，一两分钟就能在线上看到。

写这个脚本时遇到个 PowerShell 的坑：`$ErrorActionPreference='Stop'` 的时候，`2>&1` 会把 git 写到 stderr 的进度信息当成错误抛出来，明明拉取成功了却报失败。后来改成临时把偏好设成 `Continue`，只看退出码判断。

## 一点感想

这次改的不是功能，是**把目录和流程先固定下来**。

目录定好，写文章时不用再想要放哪；流程定好，发布只是双击一下。这两件事省掉的决策成本，比多加十个功能有用。

接下来想做的：

- [ ] 作品集加缩略图
- [ ] 文章按标签聚合
- [ ] 统计页加历史趋势
