<div align="center">
  <img src="./logo.svg" alt="Logo" width="88">
  <h1>Document</h1>
  <p><em>Write. Record. Share.</em></p>
  <p>一个基于 docsify 的零构建博客模板 —— Markdown 写作，推送即发布</p>
</div>

<div align="center">
  <a href="https://novasheep.github.io/Document/">
    <img src="https://img.shields.io/badge/📖_在线演示-立即访问-42b883?style=for-the-badge&logoColor=white" alt="Live demo"/>
  </a>
  <a href="https://github.com/novasheep/Document/generate">
    <img src="https://img.shields.io/badge/🚀_Use_this_template-创建仓库-6c8ebf?style=for-the-badge&logo=github&logoColor=white" alt="Use this template"/>
  </a>
</div>

<div align="center">
  <img src="https://img.shields.io/badge/docsify-4.x-42b883?style=flat-square" alt="docsify"/>
  <img src="https://img.shields.io/badge/build-零构建-6c8ebf?style=flat-square" alt="Zero build"/>
  <img src="https://img.shields.io/badge/Python-3.9+-3776ab?style=flat-square&logo=python&logoColor=white" alt="Python"/>
  <img src="https://img.shields.io/badge/license-MIT-e6a23c?style=flat-square" alt="License"/>
  <img src="https://img.shields.io/github/last-commit/novasheep/Document?style=flat-square&color=b06cbf" alt="Last commit"/>
</div>

<div align="center">
  <a href="README.md">🌍 English</a> ·
  <a href="CONTRIBUTING.md">贡献指南</a> ·
  <a href="CHANGELOG.md">更新日志</a> ·
  <a href="SECURITY.md">安全政策</a> ·
  <a href="https://novasheep.github.io/Document/#/guide/getting-started">快速开始</a>
</div>

---

## 这是什么

**Document** 是一个用 Markdown 写博客的静态站点模板。把文件推进仓库，GitHub Actions 自动发布到 Pages，一分钟左右就能访问。

不需要打包、不需要前端框架、不用装 Node。除了可选的统计脚本需要 Python，其余功能在浏览器里跑。

它和普通 docsify 模板的区别在于**集成度**：博客、作品集、评论、音乐播放器、网页内编辑、自动统计、一键同步都做好了，但每个都能单独关掉。

## 为什么用它

| 特点 | 具体表现 |
| :--- | :--- |
| **零构建** | 没有 webpack / vite / npm，改完 Markdown 直接刷新 |
| **配置优先** | 站点名、仓库、主题色、21 个功能开关，全在 `docs/config/` 四个文件里 |
| **按需加载** | 关掉的功能不加载脚本、不发请求，首屏更干净 |
| **内容隔离** | 文章在 `docs/blog/`，升级模板不会覆盖你的内容 |
| **模块化** | 12 个插件独立成文件，想加想删都不牵一发动全身 |

## 五分钟上手

### 1. 创建仓库

点击页面顶部的 **Use this template**，或者：

```bash
git clone https://github.com/novasheep/Document.git my-blog
cd my-blog
rm -rf .git && git init
```

> 用模板创建的新仓库有独立历史，不会带上本项目的提交记录。这是推荐方式。

### 2. 改配置

只改一个文件就能跑起来 —— `docs/config/site.config.js`：

```javascript
site: {
    name: '我的博客',              // 站点名
    description: '记录技术与生活',
},
repository: {
    owner: '你的GitHub用户名',
    name: '你的仓库名',
    branch: 'main'
}
```

### 3. 本地预览

```bash
python -m http.server 3000 --directory docs
```

打开 <http://localhost:3000>。Windows 用户可以直接双击 `preview.bat`。

> 必须走 HTTP 服务。直接双击 `docs/index.html` 会因为 `file://` 跨域限制导致侧边栏和搜索失效。

### 4. 开启 Pages

仓库 **Settings → Pages**，把 **Source** 设为 **GitHub Actions**（不是 `Deploy from a branch`）。

### 5. 写第一篇并发布

```bash
mkdir -p docs/blog/2026
echo "# 我的第一篇文章" > docs/blog/2026/my-first-post.md
```

在 `docs/_sidebar.md` 里补一行入口，然后：

```bash
git add -A
git commit -m "feat(blog): 新增第一篇文章"
git push origin main
```

等 Actions 跑完（约 1-2 分钟），站点就更新了。Windows 上双击 `sync.bat` 可以一步完成。

