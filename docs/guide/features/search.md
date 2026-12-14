# Full-text search

A local full-text search box at the top of the sidebar, covering headings and
body text. **On by default.** It uses docsify's own search plugin; the index is
built in the browser and cached in localStorage, with no backend involved.

## Configuration

| Setting | File | Default | Notes |
| :--- | :--- | :--- | :--- |
| `search` | `docs/config/features.config.js` | `true` | Feature switch |
| `search.paths` | `docs/assets/js/core/docsify-config.js` | `searchPaths` array | Directories that get indexed |
| `search.depth` | `docs/assets/js/core/docsify-config.js` | `6` | Heading depth to index |
| `search.maxAge` | `docs/assets/js/core/docsify-config.js` | `86400000` | Index lifetime in milliseconds, one day |
| `search.placeholder` | `docs/assets/js/core/docsify-config.js` | `{'/zh/': '搜索', '/': 'Search'}` | Input placeholder, matched by path prefix |
| `search.noData` | `docs/assets/js/core/docsify-config.js` | `{'/zh/': '找不到结果', '/': 'No Results'}` | Empty-state text |

## Switch

The switch is `search` in `features.config.js`, `true` by default. Turn it off
and `docsify-config.js` stops loading
`docsify@4/lib/plugins/search.min.js`, stops adding `$docsify.search`, and the
sidebar loses its search box. No Markdown file is fetched to build an index, so
searching costs nothing in requests.

Changing `searchPaths` does not invalidate the cached index by itself. Clear the
site's localStorage, or wait for `maxAge` to pass.

## What gets indexed

The list lives in `docs/assets/js/core/docsify-config.js`:

```javascript
var searchPaths = [
    '/', '/blog/', '/blog/demo/', '/showcase/',
    '/guide/', '/guide/features/',
    '/zh/', '/zh/blog/', '/zh/blog/demo/', '/zh/showcase/',
    '/zh/guide/', '/zh/guide/features/'
];
```

These are docsify route prefixes. `/` maps to `docs/README.md` and `/zh/` to
`docs/zh/README.md`. To index a new section:

1. Add its directory to `searchPaths`, for example `'/notes/'`.
2. Add the localised variant as well if it only exists in one language, for
   example `'/zh/notes/'`.
3. Reload and clear the index once.

`search.paths` also accepts `'auto'`, which makes docsify collect paths from the
sidebar links. This project keeps an explicit list so the scope stays
predictable.

`/guide/features/` and `/zh/guide/features/` are already listed, so new feature
pages need no change here. A brand-new top-level section does.

## Placeholder text per language

`placeholder` and `noData` are objects keyed by path prefix; docsify picks the
entry that matches the current route.

- Routes under `/zh/` show `搜索` and `找不到结果`.
- Everything else shows `Search` and `No Results`.

English pages sit at the root, so the `/` key is the fallback and must stay.
The plugin picks the first key found as a substring of the current path, so
`'/zh/'` must come before `'/'` in the object literal — reverse them and every
Chinese page would show `Search`.

## How searching works

- The plugin injects the box ahead of the sidebar `aside`, so it appears at the
  top of the sidebar.
- Input is debounced; a query fires roughly 100 ms after typing stops. The clear
  button resets the results.
- Heading matches rank above body matches. Body hits are wrapped in
  `<em class="search-keyword">`.
- The index is built on `mounted`: each path in `searchPaths` is fetched and
  parsed. Only headings within `depth` become their own entries, so deeper
  headings are reachable through their parent page at best.
- The index and its expiry are cached in localStorage. Once the entry is older
  than `maxAge` it is rebuilt on the next load.
- The bundled docsify 4 search plugin has no `/` or `Ctrl+K` shortcut — that
  arrived in docsify 5. Add your own key listener if you want one.

## Common problems

| Symptom | Check |
| :--- | :--- |
| A new page is not found | Its directory is in `searchPaths`; clear the cache and retry |
| English pages show `搜索` | The placeholder prefixes; root pages must match `/` |
| No search box at all | The `search` switch, and whether the CDN is blocked |
| Results show old content | Remove the `docsify.search.*` keys from localStorage and reload |
