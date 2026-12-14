# Sidebar and navigation

The left-hand tree comes from one `_sidebar.md` per language root, with nested
groups and remembered collapse state. **On by default**: `loadSidebar` and `alias`
drive the structure, and the `sidebarFold` switch drives the collapsing.

## Configuration

| Setting | File | Default | Notes |
| :--- | :--- | :--- | :--- |
| `sidebarFold` | `docs/config/features.config.js` | `true` | Loads `sidebar-fold.js` |
| `navigation.collapsibleGroups` | `docs/config/site.config.js` | `true` | Set `false` and `sidebar-fold.js` returns at once |
| `navigation.auto2top` | `docs/config/site.config.js` | `true` | Scroll to top on route change, mapped to `$docsify.auto2top` |
| `navigation.pagination` | `docs/config/site.config.js` | `true` | Prev/next links; needs `features.pagination` too |
| `navigation.expandActive` | `docs/config/site.config.js` | `true` | Reserved; `sidebar-fold.js` never reads it |
| `loadSidebar` | `docs/assets/js/core/docsify-config.js` | `true` | Turns the sidebar on |
| `subMaxLevel` | `docs/assets/js/core/docsify-config.js` | `0` | In-page headings under the current article |
| `alias` | `docs/assets/js/core/docsify-config.js` | see below | Keeps nested `_sidebar.md` requests inside the right language |

The alias map is what makes one sidebar per language work:

```javascript
alias: {
    '/zh/_sidebar.md': '/zh/_sidebar.md',
    '/zh/.*/_sidebar.md': '/zh/_sidebar.md',
    '/[^z].*/_sidebar.md': '/_sidebar.md'
}
```

It is a fallback for deep subdirectories, not a catch-all. Mapping every `/zh/`
path back to the root `/_sidebar.md` would break the Chinese sidebar, because its
relative links would then resolve as English paths.

## Switch

The switch is `sidebarFold` in `features.config.js`, `true` by default. Turn it
off and `docsify-config.js` skips `assets/js/plugins/sidebar-fold.js`. The
sidebar still renders, but groups are not converted into collapsible headers,
there are no chevrons, and nothing reads or writes
`localStorage['docsify-nav-fold-v2']`.

`navigation.collapsibleGroups: false` looks similar from the outside: the script
is loaded and returns immediately, so the same UI results while one extra request
is made.

## Writing `_sidebar.md`

There is one per language root: `docs/_sidebar.md` for English and
`docs/zh/_sidebar.md` for Chinese. The format is a nested Markdown list:

```markdown
- [Home](README.md)
- Getting started
    - [Five-minute setup](guide/getting-started.md)
    - [Project structure](guide/structure.md)
- Feature configuration
    - [Overview](guide/features/README.md)
    - Reading
        - [Full-text search](guide/features/search.md)
        - [Themes](guide/features/theme.md)
```

Rules that matter:

- An entry with a link, `- [Text](path)`, is clickable.
- A line without a link, `- Group name`, becomes a group when it has an
  indented list under it. Groups nest to any depth; the stylesheet sizes the
  first four levels.
- Every target must exist, or `code/check_links.py` fails in CI.
- Standalone HTML pages use the `':ignore'` marker, for example
  `[Lunar New Year countdown](showcase/new-year-countdown.html ':ignore')`, so
  docsify does not treat them as Markdown routes.
- Paths resolve against the sidebar's own directory: `docs/` for the English
  file, `docs/zh/` for the Chinese one.

New pages are never auto-listed — add a line to the sidebar of the right
language.

## How collapsing works

`sidebar-fold.js` runs on `doneEach` and `mounted`, then works on
`.sidebar-nav`:

1. **Prepare groups.** Every `li` with a direct child `ul` gets a `.fold-title`
   holding the label and a `.fold-arrow` chevron. If the group had a link, the
   link stays inside the title and only the arrow toggles; clicking the text
   navigates. Plain-text groups toggle from anywhere in the row.
2. **Initial state.** Top-level groups get `flat-group` — always open, no arrow,
   not collapsible. The group containing the current page is forced open. Deeper
   groups follow localStorage if a record exists, and start collapsed otherwise.
3. **Memory.** Toggling writes the title path from root to that group as the key
   in `docsify-nav-fold-v2`, with `0` for collapsed and `1` for open. Using the
   title path rather than an index keeps state sane when the sidebar is
   reordered.
4. **Re-rendering.** A `MutationObserver` watches the sidebar and rebuilds when
   the number of groups exceeds the number of generated titles, so docsify's
   redraws do not lose the folding.

## Tuning `subMaxLevel`

`docsify-config.js` sets `subMaxLevel: 0`, so the sidebar shows only what
`_sidebar.md` contains. Raise it (for example to `2`) and docsify appends the
current article's headings in an `.app-sub-sidebar` block. The fold plugin
explicitly excludes `.app-sub-sidebar`, so those entries stay unfolded.

Expect a longer sidebar; check how it looks together with the default
collapsed-until-active behaviour.

## Other navigation settings

- `pagination: true` adds Previous/Next at the end of the content. It needs both
  `features.pagination` and `navigation.pagination`; the labels come from
  `$docsify.pagination` and read `Previous` / `Next` on English pages.
- `navigation.auto2top: false` stops the automatic scroll to the top on route
  change.
- The search box at the top of the sidebar comes from the `search` switch, and
  the theme and language buttons come from their own plugins. Disable those
  features and the controls disappear with them.

## Common problems

| Symptom | Cause |
| :--- | :--- |
| No chevrons | `sidebarFold` is off, or `collapsibleGroups` is `false` |
| Want top-level groups to collapse | Not supported; root groups are pinned to `flat-group` and their arrows hidden |
| Clicking a group title navigates instead of collapsing | That group has a link; use the arrow |
| Collapse state is forgotten | localStorage is unavailable or was cleared |
| Chinese pages show the English sidebar | The request resolved to `/_sidebar.md`; check the `alias` rules |
