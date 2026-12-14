# Document 模板化重构 · 第一阶段分析报告

> 状态：阶段 0（分析）已完成，待确认后进入阶段 1
> 基线提交：`8885043`（= `origin/main`）
> 备份标签：`backup/pre-template-v1`
> 重构分支：`refactor/template-v1`

---

## 1. 当前项目结构及功能清单

### 1.1 实际结构（76 个跟踪文件）

```text
Document/
├─ docs/                     GitHub Pages 发布源
│  ├─ index.html             7483 行 —— 全部配置 + 全部 CSS(3302行) + 全部 JS(约3000行)
│  ├─ README.md / _coverpage.md / _sidebar.md
│  ├─ blog/2026/             3 篇文章（个人记录）
│  ├─ showcase/              4 个单文件 HTML（个人作品）+ thumbs/
│  ├─ guide/                 4 篇（结构 / 语法 / 部署 / 评论）
│  ├─ en/                    英文镜像，但 deploy.md 与 markdown.md 实为中文复制品
│  ├─ stats/README.md        脚本生成
│  └─ assets/music/          **8 首 mp3（约 35MB）+ local.json + playlist.json + xue.json**
├─ code/                     Python：analyze_docs(32KB) / check_links / check_encoding / build_tags / backfill_history
├─ scripts/                  sync.ps1 + build_music.js
├─ oauth/                    Cloudflare Worker 换令牌
├─ data/                     stats.json + stats-history.json
├─ .github/workflows/        deploy.yml / ci.yml / stats.yml
└─ 4 个 .bat 入口            sync / preview / stats / music
```

### 1.2 功能清单（重构前，共 22 项，作为验收基线）

| # | 功能 | 实现位置 | 依赖 |
| :-- | :--- | :--- | :--- |
| 1 | Markdown 渲染 | docsify 4 | CDN |
| 2 | 深浅色主题 | index.html 插件 + localStorage | — |
| 3 | 多级侧边栏折叠 | index.html 插件（MutationObserver） | — |
| 4 | 全文搜索 | docsify-search | CDN |
| 5 | 多语言切换 | `#lang-selector` + `docs/en/` | — |
| 6 | 音乐播放器（搜索/播放/收藏/账号/歌单） | index.html 约 1000 行 + APlayer | NCM 公共 API |
| 7 | GitHub OAuth 授权 | index.html + `oauth/worker.js` | Cloudflare Worker |
| 8 | 网页在线编辑 | index.html 插件 | GitHub API |
| 9 | 细粒度令牌回退 | index.html | GitHub API |
| 10 | giscus 评论 | index.html 插件 | giscus.app |
| 11 | 作品集 | `docs/showcase/` | — |
| 12 | 自动统计 | `code/analyze_docs.py` + stats.yml | — |
| 13 | 代码复制 | docsify-copy-code | CDN |
| 14 | 代码块折叠 + 语言标题栏 | index.html 插件 | — |
| 15 | Mermaid | docsify-mermaid + mermaid 11 | CDN |
| 16 | KaTeX + mhchem | 自定义插件 | CDN |
| 17 | 字数统计 | docsify-count | CDN |
| 18 | 上下篇分页 | docsify-pagination | CDN |
| 19 | 表格增强（数字右对齐/纵向合并） | index.html 插件 | — |
| 20 | 图片缩放 / 相对路径修正 / 缩略图 | 插件 + zoom-image | — |
| 21 | 一键同步 / 本地预览 | 4 个 .bat + sync.ps1 | — |
| 22 | 自动部署 + CI | 3 个 workflow | — |

---

## 2. 已发现的架构问题

### P0（阻塞模板化）

1. **配置零散硬编码**：`novasheep/Document` 在 index.html 出现 5 处、`NCM_API`、giscus 四元组、同步脚本内的仓库地址各自独立，用户必须读懂 7483 行才能改。
2. **index.html 单文件巨石**：CSS 3302 行 + JS 约 3000 行 + 配置混在一起，无法按需加载，也不符合你要的「内容/配置/框架/插件分离」。
3. **18 项功能无开关**：关闭评论要删代码，关闭音乐要删上千行。
4. **35MB 音频入库**：8 首版权歌曲进入 git 历史，模板仓库臃肿。
5. **许可证自相矛盾**：`LICENSE` 是 MIT，但 README 底部声明 CC BY-NC-SA 4.0。GitHub 侧栏显示 MIT，实际声明互斥。
6. **会话存储表述错误**：README 称「令牌只存在 sessionStorage，关闭即失效」——关闭标签页只清除本地存储，GitHub 已签发的令牌在服务端仍然有效。这是安全误导。
7. **公共代理默认启用**：`cors-anywhere.azm.workers.dev` 为第三方公共服务，依赖他人基础设施换令牌。

### P1（维护性）

