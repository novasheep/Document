# Document

<div align="center">
  <img src="./logo.svg" alt="Logo" width="72">
  <h2>记录技术与生活的博客文档</h2>
  <p><em>简约、可检索、随手可写</em></p>
</div>

<div align="center">
  <img src="https://img.shields.io/github/stars/novasheep/Document?style=flat-square&logo=github&color=42b883" alt="GitHub stars"/>
  <img src="https://img.shields.io/github/last-commit/novasheep/Document?style=flat-square&color=6c8ebf" alt="Last commit"/>
  <img src="https://img.shields.io/badge/Deploy-GitHub%20Pages-42b883?style=flat-square&logo=githubactions&logoColor=white" alt="Deploy"/>
  <img src="https://img.shields.io/badge/Stack-docsify-42b883?style=flat-square" alt="docsify"/>
</div>

<div class="home-hero">
  <p>这里是 novasheep 的个人文档站：技术笔记、作品集与写作指南放在一起，按目录归类，改完 push 即上线。</p>
</div>

## 站点分区

<div class="showcase-grid">
  <a class="showcase-card" href="#/blog/">
    <strong>📝 博客</strong>
    <span>技术笔记与年度记录，按年份归档。</span>
    <em>进入博客 →</em>
  </a>
  <a class="showcase-card" href="#/showcase/">
    <strong>🎨 作品集</strong>
    <span>自己写的可视化页面与互动小作品。</span>
    <em>浏览作品 →</em>
  </a>
  <a class="showcase-card" href="#/guide/">
    <strong>📖 使用指南</strong>
    <span>文档结构、写作语法、部署与评论配置。</span>
    <em>查看指南 →</em>
  </a>
  <a class="showcase-card" href="#/stats/">
    <strong>📊 项目统计</strong>
    <span>文档字数、代码行数、提交活跃度。</span>
    <em>查看统计 →</em>
  </a>
</div>

## 最新作品

<div class="showcase-grid">
  <a class="showcase-card" href="showcase/new-year-countdown.html" target="_blank" rel="noopener">
    <strong>2026 新年倒计时</strong>
    <span>翻牌时钟 + 彩带祝福，跨年夜的极简仪式感。</span>
    <em>打开页面 ↗</em>
  </a>
  <a class="showcase-card" href="showcase/new-year-2026.html" target="_blank" rel="noopener">
    <strong>2026 盛世繁花</strong>
    <span>渐变流光祝福文字与倒计时卡片。</span>
    <em>打开页面 ↗</em>
  </a>
  <a class="showcase-card" href="showcase/nanjing-trip-2026.html" target="_blank" rel="noopener">
    <strong>南京浪漫之旅 2026</strong>
    <span>花期、行程与预算的可视化旅行手账。</span>
    <em>打开页面 ↗</em>
  </a>
  <a class="showcase-card" href="showcase/browser-routing-lab.html" target="_blank" rel="noopener">
    <strong>浏览器路由栈实验室</strong>
    <span>可视化演示浏览器前进后退的栈结构。</span>
    <em>打开页面 ↗</em>
  </a>
</div>

## 怎么更新

1. 在 `docs/` 下新建 Markdown（博客放 `docs/blog/<年份>/`），写内容；
2. 在 `docs/_sidebar.md` 加一行目录；
3. 双击根目录的 `sync.bat` 提交并推送，GitHub Actions 自动部署到 <https://novasheep.github.io/Document/>。

> 写作规范见 [使用指南](/guide/structure.md)，分支与提交规则见仓库根目录的 [CONTRIBUTING.md](https://github.com/novasheep/Document/blob/main/CONTRIBUTING.md)。

## 目录结构

```bash
Document
├─ docs/               # 站点根目录（GitHub Pages 发布源）
│  ├─ README.md        # 首页
│  ├─ _coverpage.md    # 封面
│  ├─ _sidebar.md      # 侧边栏目录
│  ├─ blog/            # 博客文章（按年份归档）
│  ├─ showcase/        # 作品集（独立 HTML 页面）
│  ├─ guide/           # 使用指南
│  ├─ stats/           # 统计页（脚本生成，勿手改）
│  └─ index.html       # docsify 配置
├─ code/               # 统计脚本
├─ data/               # 统计数据输出
├─ scripts/            # 一键同步脚本
└─ .github/workflows/  # 部署 / 校验 / 统计
```

<div align="center">
  <p>如果这个站点对你有帮助，欢迎点一个 ⭐️</p>
</div>
