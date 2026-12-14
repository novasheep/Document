# 目录结构

站点分三层，改动的边界很清晰：

| 层 | 位置 | 你该不该动 |
| :--- | :--- | :--- |
| 配置 | `docs/config/` | 主要改这里 |
| 框架 | `docs/index.html`、`docs/assets/` | 只在需要扩展功能时动 |
| 内容 | `docs/blog/`、`docs/showcase/`、`docs/guide/` | 日常都在这里写 |

升级模板 = 替换框架层。配置层和内容层不动，你的文章不会被覆盖。

## 完整目录树

```text
Document/
├─ docs/                          GitHub Pages 发布源，原样上线
│  ├─ index.html                  入口，78 行：加载配置 → 核心 → 样式 → docsify
│  ├─ config/                     ★ 配置中心
│  │  ├─ site.config.js           站点名、localized 文案、作者、仓库、主题、i18n、部署、页脚
│  │  ├─ features.config.js       18 个核心功能开关
│  │  ├─ integrations.config.js   评论 / 编辑 / 音乐开关（默认开启）
│  │  └─ services.config.js       giscus / OAuth / 音乐的凭据
│  ├─ assets/
│  │  ├─ css/                     9 个样式文件，按职责拆分
│  │  │  ├─ 00-base.css           变量、基础排版、深色变量
│  │  │  ├─ 10-layout.css         页面骨架
│  │  │  ├─ 20-tables.css         表格
│  │  │  ├─ 30-code.css           代码块
│  │  │  ├─ 40-sidebar.css        侧边栏与导航
│  │  │  ├─ 50-cover.css          封面、语言与主题按钮
│  │  │  ├─ 60-editor.css         页内编辑器
│  │  │  ├─ 70-music.css          音乐播放器
│  │  │  └─ 90-overrides.css      深色覆盖，最后加载
│  │  ├─ js/
│  │  │  ├─ core/                 3 个核心文件
│  │  │  │  ├─ bootstrap.js       合并配置、注入主题与 meta、插件注册表
│  │  │  │  ├─ docsify-config.js  组装 $docsify、按开关注入依赖与插件
│  │  │  │  └─ oauth-callback.js  处理 OAuth 回跳的 ?code=
│  │  │  └─ plugins/              12 个独立插件，每个对应一个开关或常驻
│  │  └─ music/                   local.json、playlist.json（歌单数据）
│  ├─ guide/                      ★ 英文指南（默认语言）
│  │  ├─ getting-started.md  structure.md  markdown.md
│  │  └─ features/                英文功能配置文档
│  ├─ blog/                       英文文章
│  │  ├─ README.md                博客索引
│  │  ├─ tags.md                  标签页（build_tags.py 生成）
│  │  └─ demo/hello-document.md   示例文章，可直接删
│  ├─ showcase/                   英文作品页（自包含单文件 HTML）
│  │  ├─ README.md
│  │  └─ thumbs/                  卡片缩略图
│  ├─ stats/README.md             统计页（analyze_docs.py 生成）
│  ├─ README.md  _coverpage.md  _sidebar.md   英文首页 / 封面 / 侧边栏
│  ├─ .nojekyll                   让 Pages 不要用 Jekyll 处理
│  ├─ logo.svg  logo-full.svg     站点图标
│  └─ zh/                         ★ 中文镜像，结构与英文一一对应
│     ├─ README.md  _coverpage.md  _sidebar.md
│     ├─ guide/                   getting-started / structure / markdown + features/
│     ├─ blog/                    README / tags.md / demo/
│     ├─ showcase/                自包含单页 + thumbs/
│     └─ stats/README.md          统计页中文副本
├─ code/                          Python 工具 + JS 校验
│  ├─ analyze_docs.py             统计文档与代码规模，写统计页与 JSON
│  ├─ build_tags.py               按标签归类文章，生成双语 tags.md
│  ├─ check_links.py              站内死链检查
│  ├─ check_encoding.py           UTF-8 / BOM 检查
│  ├─ check_features.py           开关与插件一致性检查
│  ├─ check_config.js             四个配置文件结构校验（Node）
│  └─ backfill_history.py         统计历史补录
├─ scripts/                       sync.ps1（同步）、build_music.js（歌单生成）
├─ oauth/                         worker.js + README：可选的换令牌服务
├─ data/                          stats.json、stats-history.json（生成物）
├─ .github/workflows/             deploy.yml / ci.yml / stats.yml
├─ sync.bat  preview.bat  stats.bat  music.bat    Windows 双击入口
├─ CONTRIBUTING.md  README.md  README_zh.md
└─ .gitattributes  .gitignore  .gitmessage  LICENSE  logo.svg
```

## 三类内容放哪里

只问一个问题：**能不能写成 Markdown？**

