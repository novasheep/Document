# 使用指南

这几页讲的是**这个站自己**怎么运作：怎么从模板建站、内容放哪、Markdown 怎么写、21 个功能开关怎么配。

站点是「英文为主、中文镜像」的双语结构：英文在 `docs/` 根下，访问路径是 `/`；中文在 `docs/zh/` 下，访问路径是 `/zh/`。本目录是中文指南，英文原版在 `docs/guide/`。中文页面里的站内链接统一以 `/zh/` 开头。

| 项目 | 说明 |
| :--- | :--- |
| 站点根 | `docs/`，GitHub Pages 直接发布这个目录 |
| 技术栈 | docsify 4 + 原生 CSS/JS，零构建，没有打包器 |
| 配置中心 | `docs/config/` 四个文件：`site.config.js`、`features.config.js`、`integrations.config.js`、`services.config.js` |
| 发布 | 推送到 `main` → `.github/workflows/deploy.yml` → GitHub Pages |

## 核心指南

| 页面 | 用途 | 什么时候看 |
| :--- | :--- | :--- |
| [快速开始](/zh/guide/getting-started.md) | 从 Use this template 建仓库到第一篇上线，含 fork 后必改清单 | 第一次搭站 |
| [目录结构](/zh/guide/structure.md) | 真实目录树、三类内容放哪、页面启动顺序、生成文件 | 找文件、判断内容归属 |
| [写作语法](/zh/guide/markdown.md) | 本站真正支持的 Markdown 写法速查，示例可直接复制 | 写文章前 |
| [功能总览](/zh/guide/features/README.md) | 21 个开关按「核心 / 集成」分组，附对应配置页 | 想开或关某个功能 |

## 功能配置

以下 12 篇按配置对象划分。评论、在线编辑、音乐三项默认开启，凭据留空时会优雅降级。

| 页面 | 开关 / 配置 | 讲什么 |
| :--- | :--- | :--- |
| [全文搜索](/zh/guide/features/search.md) | `search` | 本地全文索引、搜索路径、占位文案 |
| [主题与深浅色模式](/zh/guide/features/theme.md) | `darkMode`、`theme.*` | 主色、初始模式、切换按钮、侧边栏宽度 |
| [侧边栏与导航](/zh/guide/features/sidebar.md) | `sidebarFold`、`navigation.*` | 多级折叠、展开状态记忆、上下篇、回顶 |
| [Markdown 扩展能力](/zh/guide/features/markdown-ext.md) | `codeEnhance`、`tableEnhance`、`math`、`mermaid`、`zoomImage`、`wordCount` | 代码块、表格、公式、流程图、图片缩放 |
| [多语言](/zh/guide/features/i18n.md) | `i18n`、`i18n.*` | 英文 `/` 与中文 `/zh/`、自动检测、切换器 |
| [giscus 评论](/zh/guide/features/comment.md) | `comments`、`giscus.*` | Discussions 评论接入（默认开启） |
| [页内在线编辑](/zh/guide/features/editor.md) | `onlineEditor`、`repository.*`、`oauth.*` | 网页内改 Markdown 并提交（默认开启） |
| [GitHub OAuth](/zh/guide/features/oauth.md) | `oauth.*` | 注册 OAuth App、回调地址、换令牌服务 |
| [音乐播放器](/zh/guide/features/music.md) | `music`、`music.*` | APlayer、本地歌单与版权提醒（默认开启） |
| [自动统计](/zh/guide/features/stats.md) | `statistics`、`analyze_docs.py` | 统计页输出、`stats.yml` 定时刷新 |
| [标签与归档](/zh/guide/features/tags.md) | `tags`、`archive`、`build_tags.py` | 标签页生成、两种标签写法、CI 校验 |
| [部署配置](/zh/guide/features/deploy-config.md) | `deploy.*` | `baseUrl`、`subPath` 与 Pages 子路径规则 |

## 新手推荐顺序

| 顺序 | 读哪篇 | 读完能做什么 |
| :--- | :--- | :--- |
| 1 | [快速开始](/zh/guide/getting-started.md) | 建好仓库、改完必改项、本地预览、开启 Pages 并发布第一篇 |
| 2 | [目录结构](/zh/guide/structure.md) | 知道文章、作品、指南分别放哪，哪些文件是脚本生成的 |
| 3 | [写作语法](/zh/guide/markdown.md) | 会写标题、表格、代码块、公式、流程图和脚注 |
| 4 | [功能总览](/zh/guide/features/README.md) | 找到每个功能对应的开关和配置页 |
| 5 | [功能配置](/zh/guide/features/README.md) 里按需挑 | 打开评论、在线编辑、音乐等可选功能 |

只想写作、不想碰配置：看「快速开始」+「写作语法」就够，新建文章后在 `docs/zh/_sidebar.md` 补一行入口。

## 三条硬约定

- 中文页面的站内链接一律写 `/zh/...`；英文页面的链接写 `/...`。相对链接会被解析成错误路由，不要用。
- 配置只改 `docs/config/`；功能逻辑在 `docs/assets/js/plugins/`，引导与装配在 `docs/assets/js/core/`。正常情况下不需要动 `core/`。
- 脚本生成的文件不要手改：`docs/stats/README.md`、`docs/zh/stats/README.md`、`docs/blog/tags.md`、`docs/zh/blog/tags.md`、`data/stats.json`、`data/stats-history.json`。

## 本地校验

改完文档或配置，提交前跑一遍（Windows 下也能直接执行）：

```bash
python code/check_links.py --all        # 站内死链
python code/check_encoding.py --quiet   # UTF-8 无 BOM
node code/check_config.js               # 三个配置文件结构
python code/check_features.py --quiet   # 开关与插件是否一致
```

预览用 `preview.bat`，或 `python -m http.server 3000 --directory docs`，然后打开 <http://localhost:3000/#/zh/>。
