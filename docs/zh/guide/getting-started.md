# 快速开始

从空仓库到站点上线，五步走完。命令在 Windows、macOS、Linux 上通用。

本地环境只需要 **Git** 和 **Python 3.9+**（预览与统计脚本）；Node.js 只在跑配置校验、JS 语法检查、生成音乐歌单时需要，写文章和部署都不依赖它。

## 1. 创建仓库

推荐用模板，而不是 fork：

1. 打开 <https://github.com/novasheep/Document>
2. 点 **Use this template → Create a new repository**（也可以直接访问 <https://github.com/novasheep/Document/generate>）
3. 起个名字，然后克隆下来：

```bash
git clone https://github.com/<你的用户名>/<你的仓库名>.git my-blog
cd my-blog
```

fork 也能用，但会带上上游提交历史，后续同步模板时容易和自己的内容混在一起。无论用哪种方式，都要做下面第 2 步的改动。

## 2. 改配置

日常只需要改 `docs/config/site.config.js`。最少改这几项：

```javascript
site: {
    name: '我的博客',                       // 站点名：侧边栏标题、浏览器标签页
    description: '记录代码与生活',           // 英文回退简介
    tagline: 'Markdown 写作 · 推送即发布',   // 英文回退标语
},
localized: {
    en: { description: '...', tagline: '...' },
    zh: { description: '...', tagline: '...' }  // 中文页面标题与 meta 用这里
},
repository: {
    owner: '你的GitHub用户名',               // 用户名或组织
    name: '你的仓库名',
    branch: 'main',
},
```

`localized` 会按当前语言覆盖浏览器标题和 meta description；没写的语言回退到 `site` 里的值。`theme.primaryColor`、`i18n.autoDetect`、`footer.text` 都是可选项，按需改。

### fork / 模板后必须改的清单

| 文件 | 配置项 | 改成什么 |
| :--- | :--- | :--- |
| `docs/config/site.config.js` | `site.name` | 你的站点名 |
| `docs/config/site.config.js` | `site.description`、`site.tagline` | 英文简介与标语（回退值） |
| `docs/config/site.config.js` | `localized.en.description`、`localized.en.tagline` | 英文标题与 meta |
| `docs/config/site.config.js` | `localized.zh.description`、`localized.zh.tagline` | 中文标题与 meta |
| `docs/config/site.config.js` | `repository.owner` | 你的 GitHub 用户名或组织名 |
| `docs/config/site.config.js` | `repository.name` | 你的仓库名 |
| `docs/config/site.config.js` | `theme.primaryColor` | 主题色（可选） |
| `docs/config/site.config.js` | `footer.text` | 页脚文案（可选，支持 `{year}` `{name}` `{owner}`） |
| `docs/_coverpage.md` | GitHub 链接、在线演示链接 | 你的仓库地址 |
| `docs/zh/_coverpage.md` | GitHub 链接、在线演示链接 | 你的仓库地址 |
| `docs/README.md`、`docs/zh/README.md` | 徽章与卡片链接 | 你的仓库地址 |
| `README.md`、`README_en.md` | 徽章、在线演示、Issue 等链接 | 你的仓库地址 |

`docs/index.html` 不需要改；站点名、仓库、主题色、功能开关、外部凭据都在 `docs/config/` 下三个文件里。中文侧边栏和中文页面里的站内链接必须带 `/zh/` 前缀，否则会被解析到英文页面。

## 3. 本地预览

Windows 双击根目录的 `preview.bat`，或在仓库根目录执行：

```bash
python -m http.server 3000 --directory docs
```

| 地址 | 打开的是 |
| :--- | :--- |
| <http://localhost:3000/> | 英文首页 |
| <http://localhost:3000/#/zh/> | 中文首页 |
| <http://localhost:3000/#/zh/guide/getting-started> | 本页中文版 |

> 必须走 HTTP 服务。直接双击 `docs/index.html` 会因 `file://` 跨域限制导致侧边栏、搜索、插件失效。
>
> 根路径可能会按浏览器语言/时区自动跳到 `/zh/`（由 `site.config.js` 的 `i18n.autoDetect` 控制）；验证英文页面时直接打开带 `#/` 的地址即可。

改完文件刷新浏览器即可，没有构建步骤。配置改了没生效先按 Ctrl+F5。

## 4. 开启 GitHub Pages

仓库 **Settings → Pages → Source**，选择 **GitHub Actions**，不要选 `Deploy from a branch`。

`deploy.yml` 会做三件事：检出仓库、把 `docs/` 上传为 Pages artifact、部署。它只在推送到 `main` 且改动涉及 `docs/**` 时触发，也可以在 Actions 页面手动 `Run workflow`。权限里的 `pages: write` 和 `id-token: write` 是必须的，所以 Source 不能设成从分支部署。

## 5. 写第一篇并发布

新建中文文章：

```bash
mkdir -p docs/zh/blog/2026
```

新建文件 `docs/zh/blog/2026/my-first-post.md`：

```markdown
# 我的第一篇文章

> 2026-12-14
>
> 标签：笔记 / 折腾

正文从这里开始。
```

在 `docs/zh/_sidebar.md` 的「博客」分组下补一行入口：

```markdown
- 博客
    - [我的第一篇文章](/zh/blog/2026/my-first-post.md)
```

需要英文版时，在 `docs/blog/2026/` 下建同名文章，并写入 `docs/_sidebar.md`。首行必须是一级标题，统计与标签脚本靠它取文章名；标签写成 `> 标签：A / B`。

提交并推送：

```bash
git add -A
git commit -m "feat(blog): 新增第一篇文章"
git push origin main
```

Windows 上也可以双击 `sync.bat`，或执行 `.\scripts\sync.ps1`（提交、拉取变基、推送一条龙；`-Message` 可自定义提交信息，`-NoStats` 跳过统计刷新）。推送后 Actions 约 1–2 分钟完成部署。

发布前建议在本地跑一遍校验，CI 里的检查也能提前发现：

```bash
python code/check_links.py --all
python code/check_encoding.py --quiet
node code/check_config.js
python code/check_features.py --quiet
```

## 下一步

- [目录结构](/zh/guide/structure.md)：每类内容该放哪个目录
- [写作语法](/zh/guide/markdown.md)：公式、流程图、表格、脚注怎么写
- [功能总览](/zh/guide/features/README.md)：按需打开评论、音乐、在线编辑