完整步骤见 [快速开始](https://novasheep.github.io/Document/#/guide/getting-started)。

## 目录结构

```text
Document
├─ docs/                        站点本体，Pages 发布这个目录
│  ├─ index.html                入口，只有 75 行
│  ├─ config/                   ★ 配置中心
│  │  ├─ site.config.js         站点名、作者、仓库、主题
│  │  ├─ features.config.js     18 个核心功能开关
│  │  ├─ integrations.config.js 评论 / 编辑 / 音乐（默认开启）
│  │  └─ services.config.js     评论 / OAuth / 音乐的凭据
│  ├─ assets/
│  │  ├─ css/                   9 个样式文件，按职责拆分
│  │  └─ js/
│  │     ├─ core/               bootstrap.js、docsify-config.js
│  │     └─ plugins/            12 个独立插件
│  ├─ blog/                     文章
│  ├─ showcase/                 自包含的单页 HTML
│  ├─ guide/                    使用指南
│  ├─ stats/                    统计页（脚本生成）
│  └─ en/                       英文镜像
├─ code/                        Python 工具（统计 / 链接 / 编码 / 标签）
├─ scripts/                     同步与构建脚本
├─ oauth/                       可选的 OAuth 换令牌服务
├─ data/                        统计输出
└─ .github/workflows/           部署 / CI / 统计
```

## 功能一览

### 默认开启

- **全文搜索** — 本地索引，中英文都支持
- **深浅色主题** — 跟随系统，也能手动切换
- **多级侧边栏** — 分组折叠，记住展开状态
- **数学公式** — KaTeX，含 mhchem 化学式
- **流程图** — Mermaid，流程图 / 时序图 / 类图
- **代码增强** — 语言名、复制按钮、折叠
- **表格增强** — 数字列自动右对齐，`^` 纵向合并
- **字数统计** — 页面上显示本页字数
- **图片缩放** — 点击图片放大
- **上下篇分页** — 按侧边栏顺序
- **自动统计** — 字数、代码量、提交活跃度
- **标签与归档** — 从文章元信息生成

### 集成功能（默认开启）

| 功能 | 需要什么 | 配置指南 |
| :--- | :--- | :--- |
| giscus 评论 | 开通 Discussions + giscus App | [评论](https://novasheep.github.io/Document/#/guide/features/comment) |
| 网页内编辑 | GitHub OAuth 或访问令牌 | [编辑](https://novasheep.github.io/Document/#/guide/features/editor) |
| 音乐播放器 | 音源 + 可选的自建 API | [音乐](https://novasheep.github.io/Document/#/guide/features/music) |

这三项默认开启，凭据缺失时会优雅降级：评论显示占位提示、编辑器退回令牌方式、音乐只播本地歌单。想关掉，去 `docs/config/integrations.config.js` 把对应项改成 `false`。

## 配置

所有配置在 `docs/config/` 下四个文件里，正常情况下不需要动 `assets/js/core/`。

```javascript
// integrations.config.js —— 集成功能开关，默认全开
window.DOCUMENT_INTEGRATIONS = {
    comments: true,       // 关着就不加载 giscus
    music: true,          // 关着就不加载播放器
    onlineEditor: true,   // 关着就不加载编辑器
};
```

| 文件 | 内容 |
| :--- | :--- |
| `site.config.js` | 站点名、简介、作者、仓库、主题色、部署路径、页脚 |
| `features.config.js` | 18 个核心功能开关 |
| `integrations.config.js` | 评论 / 编辑 / 音乐开关 |
| `services.config.js` | giscus 凭据、OAuth 配置、音乐接口 |

**fork 之后必须改的地方：**

| 文件 | 配置项 | 改成什么 |
| :--- | :--- | :--- |
| `site.config.js` | `site.name` | 你的站点名 |
| `site.config.js` | `site.description` | 你的站点简介 |
| `site.config.js` | `repository.owner` | 你的 GitHub 用户名 |
| `site.config.js` | `repository.name` | 你的仓库名 |
| `docs/_coverpage.md` | GitHub 链接 | 你的仓库地址 |
| `docs/README.md` | 徽章链接 | 你的仓库地址 |
| `README.md`、`README_zh.md` | 徽章链接 | 你的仓库地址 |

改完这几处，站点就是你的了。其余功能按需开启。

## 写作

文章放在 `docs/blog/`，首行必须是一级标题，标题下面写日期和标签：

```markdown
# 我的第一篇文章

> 2026-12-14
>
> 标签：笔记 / 折腾

正文……
```

标签用来生成[标签页](https://novasheep.github.io/Document/#/blog/tags)，日期用来排序。新建文章后记得在 `docs/_sidebar.md` 补入口。

写作语法速查见 [写作语法](https://novasheep.github.io/Document/#/guide/markdown)。

## 技术栈

| 层 | 选型 | 说明 |
| :--- | :--- | :--- |
| 文档渲染 | [docsify](https://docsify.js.org/) 4.x | 浏览器端解析 Markdown |
| 主题 | Vue 主题 + 自定义 CSS | 主色 `#42b883`，可配置 |
| 评论 | [giscus](https://giscus.app/) | 可选，基于 Discussions |
| 音乐 | [APlayer](https://aplayer.js.org/) | 可选 |
| 部署 | GitHub Pages + Actions | 推送 `main` 自动发布 |
| 统计 | Python 3.9+（仅标准库） | 无第三方依赖 |

外部依赖全部走 CDN，版本在 `assets/js/core/docsify-config.js` 的 `DEPENDENCIES` 表里集中管理。

## 脚本

| 脚本 | 平台 | 作用 |
| :--- | :--- | :--- |
| `sync.bat` | Windows | 一键提交、拉取、推送 |
| `preview.bat` | Windows | 本地预览 |
| `stats.bat` | Windows | 重新生成统计与标签页 |
| `scripts/sync.ps1` | PowerShell | 同步脚本本体，可跨平台用 pwsh 跑 |
| `scripts/build_music.js` | Node（可选） | 扫描歌曲目录生成歌单 |

非 Windows 平台直接敲命令即可，功能等价：

```bash
python -m http.server 3000 --directory docs   # 预览
python code/analyze_docs.py                    # 统计
python code/build_tags.py                      # 标签页
python code/check_links.py --all               # 死链检查
```

## 常用命令

```bash
# 校验
python code/check_links.py --all        # 站内死链
python code/check_encoding.py           # 文件编码（UTF-8 无 BOM）
python code/analyze_docs.py --check     # 统计脚本自检
python code/build_tags.py --check       # 标签脚本自检

# 生成
python code/analyze_docs.py             # 统计页 + data/stats.json
python code/build_tags.py               # 标签页
node scripts/build_music.js             # 本地歌单（需 Node）
```

## 分支模型

| 分支 | 用途 | 长期保留 |
| :--- | :--- | :--- |
| `main` | 模板正式版，推送即部署 | 是 |
| `dev` | 集成分支 | 是 |
| `archive/personal` | 原作者个人站点快照 | 是 |
| `feat/*` `fix/*` `docs/*` `refactor/*` | 短期开发分支 | 否 |

提交信息遵循 [Conventional Commits](https://www.conventionalcommits.org/zh-hans/)。完整规范见 [CONTRIBUTING.md](CONTRIBUTING.md)。

## 贡献

欢迎提 Issue 与 PR：

- 🐛 **Bug / 死链** — [提 Issue](https://github.com/novasheep/Document/issues)
- 💡 **功能建议** — [提 Issue](https://github.com/novasheep/Document/issues)
- 📝 **文档改进** — Fork → `docs/*` 分支 → PR
- 🔧 **代码贡献** — 先看 [CONTRIBUTING.md](CONTRIBUTING.md)，跑一遍校验命令

安全问题请不要公开开 Issue，按 [SECURITY.md](SECURITY.md) 的方式反馈。

## 路线图

- ✅ **v1.0** — 模板化：配置中心、代码模块化、功能开关、文档体系
- 🚧 **v1.1** — 博客化：Front Matter 增强、自动侧边栏、RSS / Sitemap
- 📋 **v2.0** — 现代化：Docsify v5 迁移、主题系统、可视化配置生成器

详细计划见 [CHANGELOG.md](CHANGELOG.md)。

## Star 趋势

[![Star History Chart](https://api.star-history.com/svg?repos=novasheep/Document&type=Date)](https://star-history.com/#novasheep/Document&Date)

## 许可证

整个仓库 —— 框架代码、配置、脚本、工作流以及随模板附带的示例内容 —— 统一以 [MIT License](LICENSE) 授权。可自由商用、修改和再分发。

`archive/personal` 分支中的个人内容属于原作者，早于本模板，不在上述授权范围内。

第三方资源（docsify、APlayer、KaTeX、Mermaid、giscus 等）从 CDN 加载，遵循各自许可证（均为 MIT）。

<div align="center">
  <p>如果这个模板帮到了你，欢迎点一个 ⭐️</p>
</div>
