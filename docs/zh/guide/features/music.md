# 音乐播放器

页面右下角挂一个以 APlayer 为核心的播放器面板，支持本地歌单、网易云搜索、账号登录和歌单管理。**默认开启**，接口留空时会优雅降级为只播本地歌单，所以可以安全地保持开启。

## 配置

| 配置项 | 所在文件 | 默认值 | 说明 |
| :--- | :--- | :--- | :--- |
| `music` | `docs/config/integrations.config.js` | `true` | 播放器开关，打开后加载 `music.js` 与 APlayer |
| `music.api` | `docs/config/services.config.js` | `''` | 网易云 API 基地址；留空则只播放本地歌单 |
| `music.localPlaylist` | `docs/config/services.config.js` | `'./assets/music/local.json'` | 本地歌单文件，相对 `docs/` 的路径 |
| `music.onlineSearch` | `docs/config/services.config.js` | `false` | 是否允许搜索在线音乐；**当前插件未读取此键** |
| `music.account` | `docs/config/services.config.js` | `false` | 是否支持账号登录；**当前插件未读取此键** |

说明：无论 `onlineSearch` / `account` 取什么值，只要 `api` 非空，搜索框和账号面板都会出现；`api` 留空时搜索会指向相对路径从而失败，账号登录也没有可用的后端。真正决定能力的是 `api` 是否配置。`onlineSearch`、`account` 这两个键目前是为后续扩展保留的，插件里没有读取。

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
