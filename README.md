# Document

<div align="center">
  <img src="./logo.svg" alt="Logo" width="80">
  <h2>记录技术与生活的博客文档站</h2>
  <p><em>Markdown 写作 · 推送即发布 · 多分支协作</em></p>
</div>

<div align="center">
  <a href="https://novasheep.github.io/Document/">
    <img src="https://img.shields.io/badge/📖_在线阅读-立即访问-42b883?style=for-the-badge&logoColor=white" alt="在线阅读"/>
  </a>
  <a href="https://github.com/novasheep/Document/actions/workflows/deploy.yml">
    <img src="https://img.shields.io/github/actions/workflow/status/novasheep/Document/deploy.yml?style=for-the-badge&label=Deploy&logo=githubactions&logoColor=white" alt="Deploy status"/>
  </a>
</div>

<div align="center">
  <img src="https://img.shields.io/github/stars/novasheep/Document?style=flat-square&logo=github&color=42b883" alt="GitHub stars"/>
  <img src="https://img.shields.io/github/forks/novasheep/Document?style=flat-square&color=6c8ebf" alt="GitHub forks"/>
  <img src="https://img.shields.io/github/last-commit/novasheep/Document?style=flat-square&color=e6a23c" alt="Last commit"/>
  <img src="https://img.shields.io/github/license/novasheep/Document?style=flat-square&color=b06cbf" alt="License"/>
  <img src="https://img.shields.io/badge/Python-3.9+-3776ab?style=flat-square&logo=python&logoColor=white" alt="Python"/>
  <img src="https://img.shields.io/badge/docsify-4.x-42b883?style=flat-square" alt="docsify"/>
</div>

<div align="center">
  <a href="README_en.md">🌍 English</a> ·
  <a href="CONTRIBUTING.md">贡献指南</a> ·
  <a href="https://novasheep.github.io/Document/#/guide/structure">文档结构</a> ·
  <a href="https://novasheep.github.io/Document/#/stats/">项目统计</a>
</div>

---

## 项目简介

