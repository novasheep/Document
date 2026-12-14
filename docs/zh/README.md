<div align="center">
  <img src="../logo-full.svg" alt="Document" width="240">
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
  <p>这是一个用 Markdown 写作、推送到 GitHub 就自动发布的博客模板。不需要打包、不需要框架、不用装 Node，写文件、提交、等一分钟，站点就更新了。</p>
</div>

## 从这里开始

<div class="showcase-grid">
  <a class="showcase-card" href="#/zh/guide/getting-started">
    <strong>快速开始</strong>
    <span>从创建仓库到第一篇上线，五步走完。</span>
    <em>照着做 →</em>
  </a>
  <a class="showcase-card" href="#/zh/guide/structure">
    <strong>目录结构</strong>
    <span>哪类内容放哪个目录，判断标准只有一条。</span>
    <em>看一眼 →</em>
  </a>
  <a class="showcase-card" href="#/zh/guide/features/">
    <strong>功能配置</strong>
    <span>评论、音乐、编辑、统计，逐个开关单独讲。</span>
    <em>去配 →</em>
  </a>
  <a class="showcase-card" href="#/zh/blog/">
    <strong>博客</strong>
    <span>文章都在这里，示例文章可以直接删。</span>
    <em>翻一翻 →</em>
  </a>
</div>

## 这个模板有什么

| 能力 | 默认状态 | 说明 |
| :--- | :--- | :--- |
| Markdown 渲染 | 开启 | 浏览器端解析，零构建 |
| 全文搜索 | 开启 | 本地索引，不依赖后端 |
| 深浅色主题 | 开启 | 跟随系统，可手动切换 |
| 多级侧边栏 | 开启 | 分组折叠，记住展开状态 |
| 数学公式 | 开启 | KaTeX，支持化学式 |
| 流程图 | 开启 | Mermaid |
| 代码增强 | 开启 | 语言名、复制、折叠 |
| 表格增强 | 开启 | 数字右对齐、纵向合并 |
| 自动统计 | 开启 | Python 脚本，GitHub Actions 定时跑 |
| 标签与归档 | 开启 | 脚本从文章元信息生成 |
| giscus 评论 | 开启 | 已预配置；换成你自己仓库的 ID 即可 |
| 音乐播放器 | 开启 | 只播本地歌单，在线搜索需接口 |
| 网页内编辑 | 开启 | 没配 OAuth 时退回令牌方式 |

三项集成默认开启，凭据缺失时会优雅降级。想关闭，去 `docs/config/integrations.config.js` 把对应项改成 `false`。每一项的配置步骤写在 [功能配置](guide/features/) 里。

## 三条设计原则

**一、内容与框架分离。** 你的文章放在 `docs/blog/`，框架代码在 `docs/assets/`，配置在 `docs/config/`。升级模板时不会覆盖你的文章。

**二、配置优于改代码。** 站点名、仓库地址、主题色、功能开关，全部在 `docs/config/` 下的四个文件里。正常情况下你不需要动 `assets/js/core/`。

**三、关闭的功能零开销。** 不需要的功能关掉后，对应的脚本和第三方依赖根本不会加载，也不会发出任何网络请求。

## 目录速览

```text
Document
├─ docs/                    站点本体，Pages 直接发布这个目录
│  ├─ index.html            入口，约 80 行
│  ├─ config/               配置中心（你主要改这里）
│  │  ├─ site.config.js     站点名、仓库、主题色、i18n
│  │  ├─ features.config.js 18 个核心功能开关
│  │  ├─ integrations.config.js 评论 / 编辑 / 音乐（默认开启）
│  │  └─ services.config.js 评论 / OAuth / 音乐的凭据
│  ├─ assets/
│  │  ├─ css/               9 个样式文件，按职责拆分
│  │  └─ js/
│  │     ├─ core/           引导与配置装配
│  │     └─ plugins/        11 个独立插件
│  ├─ guide/                使用指南（本目录）
│  ├─ blog/                 文章
│  ├─ showcase/             独立运行的 HTML 页面
│  ├─ stats/                统计页（脚本生成）
│  └─ zh/                   中文镜像，结构与英文一致
├─ code/                    Python 工具
├─ scripts/                 同步与构建脚本
├─ oauth/                   可选的 OAuth 换令牌服务
└─ .github/workflows/       部署 / CI / 统计
```

## 语言

站点提供两种语言：

- **English** — `/`（默认）
- **中文** — `/zh/`

右上角的按钮用来切换，切换后会停留在当前页面对应的另一种语言版本。首次访问时，站点会根据浏览器语言和时区自动选择。这个判断完全在浏览器里完成，不查询 IP、不请求外部服务。

想关掉自动判断，改 `site.config.js`：

```javascript
i18n: {
    autoDetect: false,
    defaultLanguage: 'en',
}
```

## 本地跑起来

```bash
git clone <你的仓库地址>
cd Document
python -m http.server 3000 --directory docs
```

然后打开 <http://localhost:3000>。Windows 上可以直接双击 `preview.bat`。

> 必须走 HTTP 服务。直接双击 `docs/index.html` 会因为 `file://` 跨域限制导致侧边栏和搜索失效。

## 发布

推送到 `main`，GitHub Actions 会自动部署到 Pages：

```bash
git add -A
git commit -m "feat(blog): 新增一篇文章"
git push origin main
```

Windows 上双击 `sync.bat` 可以一步完成提交、拉取和推送。

<div align="center">
  <p>如果这个模板帮到了你，欢迎去仓库点个 ⭐️</p>
</div>
