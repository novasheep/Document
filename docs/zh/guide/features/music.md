# 音乐播放器

页面右下角挂一个以 APlayer 为核心的播放器面板，支持本地歌单、网易云搜索、账号登录和歌单管理。**默认开启**，开箱即用：搜索框可以直接粘贴网易云链接或数字 ID，账号面板可以粘贴整段 Cookie。

## 配置

| 配置项 | 所在文件 | 默认值 | 说明 |
| :--- | :--- | :--- | :--- |
| `music` | `docs/config/integrations.config.js` | `true` | 播放器开关，打开后加载 `music.js` 与 APlayer |
| `music.api` | `docs/config/services.config.js` | `'https://ncm-api.vercel.app'` | 网易云 API 基地址；留空则只播放本地歌单 |
| `music.localPlaylist` | `docs/config/services.config.js` | `'./assets/music/local.json'` | 本地歌单文件，相对 `docs/` 的路径 |
| `music.onlineSearch` | `docs/config/services.config.js` | `true` | 是否允许搜索在线音乐；**当前插件未读取此键**，实际由 `api` 是否配置决定 |
| `music.account` | `docs/config/services.config.js` | `true` | 是否支持账号登录；**当前插件未读取此键**，实际由 `api` 是否配置决定 |

说明：无论 `onlineSearch` / `account` 取什么值，只要 `api` 非空，搜索框和账号面板都会出现。真正决定能力的是 `api` 是否配置。这两个键目前是为后续扩展保留的，插件里没有读取。

## 搜索框支持粘贴链接和 ID

搜索框（`搜索歌曲、歌手或歌单`）除了关键词，还直接识别网易云链接和纯数字 ID：

| 输入 | 结果 |
| :--- | :--- |
| `https://music.163.com/#/playlist?id=13401847173` | 直接打开该歌单 |
| `https://music.163.com/playlist?id=13401847173` | 同上（不带 `#` 也行） |
| `https://y.music.163.com/m/playlist?id=999` | 同上（移动端链接） |
| `https://music.163.com/#/song?id=123456` | 直接定位到该歌曲 |
| `13401847173`（纯数字） | 歌单模式下当歌单 ID，单曲模式下当歌曲 ID |
| `周杰伦 晴天` | 按关键词搜索 |

识别在 `music.js` 的 `parseNcmRef()` 里完成：先看是否纯数字，再看是否是 `music.163.com` 域名下的链接，从 `?id=` 或 hash 里的 `?id=` 提取 ID，最后按路径里的 `playlist` / `song` / `album` 判断类型。不是网易云链接就退回普通关键词搜索。

## 账号面板的 ID 栏也认歌单链接

「账号」→「用户 ID」标签页的输入框（`用户 ID / 个人主页链接 / 歌单链接`）支持两种用法：

| 输入 | 结果 |
| :--- | :--- |
| 用户 ID（纯数字，如 `123456789`） | 列出该用户的公开歌单 |
| 个人主页链接（`…/user/home?id=数字`） | 同上 |
| 歌单链接（`…/playlist?id=数字`，带不带 `#` 都行） | **直接打开这个歌单** |
| 歌曲链接（`…/song?id=数字`） | 直接定位到该歌曲 |

区分规则：只有带 `http(s)://` 的链接才会走「歌单 / 歌曲链接」识别；**纯数字在这个框里仍按用户 ID 处理**，保持这个框原本的语义，不会把用户 ID 误当歌曲 ID。

## 账号登录：Cookie 三种写法都认

「账号」面板的 Cookie 标签页支持以下三种粘贴方式，都会自动规范成 `MUSIC_U=…`：

| 粘贴内容 | 是否可用 |
| :--- | :--- |
| `MUSIC_U=abc123...` | ✅ 带前缀 |
| `abc123...`（只有值） | ✅ 裸值，自动补前缀 |
| `os=pc; MUSIC_U=abc123; __csrf=xyz`（整段 cookie） | ✅ 自动提取 `MUSIC_U` |
| `cookie: MUSIC_U=abc123` | ✅ 自动去掉 `cookie:` 前缀 |

