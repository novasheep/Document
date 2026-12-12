<div align="center">
  <img src="./logo-full.svg" alt="Document" width="240">
</div>

<div align="center">
  <p><em>写下来，才算是真的想清楚了。</em></p>
</div>

<div class="badge-row">
  <a href="https://github.com/novasheep/Document" target="_blank" rel="noopener"><img src="https://img.shields.io/github/stars/novasheep/Document?style=flat-square&logo=github&color=42b883" alt="GitHub stars"></a>
  <a href="https://github.com/novasheep/Document/commits/main" target="_blank" rel="noopener"><img src="https://img.shields.io/github/last-commit/novasheep/Document?style=flat-square&color=6c8ebf" alt="Last commit"></a>
  <a href="https://github.com/novasheep/Document/actions/workflows/deploy.yml" target="_blank" rel="noopener"><img src="https://img.shields.io/github/actions/workflow/status/novasheep/Document/deploy.yml?style=flat-square&label=deploy&logo=githubactions&logoColor=white" alt="Deploy status"></a>
  <a href="https://docsify.js.org/" target="_blank" rel="noopener"><img src="https://img.shields.io/badge/built%20with-docsify-42b883?style=flat-square" alt="docsify"></a>
</div>

<div class="home-hero">
  <p>我在这里记录写代码时遇到的问题，也把一些想法做成能直接上手的小网页。点右下角的音波图标，可以边听歌边读。</p>
</div>

## 从这里开始

<div class="showcase-grid">
  <a class="showcase-card" href="#/blog/">
    <strong>博客</strong>
    <span>技术笔记和一些生活记录，按年份归在一起。</span>
    <em>翻一翻 →</em>
  </a>
  <a class="showcase-card" href="#/showcase/">
    <strong>作品集</strong>
    <span>试试翻牌倒计时，或动手探索浏览器的路由栈。</span>
    <em>看看效果 →</em>
  </a>
  <a class="showcase-card" href="#/guide/structure">
    <strong>使用指南</strong>
    <span>从目录结构到 GitHub Pages 部署，跟着搭一个自己的文档站。</span>
    <em>读一下 →</em>
  </a>
  <a class="showcase-card" href="#/stats/">
    <strong>统计</strong>
    <span>写了多少字、改了多少次，都由脚本自动算。</span>
    <em>看数据 →</em>
  </a>
</div>

## 精选作品

<div class="showcase-grid">
  <a class="showcase-card" href="showcase/new-year-countdown.html" target="_blank" rel="noopener">
    <strong>2026 新年倒计时</strong>
    <span>翻牌样式，数字一秒一秒往下走，末尾有彩带。</span>
    <em>打开 ↗</em>
  </a>
  <a class="showcase-card" href="showcase/new-year-2026.html" target="_blank" rel="noopener">
    <strong>2026 盛世繁花</strong>
    <span>倒计时结束的那一刻，屏幕上会飘起一行祝福。</span>
    <em>打开 ↗</em>
  </a>
  <a class="showcase-card" href="showcase/nanjing-trip-2026.html" target="_blank" rel="noopener">
    <strong>南京浪漫之旅 2026</strong>
    <span>把一次旅行的花期、行程和预算摊在一页上看。</span>
    <em>打开 ↗</em>
  </a>
  <a class="showcase-card" href="showcase/browser-routing-lab.html" target="_blank" rel="noopener">
    <strong>浏览器路由栈实验室</strong>
    <span>点来点去，看看前进后退到底是怎么存栈的。</span>
    <em>打开 ↗</em>
  </a>
</div>

## 这个站怎么跑起来的

整个站就是一个 `docs` 目录，里面全是 Markdown。浏览器打开时由 docsify 现场解析，没有打包、没有编译，改完文件推上去就能看。

发布走 GitHub Actions：`main` 分支一有变动，就把 `docs` 目录传到 GitHub Pages。我在本地写了个 `sync.bat`，双击一下完成提交和推送，剩下的交给流水线。

想自己搭一个的话，可以看 [文档结构](/guide/structure.md)；分支和提交的规矩写在仓库根的 [CONTRIBUTING.md](https://github.com/novasheep/Document/blob/main/CONTRIBUTING.md)。

```bash
Document
├─ docs/               站点本体，Pages 直接发布这个目录
│  ├─ README.md        你现在看到的首页
│  ├─ _sidebar.md      左边那棵目录树
│  ├─ blog/            文章，按年份分文件夹
│  ├─ showcase/        独立页面，每个都是单文件 HTML
│  ├─ guide/           关于本站的说明
│  └─ stats/           统计数据，脚本生成
├─ code/               Python 脚本
├─ data/               统计结果
└─ scripts/            同步脚本
```

<div align="center">
  <p>如果这里的东西恰好帮到你，欢迎去仓库点个 ⭐️！</p>
</div>
