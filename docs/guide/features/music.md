# Music player

An APlayer panel in the bottom-right corner with a local playlist, NetEase Cloud
Music search, account lookup and playlist management. **On by default** and works
out of the box: paste a NetEase link or numeric ID into the search box, or paste a
full cookie into the account panel.

## Configuration

| Setting | File | Default | Notes |
| :--- | :--- | :--- | :--- |
| `music` | `docs/config/integrations.config.js` | `true` | Loads `music.js` and APlayer |
| `music.api` | `docs/config/services.config.js` | `'https://ncm-api.vercel.app'` | NetEase-compatible API base URL; empty means local playlist only |
| `music.localPlaylist` | `docs/config/services.config.js` | `'./assets/music/local.json'` | Local playlist file, relative to `docs/` |
| `music.onlineSearch` | `docs/config/services.config.js` | `true` | Reserved — the plugin never reads it |
| `music.account` | `docs/config/services.config.js` | `true` | Reserved — the plugin never reads it |

`onlineSearch` and `account` have no effect in either position. With a non-empty
`api`, the search box and account panel appear regardless of their values. What
actually decides the capability is `music.api`.

## Pasting links and IDs into the search box

Besides keywords, the search box recognises NetEase URLs and bare numeric IDs:

| Input | Result |
| :--- | :--- |
| `https://music.163.com/#/playlist?id=13401847173` | Opens that playlist directly |
| `https://music.163.com/playlist?id=13401847173` | Same, without the `#` |
| `https://y.music.163.com/m/playlist?id=999` | Same, mobile URL |
| `https://music.163.com/#/song?id=123456` | Jumps to that track |
| `13401847173` (digits only) | Playlist ID in playlist mode, song ID in song mode |
| `Jay Chou sunny day` | Falls back to a keyword search |

The parsing lives in `parseNcmRef()` in `music.js`: it checks for a bare number,
then whether the host is under `music.163.com`, pulls the ID from `?id=` or from
the hash, and finally classifies by whether the path mentions
`playlist` / `song` / `album`. Anything else is treated as a keyword.

## The ID field in the account panel also accepts playlist links

The field under **Account → User ID** (`用户 ID / 个人主页链接 / 歌单链接`) works
two ways:

| Input | Result |
| :--- | :--- |
| User ID (digits, e.g. `123456789`) | Lists that user's public playlists |
| Profile link (`…/user/home?id=123`) | Same |
| Playlist link (`…/playlist?id=123`, with or without `#`) | **Opens that playlist directly** |
| Song link (`…/song?id=123`) | Jumps to that track |

The distinction: only inputs starting with `http(s)://` are treated as
playlist/song links. **A bare number in this field is still read as a user ID**,
preserving the field's original meaning so a user ID is never mistaken for a
song ID.

## Account login: three cookie formats

The Cookie tab accepts all of these and normalises them to `MUSIC_U=…`:

| Paste | Works |
| :--- | :--- |
| `MUSIC_U=abc123...` | ✅ with prefix |
| `abc123...` (value only) | ✅ bare value, prefix added |
| `os=pc; MUSIC_U=abc123; __csrf=xyz` (whole cookie) | ✅ extracts `MUSIC_U` |
| `cookie: MUSIC_U=abc123` | ✅ strips the `cookie:` prefix |

The normalisation lives in `normalizeCookie()`. The cookie is kept in the tab's
`sessionStorage` (or `localStorage` when "remember" is ticked); it is never
uploaded and never committed.

## Switch

The switch is `music` in `integrations.config.js`, `true` by default. While it is
off:

- `assets/js/plugins/music.js` is not loaded;
- APlayer's CSS and JS (`aplayer@1.10.1`) are not injected;
- There is no sound-wave button in the corner, `local.json` is never fetched and
  no music API request is made.

With it on, the player appears on every page except the cover page — that is, the
root route with no meaningful hash. The plugin also hides the top navigation on
the cover page, so the language and theme buttons disappear there too.

## Building the local playlist

1. Put audio files in `docs/assets/music/songs/`. Supported extensions: `mp3`,
   `m4a`, `aac`, `ogg`, `wav`, `flac`.
2. Name each file **`Title - Artist.mp3`**, for example `Sunny Day - Someone.mp3`.
   A bare title also works; the artist is left empty. The script splits on the
   first ` - `, `–` or `—`.
3. Double-click `music.bat` at the repository root (Node.js required), or run:

```bash
node scripts/build_music.js
```

The script scans `docs/assets/music/songs/`, writes
`docs/assets/music/local.json` with the shape
`{ title, note, count, tracks: [{ name, artist, src }] }`, and sorts naturally by
name. Reload the page afterwards.

If `songs/` does not exist the script creates it and says so. If `local.json`
holds no tracks, the player falls back to the `favorites` array in
`docs/assets/music/playlist.json`.

## With the API left empty

Only the local playlist plays. Tracks come from `local.json`, and the working
playlist is persisted in `localStorage['docsify-music-list-v4']` so a reload
restores it. **恢复默认歌单** rebuilds the list from `local.json`.

The account pane, search and "my playlists" entries still render, but there is no
endpoint behind them, so they fail quietly. If you would rather not see them at
all, turn `music` off.

To play online music, point `api` at a service that speaks the NetEase endpoints
the plugin uses: `/search`, `/song/url`, `/song/url/v1`, `/song/detail`,
`/user/account`, `/login/status`, `/user/detail`, `/user/playlist`,
`/playlist/detail` and `/likelist`. A self-hosted NeteaseCloudMusicApi instance is
the usual choice. Public demo endpoints are rate-limited and not a long-term
dependency.

## Account and playback

- The account panel accepts a **user ID** (read-only public playlists, no login
  needed) or a **`MUSIC_U` cookie** (you own the NetEase login). The cookie is
  kept in `sessionStorage['docsify-ncm-cookie']`, or in localStorage when you tick
  **记住**, and is only ever used as a query parameter to the configured API.
- VIP tracks decode only through your own paid login. The plugin does not bypass
  anything; when no playable source exists it reports
  `「…」暂无可用音源`.
- Player defaults: `preload: 'none'` (never autoplays), `volume: 0.6`,
  `loop: 'all'`, `order: 'list'`, list height capped at `260px`. The volume
  slider and the list height are adjustable and remembered.

## Copyright

Anything you commit needs distribution rights. Do not push commercial tracks you
have no licence for — either leave `music` off or ship only material you own.
Cookie-based playback only unlocks what your own account can already play.

## Behaviour notes

- Playlist edits (add, remove, clear, switch) are written back to
  `docsify-music-list-v4`; removing every track hides the player and shows
  **恢复默认歌单**.
- Other persisted keys: `docsify-music-view` (list or grid layout),
  `docsify-music-settings` (which panels are visible), `docsify-music-list-height`,
  `docsify-ncm-uid`.
- `window.__musicPlayer` exposes the APlayer instance for debugging.
- With the switch off, none of these keys are touched.

## Common problems

| Symptom | Cause |
| :--- | :--- |
| No button after enabling | APlayer comes from `docsify-config.js`'s `DEPENDENCIES` gated on `music`; check that the CDN is reachable |
| Search returns nothing | `music.api` is empty or unreachable |
| A track stays silent | The direct URL is `http` and blocked, or the source is behind VIP login |
| The list did not change after replacing files | `local.json` is requested with a `?v=` timestamp — force a reload |