**Document** 是一个基于 [docsify](https://docsify.js.org/) 的个人文档站，用 Markdown 写作，推送到 `main` 后由 GitHub Actions 自动部署到 GitHub Pages。没有构建步骤，没有前端框架，改完文件 push 即上线。

站点分四个区域：

| 区域 | 路径 | 内容 |
| :--- | :--- | :--- |
| 📝 博客 | `docs/blog/` | 技术笔记与年度记录，按年份归档 |
| 🎨 作品集 | `docs/showcase/` | 独立运行的 HTML 页面（倒计时、可视化演示等） |
| 📖 指南 | `docs/guide/` | 文档结构、Markdown 语法、部署与评论配置 |
| 📊 统计 | `docs/stats/` | 由 Python 脚本生成的字数、代码量、提交活跃度 |

**核心特性：**

- **零构建**：浏览器端解析 Markdown，提交即发布
- **全文搜索**：内置 docsify 搜索插件，支持中英文
- **评论系统**：giscus 接入 GitHub Discussions，无需后端
- **音乐播放器**：博客页右下角的「音乐随心听」，支持搜索、播放、收藏，歌单可增删并自动保存
- **页内编辑**：GitHub OAuth 官方授权后，直接在页面上改 Markdown 并提交
- **一键同步**：双击 `sync.bat` 完成提交、拉取、推送
- **自动统计**：Python 脚本每日统计并更新统计页
- **多分支协作**：`main` / `dev` / `feat/*` 的轻量分支模型

## 快速开始

### 1. 克隆仓库

```bash
git clone git@github.com:novasheep/Document.git
cd Document
```

### 2. 本地预览

双击 `preview.bat`，浏览器会自动打开 <http://localhost:3000>。

等价命令：

```bash
python -m http.server 3000 --directory docs
```

> 必须通过 HTTP 服务访问。直接双击 `docs/index.html` 会因为 `file://` 跨域限制导致侧边栏和搜索失效。

### 3. 写内容

```bash
# 新建一篇文章
mkdir docs/blog/2026/my-post
echo "# 文章标题" > docs/blog/2026/my-post/README.md
```

然后在 `docs/_sidebar.md` 的「博客」下补一行：

```markdown
- [文章标题](blog/2026/my-post/README.md)
```

### 4. 一键发布

双击根目录的 `sync.bat`：

```text
检查环境 → 刷新统计 → 暂存提交 → 拉取变基 → 推送到远程
                                              ↓
                            GitHub Actions 自动部署（约 1-2 分钟）
                                              ↓
                            https://novasheep.github.io/Document/
```

也可以带参数自定义提交信息：

```bat
sync.bat "feat(blog): 新增 Actions 部署笔记"
```

### 5. 其他脚本

| 脚本 | 作用 |
| :--- | :--- |
| `sync.bat` | 一键提交并推送，触发线上部署 |
| `preview.bat` | 本地预览站点（<http://localhost:3000>） |
| `stats.bat` | 重新生成项目统计页 |

### 6. 网页端编辑

每篇文章右上角、「834 字」左边有一个 **编辑** 按钮。

配置好 `window.__GITHUB_OAUTH` 后，点它会弹出 **GitHub 官方授权窗口**，点 `Authorize` 即可在本页直接改 Markdown，保存后自动提交并部署。授权只申请 `public_repo`，令牌只存在当前标签页的 `sessionStorage`，关闭即失效；保存前会校验账号对该仓库确实有写权限。

没配置 OAuth 时，弹窗会回退到「在 GitHub 中编辑此页」（跳 github.dev，用你已登录的会话，无需令牌），以及可选的手动令牌方式。

OAuth App 注册与令牌交换服务的部署步骤见 [`oauth/README.md`](oauth/README.md)，操作说明见 [CONTRIBUTING.md](CONTRIBUTING.md#在网页端直接编辑)。

## 目录结构

```bash
Document
├─ docs/                       # GitHub Pages 发布源
│  ├─ README.md                # 首页
│  ├─ _coverpage.md            # 封面
│  ├─ _sidebar.md              # 侧边栏目录
│  ├─ index.html               # docsify 配置（评论、插件、样式）
│  ├─ blog/                    # 博客，按年份归档
│  │  ├─ README.md
│  │  └─ 2026/
│  ├─ showcase/                # 作品集（独立 HTML）
│  │  ├─ README.md
│  │  ├─ new-year-countdown.html
│  │  ├─ new-year-2026.html
│  │  ├─ nanjing-trip-2026.html
│  │  └─ browser-routing-lab.html
│  ├─ guide/                   # 使用指南
│  │  ├─ structure.md
│  │  ├─ markdown.md
│  │  ├─ deploy.md
│  │  └─ comment.md
│  ├─ stats/                   # 统计页（脚本生成）
│  ├─ en/                      # 英文镜像
│  └─ .nojekyll                # 禁用 Jekyll 处理
├─ code/                       # Python 工具
│  ├─ analyze_docs.py          # 统计文档与代码规模
│  ├─ check_links.py           # 检查站内死链
│  └─ check_encoding.py        # 检查文件编码
├─ oauth/                      # GitHub OAuth 令牌交换服务（Cloudflare Worker）
│  ├─ worker.js
│  └─ README.md
├─ data/                       # 统计输出（stats.json）
├─ scripts/                    # 同步脚本（PowerShell）
├─ .github/workflows/          # 部署 / CI / 统计工作流
├─ sync.bat                    # 一键同步入口
├─ preview.bat                 # 本地预览入口
├─ stats.bat                   # 统计刷新入口
├─ CONTRIBUTING.md             # 分支与提交规范
├─ README_en.md
└─ README.md
```

## 技术栈

| 层 | 选型 | 说明 |
| :--- | :--- | :--- |
| 文档渲染 | [docsify](https://docsify.js.org/) 4.x | 浏览器端解析 Markdown，无需构建 |
| 主题 | Vue 主题 + 自定义 CSS | 绿色主色 `#42b883` |
| 搜索 | docsify search 插件 | 本地索引，支持中英文 |
| 数学公式 | KaTeX | `$...$` 与 `$$...$$` |
| 图表 | Mermaid | 代码块 ```mermaid |
| 评论 | [giscus](https://giscus.app/) | 基于 GitHub Discussions |
| 部署 | GitHub Pages + Actions | 推送 `main` 自动发布 |
| 统计 | Python 3.9+（标准库） | 无第三方依赖 |

## 工作流

| 文件 | 触发 | 作用 |
| :--- | :--- | :--- |
| `.github/workflows/deploy.yml` | push `main`（`docs/**`）/ 手动 | 部署 `docs/` 到 Pages |
| `.github/workflows/ci.yml` | push / PR 到 `main`、`dev` | 语法、死链、编码检查 |
| `.github/workflows/stats.yml` | 每日 02:00 / 手动 | 重新统计并提交结果 |

部署前需要在仓库 **Settings → Pages** 把 **Source** 设为 **GitHub Actions**。

## 分支规范

| 分支 | 用途 |
| :--- | :--- |
| `main` | 线上版本，只接受 PR 合并，推送即部署 |
| `dev` | 集成分支，攒下一批改动 |
| `feat/*` | 新功能、新页面 |
| `fix/*` | 修复 |
| `docs/*` | 纯文档 |
| `chore/*` | 脚本、工作流、依赖 |

提交信息遵循 [Conventional Commits](https://www.conventionalcommits.org/zh-hans/)，例如 `feat(blog): 新增 Actions 部署笔记`。

完整流程见 [CONTRIBUTING.md](CONTRIBUTING.md)。

## 评论

站点已内置 giscus 评论组件，默认处于未启用状态（页面底部显示配置指引）。启用只需三步：

1. 仓库 **Settings → General** 开启 **Discussions**；
2. 安装 [giscus App](https://github.com/apps/giscus)；
3. 在 [giscus.app](https://giscus.app/zh-CN) 生成 `repo-id` 与 `category-id`，填入 `docs/index.html` 的 `GISCUS` 配置并设 `enabled: true`。

详细步骤见 [评论配置](https://novasheep.github.io/Document/#/guide/comment)。

## 贡献

欢迎提 Issue 与 PR：

- 🚨 **Bug / 死链**：[提交 Issue](https://github.com/novasheep/Document/issues)
- 💭 **内容建议**：在对应页面评论区留言
- 📚 **文档改进**：Fork → `docs/*` 分支 → PR

## Star History

[![Star History Chart](https://api.star-history.com/svg?repos=novasheep/Document&type=Date)](https://star-history.com/#novasheep/Document&Date)

## 许可证

<a rel="license" href="http://creativecommons.org/licenses/by-nc-sa/4.0/"><img alt="知识共享许可协议" style="border-width:0" src="https://img.shields.io/badge/license-CC%20BY--NC--SA%204.0-lightgrey" /></a>

本作品采用 [知识共享署名-非商业性使用-相同方式共享 4.0 国际许可协议](http://creativecommons.org/licenses/by-nc-sa/4.0/) 进行许可。

<div align="center">
  <p>如果这个项目对你有帮助，欢迎点一个 ⭐️</p>
</div>
