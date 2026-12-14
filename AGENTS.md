# AGENTS.md

给 AI 协作者与自动化代理的工作规则。人类贡献者看 [CONTRIBUTING.md](CONTRIBUTING.md)。

## 项目是什么

docsify 4 驱动的零构建静态站点，GitHub Pages 发布 `docs/` 目录。Markdown 在浏览器端解析，推送到 `main` 后由 Actions 部署。双语：英文在 `docs/`（路径 `/`），中文镜像在 `docs/zh/`（路径 `/zh/`）。

## 技术栈约束

| 约束 | 含义 |
| :--- | :--- |
| 零构建 | 不引入 webpack / vite / rollup / esbuild，不加 `package.json` 的构建脚本 |
| 无框架 | 不用 React / Vue / Svelte。原生 DOM + 事件监听 |
| 无包管理 | 没有 `node_modules` 依赖。第三方库只从 CDN 加载，版本写在 `docs/assets/js/core/docsify-config.js` 的 `DEPENDENCIES` 表 |
| 脚本只准标准库 | `code/*.py` 只用 Python 3.9+ 标准库；`code/check_config.js` 只用 Node 内置模块 |
| 模块化 | 新功能是 `docs/assets/js/plugins/` 下的独立文件 + `features.config.js` 里的一个开关；不要往 `core/` 里堆逻辑 |
| 兼容 | 目标浏览器为现代 Chrome / Edge / Safari / Firefox；不使用需要转译的语法（可选链、`?.` 无妨，但不要用实验特性） |

## 改代码前必须读的文件

按顺序读，别跳过：

| 文件 | 为什么读 |
| :--- | :--- |
| `docs/config/site.config.js` | 全部站点配置与 `localized` 双语文案 |
| `docs/config/features.config.js` | 18 个核心开关，决定哪些插件与 CDN 依赖被加载 |
| `docs/config/integrations.config.js` | 评论 / 编辑 / 音乐开关（默认开启），合并进 `Document.features` |
| `docs/config/services.config.js` | giscus / OAuth / 音乐凭据 |
| `docs/assets/js/core/bootstrap.js` | 配置合并、主题注入、插件注册表 |
| `docs/assets/js/core/docsify-config.js` | `$docsify` 组装、`DEPENDENCIES` 与 `PLUGIN_FILES` 两张表 |
| `docs/index.html` | 78 行，加载顺序即依赖顺序 |

改插件前再看对应文件开头的注释块：每个插件都写了「功能开关是哪个」。

## 目录职责边界

| 路径 | 归谁 | 改动条件 |
| :--- | :--- | :--- |
| `docs/config/` | 使用者 | 默认改这里。任何可调项都应在此，不写死在代码里 |
| `docs/assets/js/core/` | 框架 | 只在扩展装配机制时改。改完必须验证全部插件仍生效 |
| `docs/assets/js/plugins/` | 单个功能 | 一个文件一个功能，自包含，不得依赖其它插件内部实现 |
| `docs/assets/css/` | 样式 | 按数字前缀顺序加载；新增样式优先放 `90-overrides.css`，或新建文件并在 `index.html` 里插到 90 之前 |
| `docs/index.html` | 入口 | 只在增删配置文件或 CSS 时动，保持「只做加载」 |
| `docs/blog/`、`docs/zh/blog/` | 内容 | 文章与索引 |
| `docs/guide/`、`docs/zh/guide/` | 内容 | 站点自身文档，中英各一套 |
| `docs/showcase/`、`docs/zh/showcase/` | 内容 | 自包含单页 HTML |
| `code/`、`scripts/` | 工具链 | 改完必须跑对应 `--check` |
| `.github/workflows/` | CI | 改完确认 `ci.yml` 仍能通过 |
| `oauth/` | 可选服务 | Cloudflare Worker，与站点解耦 |

## 配置优先级：改 config，不改 core

新增可调行为时：

1. 在 `docs/config/site.config.js`（或 `features.config.js`）加键与注释；
2. 在 `docs/assets/js/core/bootstrap.js` 的 `DEFAULTS` / `FEATURE_DEFAULTS` 里补同样的默认值（合并逻辑只合并一层，键名必须一致）；
3. 插件里通过 `Document.config` / `Document.features` / `Document.services` 读取，不直接读 `window.DOCUMENT_*`；
4. 跑 `node code/check_config.js` 与 `python code/check_features.py`。

**禁止**为了让某个值生效而在插件里硬编码仓库地址、用户名、ID、URL。这类值只允许出现在 `docs/config/`。

## 插件注册的时序约束

`docsify-config.js` 用 `document.write` 注入插件，插件脚本的执行时机**晚于** `$docsify.plugins` 数组的初次组装。因此 `bootstrap.js` 的 `Document.register(name, featureKey, factory)` 在 `$docsify` 已存在时会直接把工厂推进 `plugins`。改动 `bootstrap.js` 或 `docsify-config.js` 的加载顺序前，先用无头浏览器确认插件仍生效（见「如何验证」），否则会出现「代码没错但插件全部不工作」。

## 提交信息规范

Conventional Commits，描述用中文祈使句，不超过 50 字，结尾不加句号：

```text
<类型>(<范围>): <描述>
```

| 类型 | 用途 | 例子 |
| :--- | :--- | :--- |
| `feat` | 新功能、新页面、新文章 | `feat(blog): 新增一篇部署笔记` |
| `fix` | 修 Bug、错别字、死链 | `fix(sidebar): 修正统计页链接` |
| `docs` | 纯文档 | `docs(guide): 补充 fork 后必改清单` |
| `style` | 格式调整 | `style: 统一表格对齐` |
| `refactor` | 行为不变的重构 | `refactor(core): 拆分配置装配` |
| `perf` | 性能 | `perf(assets): 压缩缩略图` |
| `chore` | 杂项、工作流、脚本 | `chore(ci): 增加 JS 语法检查` |
| `ci` / `build` / `test` / `revert` | 见 `.gitmessage` | — |

