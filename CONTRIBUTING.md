# 贡献指南

这个仓库是个人文档站，但也欢迎提 Issue / PR。下面是我自己用的分支与提交规则，照着做能省掉很多来回沟通。

## 在网页端直接编辑

每篇文章右上角、「834 字」左边有 **编辑** 按钮。点开后在弹窗里改这篇 Markdown，保存即提交到 GitHub，Actions 自动部署，不用开终端。

### 方式一：GitHub 官方授权（推荐，配置一次即可）

站点顶部的 `window.__GITHUB_OAUTH` 填好 `clientId` 与 `exchangeUrl` 之后，「编辑」会直接弹出
**GitHub 官方授权窗口**：点 `Authorize` → 回到页面自动进入编辑，不需要手动粘贴任何令牌。

- 注册 OAuth App：<https://github.com/settings/developers>，回调地址填站点根地址；
- 令牌交换服务：部署仓库里 [`oauth/worker.js`](oauth/worker.js) 到 Cloudflare Workers（免费额度足够）；
- 完整步骤见 [`oauth/README.md`](oauth/README.md)。

授权只申请 `public_repo`；令牌只存在当前标签页的 `sessionStorage`，关闭标签页即失效；
保存前会调用 API 校验账号对该仓库确实有 `contents: write` 权限，没有权限的账号无法提交。

### 方式二：细粒度访问令牌（没有配置 OAuth 时的回退）

1. 打开 <https://github.com/settings/personal-access-tokens/new>；
2. Resource owner 选 `novasheep`，Repository access 只勾 `Document` 这一个仓库；
3. Repository permissions 给 **Contents: Read and write**，其余都不用开；
4. 过期时间设 30～90 天，生成后复制令牌（只显示一次）。

把令牌粘进弹窗、点「验证并进入编辑」，同样会先校验写权限。想提前作废，去 <https://github.com/settings/tokens> 撤销它。

### 方式三：直接进 GitHub 官方编辑器

弹窗里的「在 GitHub 中编辑此页」会跳到 github.dev（GitHub 自带的网页版 VS Code），
用你已登录的会话直接改文件、提交，连令牌都不用建，权限也由 GitHub 自己校验。

## 分支模型

项目用「主干 + 短生命周期功能分支」的轻量模型，不搞 Git Flow 那一套。

| 分支 | 用途 | 谁能推 | 部署 |
| :--- | :--- | :--- | :--- |
| `main` | 线上版本，随时可发布 | 仅通过 PR 合并 | 自动部署到 Pages |
| `dev` | 集成分支，攒下一次发布的改动 | 维护者 | 不部署 |
| `feat/*` | 新功能、新页面、新文章 | 任何人 | 不部署 |
| `fix/*` | 修 Bug、修错别字、修死链 | 任何人 | 不部署 |
| `docs/*` | 纯文档调整 | 任何人 | 不部署 |
| `chore/*` | 依赖、脚本、工作流调整 | 维护者 | 不部署 |

> 分支名一律小写，用短横线分隔：`feat/showcase-thumbnails`、`fix/sidebar-404`。

## 日常工作流

```bash
# 1. 从最新 main 开分支
git switch main
git pull --rebase
git switch -c feat/my-new-post

# 2. 写内容
#    docs/blog/2026/my-new-post.md
#    docs/_sidebar.md 增加一行

# 3. 提交（用 sync.bat 也行，会自动带上前缀）
git add -A
git commit -m "feat(blog): 新增一篇 Actions 部署笔记"

# 4. 推送并开 PR
git push -u origin feat/my-new-post
```

在 GitHub 上开 PR 到 `main`，CI 会跑链接检查与编码检查，通过后合并即可。

## 提交信息规范

采用 [Conventional Commits](https://www.conventionalcommits.org/zh-hans/)：

```text
<类型>(<范围>): <描述>
```

| 类型 | 含义 | 例子 |
| :--- | :--- | :--- |
| `feat` | 新内容、新功能 | `feat(showcase): 新增路由栈演示页` |
| `fix` | 修复问题 | `fix(sidebar): 修正统计页链接` |
| `docs` | 文档调整 | `docs(guide): 补充评论配置步骤` |
| `style` | 格式调整，不影响内容 | `style: 统一表格对齐` |
| `refactor` | 重构，行为不变 | `refactor(scripts): 拆分同步脚本` |
| `chore` | 杂项、依赖、工作流 | `chore(ci): 升级 setup-python` |
| `perf` | 性能优化 | `perf(assets): 压缩作品集图片` |

**描述用中文，祈使句，不超过 50 字，结尾不加句号。**

破坏性变更在类型后加 `!`，并在正文说明影响：

```text
feat(guide)!: 调整目录结构，旧链接全部失效

BREAKING CHANGE: chapter1/ 与 chapter2/ 已合并到 guide/
```

## 发布流程

```text
feat/*  →  dev  →  main  →  Actions 自动部署
```

1. 功能分支开发完成，PR 到 `dev`；
2. 攒够一批改动，从 `dev` 开 PR 到 `main`；
3. CI 通过、自己 review 一遍，squash merge；
4. `main` 更新触发 `deploy.yml`，1–2 分钟后线上生效；
5. 打标签记录版本：`git tag -a v2.1.0 -m "站点 2.1"`，`git push --tags`。

个人站点可以简化：小改动直接 `feat/*` → `main`，`dev` 只在做大改版时启用。

## 内容约定

### 文章

- 文件名用英文 `kebab-case`，中文标题写在正文一级标题；
- 首行必须是 `# 标题`（统计脚本靠它取名）；
- 图片放同级 `images/` 目录，用相对路径引用；
- 每篇写完在 `docs/_sidebar.md` 补目录项。

### 作品页

- 放 `docs/showcase/`，单文件 HTML，自带样式；
- 必须有 `<title>` 与 `<meta name="viewport">`；
- 侧边栏引用时加 `':ignore'`，避免 docsify 尝试解析。

### 禁止事项

- 不要手改 `docs/stats/README.md` 与 `data/stats.json`（脚本生成）；
- 不要提交 `.env`、`*.key`、`*.secret` 或任何含密钥的文件；
- 不要提交超过 5MB 的单文件（图片先压缩，见下）；
- 不要直接 push 到 `main`（紧急修复除外，事后补 PR 说明）。

## 图片压缩

```bash
# 需要 pillow
python -c "from PIL import Image; im=Image.open('big.png'); im.thumbnail((1600,1600)); im.save('big.webp','WEBP',quality=82)"
```

截图类图片优先 WebP，质量 80–85 肉眼几乎无差；照片类可用 JPEG。

## 本地检查清单

提交前建议跑一遍（`sync.bat` 已自动执行前两项）：

```bash
python code/analyze_docs.py --check   # 统计脚本可运行
python code/check_links.py --all      # 站内链接无死链
python code/check_encoding.py         # 文件都是 UTF-8
preview.bat                           # 本地预览，肉眼确认
```

## 问题反馈

- Bug / 死链：开 [Issue](https://github.com/novasheep/Document/issues)，附页面链接与截图；
- 内容建议：在对应页面的评论区留言（基于 Discussions）；
- 安全相关：不要公开开 Issue，直接邮件联系仓库所有者。