| 答案 | 放哪 | 例子 |
| :--- | :--- | :--- |
| 能 | `docs/blog/`（中文放 `docs/zh/blog/`） | 技术笔记、读书摘要、年度总结 |
| 必须整页独立运行 | `docs/showcase/`（中文 `docs/zh/showcase/`） | Canvas 演示、交互小工具、倒计时页 |
| 讲这个站自己怎么用 | `docs/guide/`（中文 `docs/zh/guide/`） | 上手步骤、目录约定、功能配置 |

`docs/showcase/` 下的页面 docsify 不解析，自带 `<style>`、`<script>`、外链资源都不会和主题打架；引用时在侧边栏链接后加 `':ignore'`。中文目录不是翻译任务：只写你真正要维护的页面即可，两套目录结构对称，但不要求内容一一对应。

## 各目录职责

| 目录 | 职责 | 谁写 |
| :--- | :--- | :--- |
| `docs/config/` | 全部可调项。四个文件加起来就是完整配置 | 你（fork 后必改） |
| `docs/assets/js/core/` | 引导与装配：合并配置、注入主题、按开关加载依赖 | 维护框架时 |
| `docs/assets/js/plugins/` | 每个功能一个文件，独立开关、独立失效 | 加/改功能时 |
| `docs/assets/css/` | 按职责拆分的样式，数字前缀决定加载顺序 | 换主题皮肤时 |
| `docs/guide/`、`docs/zh/guide/` | 站点自身的说明文档 | 写文档时 |
| `docs/blog/`、`docs/zh/blog/` | 你的文章 | 日常 |
| `docs/showcase/`、`docs/zh/showcase/` | 独立 HTML 页面 | 做演示页时 |
| `docs/stats/`、`docs/zh/stats/` | 脚本生成的统计页 | **不要手改** |
| `code/` | 统计、标签、链接、编码、配置校验 | 改工具链时 |
| `scripts/` | 一键同步、歌单生成 | 改工作流时 |
| `oauth/` | 可选的 GitHub 令牌交换 Worker | 配在线编辑时 |
| `data/` | 统计数据输出 | **不要手改** |

## 页面启动顺序

调试时这张图比读代码快：

```text
index.html 开始解析
  ├─ config/site.config.js        → window.DOCUMENT_CONFIG
  ├─ config/features.config.js    → window.DOCUMENT_FEATURES
  ├─ config/integrations.config.js → window.DOCUMENT_INTEGRATIONS
  ├─ config/services.config.js    → window.DOCUMENT_SERVICES
  ├─ core/bootstrap.js            → 合并配置、注入 --theme-color、注册插件入口
  ├─ core/oauth-callback.js       → 有 ?code= 时先处理并跳回原路由
  ├─ assets/css/00 → 90           → 按序加载，90 最后覆盖
  ├─ core/docsify-config.js       → 组装 $docsify，document.write 注入依赖与插件
  └─ docsify.min.js（CDN）        → 接管页面渲染，执行已注册插件
```

`docsify-config.js` 用 `document.write` 同步注入脚本，目的就是让插件在 `docsify.min.js` 初始化前完成注册。插件文件执行时机晚于配置装配，所以 `bootstrap.js` 的 `Document.register()` 会在 `$docsify` 已存在时直接把工厂推进 `plugins` 数组——这条时序是自定义插件能否生效的关键，改动 `core/` 时别破坏它。

## 生成文件

以下文件由脚本写入，手改会在下次运行时被覆盖：

| 文件 | 生成命令 |
| :--- | :--- |
| `docs/stats/README.md`、`docs/zh/stats/README.md` | `python code/analyze_docs.py` |
| `data/stats.json`、`data/stats-history.json` | `python code/analyze_docs.py` |
| `docs/blog/tags.md`、`docs/zh/blog/tags.md` | `python code/build_tags.py` |

本地用 `stats.bat` 一次跑完统计与标签；CI 会检查 `tags.md` 是否与文章同步，Actions 每天定时刷新统计并提交。

## 几个容易忽略的文件

| 文件 | 作用 |
| :--- | :--- |
| `docs/.nojekyll` | 空文件。Jekyll 会吞掉下划线开头的文件，删了它 `_sidebar.md`、`_coverpage.md` 就没了 |
| `docs/_sidebar.md` | 英文导航。**每个目录只有一份**，`alias` 把深层路由也映射到它 |
| `docs/zh/_sidebar.md` | 中文导航，链接必须带 `/zh/` 前缀 |
| `.gitattributes` | `*.md`、`*.js` 等强制 LF；`*.bat`、`*.ps1` 保持 CRLF |
| `.gitmessage` | 提交信息类型提示，与 `CONTRIBUTING.md` 的规范一致 |
