# giscus comments

A GitHub Discussions thread appended to the bottom of every article, with the
comments stored in your own repository. **On by default** — with the credentials
left empty it degrades gracefully (a placeholder is shown), so it is safe to
leave on.

## Configuration

| Setting | File | Default | Notes |
| :--- | :--- | :--- | :--- |
| `comments` | `docs/config/integrations.config.js` | `true` | Master switch; loads `comments.js` |
| `giscus.repo` | `docs/config/services.config.js` | `''` | Discussion repository as `owner/name` |
| `giscus.repoId` | `docs/config/services.config.js` | `''` | Repository ID from giscus, e.g. `R_kgDOxxxxxx` |
| `giscus.category` | `docs/config/services.config.js` | `'Announcements'` | Discussion category name |
| `giscus.categoryId` | `docs/config/services.config.js` | `''` | Category ID, e.g. `DIC_kwDOxxxxxx` |
| `giscus.mapping` | `docs/config/services.config.js` | `'specific'` | Mapping mode; must stay `specific` on hash routing |
| `giscus.strict` | `docs/config/services.config.js` | `'0'` | Strict title matching |
| `giscus.inputPosition` | `docs/config/services.config.js` | `'top'` | Comment box above (`top`) or below (`bottom`) the thread |
| `giscus.lang` | `docs/config/services.config.js` | `'zh-CN'` | giscus UI language; set `'en'` for the English site |
| `giscus.theme` | `docs/config/services.config.js` | `'preferred_color_scheme'` | Reserved; `comments.js` ignores it and follows the site theme |

`reactionsEnabled`, `emitMetadata` and `loading` are hard-coded in
`comments.js` to `1`, `0` and `lazy`.

## Switch

The switch is `comments` in `docs/config/integrations.config.js`, `true` by
default. While it is off, `docsify-config.js` never injects
`assets/js/plugins/comments.js`, the page never creates the
`https://giscus.app/client.js` tag, and no request reaches giscus. With the
switch on but `repoId` or `categoryId` still empty, the plugin renders a
placeholder and giscus is still not loaded.

The cover page and the English stats page (`/stats/`) get no comment box; every
other route gets a `#page-comments` container at the end of
`.markdown-section`.

## Setup

1. Open **Settings → General** in the repository and tick **Discussions** under
   Features.
2. Install <https://github.com/apps/giscus> on the repository, granting it read
   and write access to Discussions.
3. Open <https://giscus.app/>, enter the repository, pick a category, choose the
   **specific** mapping, and copy the `data-repo-id` and `data-category-id`
   values it prints.
4. Fill the repository name, both IDs and the category name into the `giscus`
   block of `docs/config/services.config.js`.
5. `comments` is `true` by default in `integrations.config.js`, so just confirm
   it is enabled and reload the page.

To check step 1 and 2 before wiring anything up:

```text
https://giscus.app/api/discussions/categories?repo=owner/name
```

A `repositoryId` plus a list of categories means the app is installed correctly.

## Two traps

**The mapping must be `specific`.** The site uses hash routing, so
`location.pathname` is always the site root; mapping on `pathname` would push
every article into one thread. The plugin passes the current hash route with the
query string stripped — for example `/guide/features/comment.md` — as
`data-term`, which keeps the English and Chinese pages separate.

**`data-*` attributes belong on the script tag.** giscus reads its
configuration from `document.currentScript.dataset`, so attributes on a wrapping
`div` are silently ignored. The plugin creates the tag with
`document.createElement('script')` and sets each `data-` attribute on it; keep
that shape if you edit the code.

## How it behaves

- **Theme.** The initial theme comes from `body.theme-dark` at mount time.
  `theme.js` later posts a `setConfig` message into the iframe whenever the
  light/dark state changes.
- **One mount per route.** `mountedFor` records the route that owns the current
  script; navigating away removes `#page-comments` and rebuilds it.
- **Discussions are created lazily.** A thread appears after the first comment.
  `Discussion not found` in the console only means nobody has posted yet.
- **The repository must be public**, otherwise visitors cannot see discussions.

## When comments do not appear

1. Look for `giscus is not installed` in the console — step 2 was not applied to
   that repository.
2. `Discussion not found` is not an error; post the first comment.
3. Check that `giscus.repo` and `giscus.repoId` belong to the same repository.
   Changing repositories means regenerating both IDs.
4. Check that `category` and `categoryId` are the same category. A deleted or
   renamed category silently stops matching.
5. Opening the pages over `file://` never works; serve them over HTTP
   (`preview.bat` or `python -m http.server`).

## Notes

- The placeholder inside `comments.js` is bilingual: it follows
  `Document.lang()` and links to `#/guide/features/comment` or
  `#/zh/guide/features/comment`, and it names the real configuration files. Older
  revisions pointed at a `GISCUS` block in `docs/index.html`; ignore any such copy
  you find elsewhere.
- To pin a fixed giscus theme, replace the `theme` expression in `comments.js`
  with `'light'`, `'dark'` or `'preferred_color_scheme'`. Following the site
  theme is the default for a reason.
- The route guard skips `/stats/` but not `/zh/stats/`, so the Chinese statistics
  page keeps its comment box while the English one does not. That is an
  asymmetry in the route check, not a design choice.
- Comments live under the repository's Discussions tab; deleting or locking them
  works exactly like any other discussion.
