# 自动统计

用 Python 脚本扫描整个仓库的 Markdown 与代码规模，生成统计页和 JSON 数据，并由 GitHub Actions 每天定时刷新。**默认开启**，但需要本机有 Python 3.9+ 或依赖 Actions 运行。

## 配置

| 配置项 | 所在文件 | 默认值 | 说明 |
| :--- | :--- | :--- | :--- |
| `statistics` | `docs/config/features.config.js` | `true` | 统计页入口开关，关闭后侧边栏入口被隐藏 |
| `statistics.page` | `docs/config/services.config.js` | `'stats/README.md'` | 统计页路径；**当前功能插件未读取此键**，`feature-guards.js` 按固定路由列表隐藏入口 |
| `statistics.showOnHome` | `docs/config/services.config.js` | `true` | 首页是否显示统计卡片；**当前未被任何脚本读取** |
| `OUT_MARKDOWN` | `code/analyze_docs.py` | `docs/stats/README.md` | 统计页输出路径；同时会写一份到 `docs/zh/stats/README.md` |
| `OUT_JSON` | `code/analyze_docs.py` | `data/stats.json` | 全量统计数据 |
| `HISTORY_JSON` | `code/analyze_docs.py` | `data/stats-history.json` | 历史快照，最多保留 400 条 |
| `SKIP_DIRS` | `code/analyze_docs.py` | `.git`、`.github/workflows`、`.idea`、`.vscode`、`.venv`、`venv`、`node_modules`、`__pycache__`、`.tmp_tools`、`logs` | 统计时跳过的目录 |
| `SECTION_LABELS` | `code/analyze_docs.py` | `blog/showcase/guide/stats/en/assets` 对应的中文名 | 分区名称映射；当前没有 `zh` 分区条目，中文镜像按 `zh` 原样显示 |

## 开关

开关是 `features.config.js` 里的 `statistics`，默认 `true`。关闭后：

- `feature-guards.js` 会把侧边栏里指向 `/stats/`、`/stats/README.md`、`/zh/stats/`、`/zh/stats/README.md` 的链接移除；
- 统计脚本本身和 `stats.yml` 定时任务不受影响，仍会生成文件，只是站点入口看不到了。

想彻底停掉定时统计，需要删掉或禁用 `.github/workflows/stats.yml`，仅关闭前端开关不会停止 Actions。

## 命令用法

脚本只依赖 Python 标准库，在仓库根目录运行：

```bash
python code/analyze_docs.py            # 生成统计页与 JSON，并追加历史快照
python code/analyze_docs.py --check    # CI 自检：验证脚本能跑通，不写文件
python code/analyze_docs.py --stdout   # 只把统计页 Markdown 打到标准输出，不写文件
python code/analyze_docs.py --quiet    # 不打印摘要，可与上面命令组合
```

Windows 下也可以双击根目录的 `stats.bat`，它会依次执行 `analyze_docs.py` 和 `build_tags.py`。

三种模式的区别：

- 默认模式会写 `docs/stats/README.md`、`docs/zh/stats/README.md`（存在 `docs/zh/` 时）、`data/stats.json`，并把当天快照写进 `data/stats-history.json`；
- `--check` 只做校验，发现渲染结果没有以 `# ` 标题开头就返回 1，不污染历史；
- `--stdout` 直接输出 Markdown，适合调试或管道处理。

## 生成哪些文件

| 文件 | 内容 |
| :--- | :--- |
| `docs/stats/README.md` | 统计页（英文站点入口），包含概览卡片、文档规模、分区占比、文件类型、最长文档、提交活跃度、贡献者、最近提交、历史趋势 |
| `docs/zh/stats/README.md` | 中文镜像的同一份统计页，内容相同 |
| `data/stats.json` | 全量数据，包括每个 Markdown 文件的路径、标题、字数、行数、标题数、代码块数、图片数、链接数，以及 git 统计 |
| `data/stats-history.json` | 每次运行追加的快照，按日期去重，最多保留 400 条 |

字数算法：中文字符逐字计数，拉丁文按单词计数，代码块内容也计入。统计会跳过 `.git` 等目录，但 `docs/` 之外的 `code/`、`scripts/`、`.github/` 会按分区分别统计。

## 定时任务

`.github/workflows/stats.yml` 每天运行一次：

- 触发时间：`cron: "0 18 * * *"`，即 UTC 18:00，对应北京时间 02:00；
- 可以手动触发（`workflow_dispatch`）；
- 流程：安装 Python → 运行 `analyze_docs.py` → 运行 `build_tags.py` → 用 `git-auto-commit-action` 提交 `docs/stats/README.md`、`docs/blog/tags.md`、`data/stats.json`、`data/stats-history.json`;
- 因为用 `GITHUB_TOKEN` 提交不会自动触发 `deploy.yml`，工作流最后会 `createWorkflowDispatch` 手动触发一次部署。

注意当前 `file_pattern` 只列了英文统计页和英文标签页，`docs/zh/stats/README.md` 与 `docs/zh/blog/tags.md` 不在自动提交列表里。双语改动后中文镜像可能落后一次部署，需要的话把它们补进 `file_pattern`。

## 怎么改统计范围

- **跳过更多目录**：编辑 `SKIP_DIRS`；
- **增删站点分区名称**：编辑 `SECTION_LABELS`；
- **调整历史保留条数**：改 `HISTORY_LIMIT`（默认 400）；
- **改统计页输出位置**：改 `OUT_MARKDOWN` / `OUT_JSON` / `HISTORY_JSON`，同时同步 `.github/workflows/stats.yml` 的 `file_pattern` 和 `docs/zh/stats/` 的写入逻辑；
- **改代码行数统计的文件类型**：编辑 `CODE_SUFFIXES`。

`docs/stats/README.md` 里「最近提交」的 GitHub 链接用了硬编码的 `repo_slug = "novasheep/Document"`，fork 后要记得改成自己的仓库。文档里还有 `scripts/stats.bat` 的旧提示，实际入口是根目录的 `stats.bat`。

## 本地预览

```bash
python -m http.server 3000 --directory docs
```

打开 <http://localhost:3000/#/stats/> 查看。统计脚本会读取 git 历史，本地没有 `.git` 时 git 相关区块会降级为不可用，不会报错。