破坏性变更在类型后加 `!` 并在正文写 `BREAKING CHANGE:`。类型清单在 `.gitmessage`，与 `CONTRIBUTING.md` 一致。

## 校验命令（提交前必跑）

```bash
python code/check_links.py --all          # 站内死链（含仓库根 README）
python code/check_encoding.py --quiet     # UTF-8 且不带 BOM
node code/check_config.js                 # 四个配置文件结构合法
python code/check_features.py --quiet     # 开关与插件一致（开关没人读 / 读了不存在的键）
python code/analyze_docs.py --check       # 统计脚本自检
python code/build_tags.py --check         # 标签脚本自检
node --check docs/assets/js/core/bootstrap.js   # JS 语法（CI 用同一命令）
```

`ci.yml` 还会检查：`py_compile` 四个 Python 脚本、双语 `tags.md` 是否与文章同步、站点必需文件是否齐全、`docs/assets/js` 与 `docs/config` 下所有 `*.js` 的 `node --check`。本地提前跑一遍能省一次 push。

## 如何验证改动

**一、预览**：`python -m http.server 3000 --directory docs`，Windows 双击 `preview.bat`。必须走 HTTP，`file://` 下侧边栏、搜索、插件全部失效。

**二、页面自检（无头浏览器）**：本机装了 Chrome 时，用 dump-dom 检查渲染结果里有没有预期的 DOM 标记：

```powershell
& "C:\Program Files\Google\Chrome\Application\chrome.exe" `
  --headless=new --disable-gpu --no-sandbox --virtual-time-budget=12000 `
  --dump-dom "http://127.0.0.1:3000/#/zh/blog/demo/hello-document" > "$env:TEMP\dom.html"
```

缺任何一个标记都说明对应插件没生效：

| 标记 | 对应功能 |
| :--- | :--- |
| `code-head`、`code-lang`、`code-copy` | 代码块增强（`codeEnhance`） |
| `class="katex-block"`、`class="katex"` | 公式（`math`） |
| `class="mermaid"` + 内嵌 `<svg>` | 流程图（`mermaid`） |
| `class="footnote"`、`footnote-ref` | 脚注（`footnote.js` 常驻） |
| `fold-title`、`fold-group` | 侧边栏折叠（`sidebarFold`） |
| `lang-selector` | 语言切换（`i18n`） |
| `theme-toggle` | 深浅色按钮（`darkMode`） |
| `doc-footer` | 页脚（`footer` + `feature-guards.js`） |
| `class="num"` | 表格数字右对齐（`tableEnhance`） |

检查双语两条路径：`/#/` 与 `/#/zh/`。悬空页（`/#/` 下没有的 `zh` 页面）应以 404 呈现，而不是渲染成英文。

**三、配置与开关**

`node code/check_config.js` 会实际执行四个配置文件并校验字段类型与枚举值；`python code/check_features.py` 会交叉比对开关、`PLUGIN_FILES` 与插件文件是否存在。改配置后这两条必跑。

**四、脚本产物**

改了 `code/` 或文章元信息后，运行 `python code/analyze_docs.py` 与 `python code/build_tags.py`，确认生成物变更符合预期再提交。

## 禁止事项

| 禁止 | 原因 |
| :--- | :--- |
| 提交任何密钥、token、client_secret | 前端明文可见，且会进 git 历史。`oauth.allowPublicProxy` 默认 `false`，不要改 |
| 提交超过 5MB 的单文件 | 仓库体积。图片先压缩成 WebP/JPEG |
| 提交音频、视频源文件 | `.gitignore` 未覆盖时尤其注意。歌单只提交 JSON |
| 手改生成文件 | `docs/stats/README.md`、`docs/zh/stats/README.md`、`docs/blog/tags.md`、`docs/zh/blog/tags.md`、`data/stats.json`、`data/stats-history.json` 会被脚本覆盖 |
| 直接 push 到 `main` | 走 `feat/*`、`fix/*`、`docs/*` 分支再 PR（`sync.ps1` 会对 `main` 提示确认） |
| 删除 `docs/.nojekyll` | 删了之后 `_sidebar.md`、`_coverpage.md` 会被 Jekyll 吞掉 |
| 改 `.gitattributes` 的换行规则 | `*.bat`、`*.ps1` 必须 CRLF，其余必须 LF |
| 在插件里 `console.log` 调试后不删 | 控制台噪音会掩盖真实报错 |
| 用相对链接写站内跳转 | 会解析成错误路由，中文页面一律 `/zh/...` |
| 跨语言混链 | 中文文档链中文镜像，英文文档链英文页面 |

## 遇到问题先看这里

| 现象 | 先查 |
| :--- | :--- |
| 页面空白、侧边栏没出来 | 是否用 `file://` 打开；`docs/index.html` 的加载顺序是否被打乱 |
| 开关改了没效果 | `python code/check_features.py`；该键是否真被某个插件读取 |
| 修改配置后浏览器还是旧值 | Ctrl+F5；`bootstrap.js` 里配置合并是否只合并了一层 |
| 中文页面跳到英文 | 链接是否漏了 `/zh/` 前缀；`docs/zh/_sidebar.md` 的路径基准是 `docs/` |
| 标签页 / 统计页被 CI 判为过期 | 本地跑 `python code/build_tags.py`、`python code/analyze_docs.py` 后提交 |
| CDN 依赖加载失败 | 控制台看 `[Document] 资源加载失败`，检查 `DEPENDENCIES` 表里的 URL |