8. `docs/en/` 是伪英文镜像：`deploy.md`、`markdown.md` 实为中文内容的复制，导航却标为英文。
9. 英文 `structure.md` 仍描述已废弃的 `chapter1/chapter2` 结构。
10. 新建文章需手工改 `_sidebar.md`，无自动索引、无 Front Matter、无标签字段规范。
11. 无 `CHANGELOG.md` / `SECURITY.md` / `AGENTS.md`。
12. CI 只查 Python 语法与链接，不查 JS 语法、配置有效性、功能开关、敏感信息。
13. 10 个分支全部是已合并的音乐开发分支（`main..branch` 独有提交均为 0）。

---

## 3. 拟调整的目录结构

保持技术栈不变（无打包器、无框架），按职责拆分：

```text
docs/
├─ index.html                 只保留：配置引入 + 按开关挂载脚本（目标 < 120 行）
├─ config/
│  ├─ site.config.js          站点基本信息 + 作者 + 仓库
│  ├─ features.config.js      功能开关（18 项，默认安全关闭外部依赖类）
│  └─ README.md               配置项逐条说明
├─ assets/
│  ├─ css/  base / theme-dark / components / plugins/*.css
│  └─ js/   core/*.js  plugins/*.js
├─ plugins/                   音乐 / 编辑器 / 评论 / 统计 / 导航（每个独立、可关闭）
├─ themes/                    主题变量与皮肤
├─ blog/ showcase/ guide/ stats/ en/
```

---

## 4. 原有文件的迁移映射

| 原路径 | 新路径 | 处理 |
| :--- | :--- | :--- |
| `docs/index.html` 内联 CSS | `docs/assets/css/*.css` | 按 12 个段切分 |
| `docs/index.html` 内联插件 | `docs/assets/js/plugins/*.js` | 按 10 个 function 切分 |
| `docs/index.html` 配置 | `docs/config/*.js` | 抽取 + 补开关 |
| `docs/blog/2026/*.md` | `docs/blog/demo/` | 保留 1 篇作示例 |
| `docs/showcase/*.html` | 保留 2 个通用演示 | 个人向页面入归档分支 |
| `docs/assets/music/songs/*.mp3` | 移出仓库 + `.gitignore` | 保留播放器功能 |
| `docs/en/guide/*.md` | 重写真实英文 | 不保留伪译文 |
| `docs/guide/*.md` | 拆成 6 篇 + 12 篇功能文档 | 全部重写 |

---

## 5. 分支整理方案

| 分支 | 处理 |
| :--- | :--- |
| `main` | 模板正式版 |
| `dev` | 保留 |
| `archive/personal` | **待建**（你指定的命名，替代我已建的 `archive/legacy-site-2026`） |
| `feat/*` `fix/*` `docs/*` `refactor/*` | 短期，合并后删 |
| 现有 10 个音乐分支 | **删除清单待确认**（独有提交均为 0，已入 main 与备份标签） |

已验证：10 个分支 `main..<branch>` 独有提交数全部为 0。

---

## 6. 安全风险

| 项 | 现状 | 处置 |
| :--- | :--- | :--- |
| OAuth Client ID 硬编码 | 前端明文（PKCE 下可接受） | 改为配置项，默认空 |
| 令牌存储表述 | 文档错误 | 改为准确表述 + 建议短有效期 |
| 第三方 CORS 代理 | 默认启用 | 默认关闭，提示自建 |
| NCM 公共 API | 默认启用 | 默认关闭 |
| giscus | 已启用 | 默认关闭 |
| 音频版权 | 8 首歌曲入库 | 移出 |
| Actions 权限 | deploy 正确最小化；stats 为 `contents:write` | 保留并注释 |
| 许可证 | MIT 与 CC 冲突 | 拆分：代码 MIT / 演示内容 CC BY 4.0 |

---

## 7. 分阶段计划与验收标准

| 阶段 | 内容 | 验收 |
| :--- | :--- | :--- |
| 0 | 分析（本文档） | 你确认 |
| 1 | 归档 + 备份标签 + 分支清理 | 归档分支不含部署触发；标签可回滚 |
| 2 | 配置中心 + 目录骨架 | 改 `site.config.js` 即改名/改仓库 |
| 3 | CSS/JS 拆分 | index.html < 120 行；22 项功能逐项点验 |
| 4 | 功能开关 | 关闭全部可选功能后无对应网络请求 |
| 5 | 文档体系（20 篇） | 命令/路径与代码一致，`check_links` 通过 |
| 6 | CI 增强 + 测试 | 新增 5 类检查全绿 |
| 7 | 模板化收尾 | Use this template 验证可用 |

---

## 8. 需要你确认的三件事

1. **分支命名**：你指定 `archive/personal`，我已建的 `archive/legacy-site-2026` 是否删除重建为 `archive/personal`？
2. **远程分支删除**：10 个音乐分支确认全部删除？（本地已验证独有提交为 0）
3. **Docsify v5**：按你的要求单独开 `refactor/docsify-v5` 分支、不与本次混合，确认？