规范化逻辑在 `normalizeCookie()` 里。Cookie 只存在本标签页 `sessionStorage`（勾选「记住」时存 `localStorage`），不上传、不进仓库。

## 开关

开关是 `integrations.config.js` 里的 `music`，默认 `true`。关闭后：

- 不加载 `assets/js/plugins/music.js`；
- 不加载 APlayer 的 CSS（`aplayer@1.10.1/dist/APlayer.min.css`）和 JS（`aplayer@1.10.1/dist/APlayer.min.js`）；
- 页面右下角没有音波按钮，不会读取 `local.json`，也不会请求任何音乐接口。

打开后，播放器会在除封面页外的所有页面出现（根路径且没有 hash 时视为封面页）。

## 本地歌单怎么放歌

1. 把音频文件放进 `docs/assets/music/songs/`，支持 `mp3`、`m4a`、`aac`、`ogg`、`wav`、`flac`。
2. 文件名推荐写成 **「歌名 - 歌手.mp3」**，例如 `晴天 - 周杰伦.mp3`；只写歌名也可以，歌手会留空。脚本按第一个 ` - `、`–`、`—` 切分。
3. 双击仓库根目录的 `music.bat`（需要安装 Node.js），或执行：

```bash
node scripts/build_music.js
```

脚本会扫描 `docs/assets/music/songs/`，生成 `docs/assets/music/local.json`，结构是 `{ title, note, count, tracks: [{ name, artist, src }] }`，并按文件名自然排序。然后刷新页面即可。

注意：`local.json` 的 `note` 和 `scripts/build_music.js` 的用法说明里都还写着 `scripts/music.bat`，实际入口是根目录的 `music.bat`，位于 `scripts/build_music.js` 旁边的是 `scripts/sync.ps1`。

如果 `songs/` 目录不存在，脚本会自动创建并提示；如果 `local.json` 里没有曲目，播放器会退而读取 `docs/assets/music/playlist.json` 的 `favorites` 作为收藏列表。

## 接口留空时

`services.music.api` 留空时播放器只播本地歌单：默认曲目来自 `local.json`，播放列表保存在 localStorage 的 `docsify-music-list-v4`，刷新页面会恢复上次列表；点「恢复默认歌单」可以回到 `local.json` 的内容。页面右侧账户面板、搜索、我的歌单等入口虽然还在，但没有可用接口，点了不会成功。想让界面彻底干净，直接把 `music` 关掉即可。

想播放在线音乐，可以把 `api` 指向一个兼容网易云接口（`/search`、`/song/url`、`/song/detail`、`/user/account` 等）的服务，例如自建的 NeteaseCloudMusicApi 部署实例。公开演示接口可能限流，不建议长期依赖。

## 版权提醒

放进仓库的音频要有播放和分发权利。没有授权的商业歌曲不要提交到公开仓库，可以考虑关闭 `music` 或只保留自己拥有版权的素材。会员曲目的播放依赖登录 Cookie，插件不会绕过版权限制；不提供任何可用的公开音源时会提示「暂无可用音源」。

## 常见行为

- 刷新后播放列表恢复记忆；切歌、移除、清空都会写回 localStorage；
- 根路径的封面页不显示播放器，站内其他页面会有；
- 播放器固定为不自动播放（`preload: 'none'`），需要用户点播放；
- 想支持自己的歌单，不用改 JS，改 `localPlaylist` 指向的 JSON 即可，字段与 `local.json` 一致。

## 注意事项

| 现象 | 原因 |
| :--- | :--- |
| 打开开关后按钮不出现 | APlayer 依赖通过 `docsify-config.js` 的 `DEPENDENCIES` 随 `music` 一起注入，确认 CDN 可访问 |
| 搜索没有结果 | `music.api` 为空或接口不可用 |
| 歌曲放不出声 | 直链返回 http 被拦截、或音源需要会员登录 |
| 换歌单后列表没更新 | `local.json?v=` 带时间戳请求，强制刷新页面即可 |
