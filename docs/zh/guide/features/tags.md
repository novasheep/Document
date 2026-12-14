# 标签与归档

脚本扫描博客文章的标签和日期，自动生成标签页；CI 会检查标签页是否过期。**默认开启**（`tags` / `archive`），不需要外部服务。

## 配置

| 配置项 | 所在文件 | 默认值 | 说明 |
| :--- | :--- | :--- | :--- |
| `tags` | `docs/config/features.config.js` | `true` | 标签页开关，关闭后侧边栏隐藏 `/blog/tags.md`、`/zh/blog/tags.md` 入口 |
| `archive` | `docs/config/features.config.js` | `true` | 归档页开关，关闭后隐藏 `/blog/2026/` 等归档入口 |
| `LOCALES` | `code/build_tags.py` | `en` + `zh` 两组 | 分别扫描 `docs/blog` 与 `docs/zh/blog`，各自生成 `tags.md` |
| `BLOG_DIR` / `OUT_MD` | `code/build_tags.py` | `docs/blog`、`docs/blog/tags.md` | 英文博客目录与标签页输出，中文在 `docs/zh/blog/` 下 |
| `SKIP_NAMES` | `code/build_tags.py` | `tags.md`、`README.md` | 不参与归类的索引文件 |
| `SPLIT_RE` | `code/build_tags.py` | 逗号、顿号、斜杠、竖线、分号 | 标签分隔符，支持中英文标点 |

## 开关

开关是 `features.config.js` 里的 `tags` 和 `archive`，默认都是 `true`。关闭后：

- `feature-guards.js` 会把侧边栏里指向标签页、归档页的链接移除；
- 脚本和 CI 照常运行，文件仍然生成，只是入口在导航里看不到。

想同时停掉生成，可以删掉 `.github/workflows/stats.yml` 里的 `build_tags.py` 步骤，或在本地不运行脚本；`tags.md` 本身不会自动删除。

## 标签怎么写

两种写法二选一，脚本优先读 front matter：

**1. Markdown front matter**

```markdown
---
tags: 站点改造, docsify
---

# 文章标题
```

`tags:` 后面用逗号、顿号、斜杠等分隔都可以，例如 `tags: 站点改造 / docsify`。

**2. 正文里的引用行**

```markdown
# 文章标题

> 2026-12-14
>
> 标签：站点改造 / docsify
```

脚本用 `> 标签：` 或 `> Tags:` 匹配，行首允许空格；英文文章写 `> Tags: A / B` 也能识别。日期用单独的 `> YYYY-MM-DD` 行，用于排序和显示「最近更新」；没有日期时按空字符串处理，排序时排在后面。文章标题取第一个 `# ` 一级标题，没有则退回文件名。

标签会自动去掉残留的 `#` 前缀并去重；同一篇文章里重复写同一个标签只计一次。front matter 里的 `tags` 键不区分大小写，`Tags:` 也认。

## 生成规则

`code/build_tags.py` 会遍历 `docs/blog` 和 `docs/zh/blog` 下的所有 `.md`，跳过 `tags.md` 和 `README.md`，为每个语言生成各自的标签页：

- 顶部标签云：按文章数倒序排列，每个标签带文章数量，链接到 `#/blog/tags?id=tag-...`（中文是 `#/zh/blog/tags?id=tag-...`）；
- 「全部标签」表格：标签、文章数、最近更新日期（英文页面用英文文案）；
- 每个标签一个 `##` 小节，列出文章标题、链接和日期，按日期倒序；
- 没有标签的文章归到「未分类」。

链接形式是 `#/blog/tags?id=tag-标签名`，标签名中的空白会替换成 `-`。

## 命令用法

```bash
python code/build_tags.py            # 生成英文和中文两份标签页
python code/build_tags.py --check    # CI 自检：只解析、不写文件，能解析就返回 0
```

Windows 下双击 `stats.bat` 会先跑统计再跑标签生成。

## CI 如何校验

`.github/workflows/ci.yml` 里有两步：

1. `python code/build_tags.py --check`：确认脚本可以解析全部文章；
2. 重新运行 `python code/build_tags.py`，然后检查 `git diff --quiet -- docs/blog/tags.md`。有差异就报错：

```text
标签页已过期，请本地运行 python code/build_tags.py 后提交
```

也就是说，改了文章的标签或日期却没重新生成 `tags.md`，CI 会失败。处理办法是本地运行一次脚本，把生成的 `tags.md` 一起提交。

> 当前 CI 只检查了英文的 `docs/blog/tags.md`，没有检查 `docs/zh/blog/tags.md`；中文镜像的标签页过期时不会触发这步失败。双语结构下建议补上中文的检查。

## 归档

仓库没有单独的归档生成脚本，归档页就是按年份建立的目录页，例如 `docs/blog/2026/README.md` 或主题子目录的 `README.md`；侧边栏里的「归档」入口指向这些目录页。`archive` 开关只控制侧边栏入口是否显示。

## 注意事项

- 标签页是生成文件，不要手改，下次运行会被覆盖；
- 日期行必须单独成行，`> 2026-12-14` 的格式，不能带其他文字；
- front matter 里的 `tags` 行只匹配位于文件最开头的 `--- ... ---` 区块；
- 标签名区分大小写，脚本不会把 `Docsify` 和 `docsify` 合并；
- 中英文标签页互不影响，标签定义在各语言博客目录内。
