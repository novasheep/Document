# Theme and dark mode

Controls the accent colour, the sidebar width variable, the initial light/dark
mode and the toggle button in the top-right corner. **On by default** and needs
no external service.

## Configuration

| Setting | File | Default | Notes |
| :--- | :--- | :--- | :--- |
| `theme.mode` | `docs/config/site.config.js` | `'auto'` | Initial mode: `auto` follows the system, or `light` / `dark` |
| `theme.primaryColor` | `docs/config/site.config.js` | `'#42b883'` | Accent colour, exposed as `--theme-color` |
| `theme.darkModeToggle` | `docs/config/site.config.js` | `true` | Show the toggle; `false` makes `theme.js` return immediately |
| `theme.sidebarWidth` | `docs/config/site.config.js` | `'300px'` | Written to `--sidebar-width`, but see below |
| `darkMode` | `docs/config/features.config.js` | `true` | Loads `theme.js` |
| `site.language` | `docs/config/site.config.js` | `'en'` | Used as `<html lang>` for English pages |

**About `theme.sidebarWidth`:** `bootstrap.js` does inject it as `--sidebar-width`
on the root element, but the stylesheets never read that variable. `00-base.css`
positions the content with a literal `left: 300px`. Changing `sidebarWidth`
therefore has no visible effect today; change the CSS rule as well, or override
`--sidebar-width` usage in the layout.

## Switch

The switch is `darkMode` in `features.config.js`, `true` by default. Turn it off
and `assets/js/plugins/theme.js` is not injected, so there is no sun/moon button.

The initial theme still applies: `bootstrap.js` runs `applyTheme()` before
docsify starts, setting `html.dark-scheme` from `theme.mode` and updating it
when the system preference changes. What stops happening is `body.theme-dark` —
and many component rules in the stylesheets are written as
`body.theme-dark ...`. With `darkMode: false` dark mode is therefore partial:
the colour variables go dark, but some headings, tables and controls keep their
light styling. Keep the switch on if you want a complete dark theme.

Setting `theme.darkModeToggle: false` gives the same result with extra steps:
`theme.js` loads and immediately returns, so no button is added and
`body.theme-dark` is never applied either.

## How dark mode is wired

Two classes cooperate:

- **`html.dark-scheme`** is applied as early as possible by `bootstrap.js`, from
  `localStorage['docsify-theme']` or `theme.mode`. An inline script at the top of
  `docs/index.html` restores it before the CSS loads, which is what prevents a
  white flash on reload.
- **`body.theme-dark`** is added by `theme.js` whenever it applies or toggles a
  theme. Most component-level dark rules key off it.

`00-base.css` defines the dark variable set with
`body.theme-dark, html.dark-scheme body`, so the variables switch as soon as the
root carries `dark-scheme`. `theme.js` mirrors that onto `body` so third-party
widgets and iframes (giscus) can read it too.

Precedence when choosing a theme: `localStorage['docsify-theme']` (`dark` or
`light`) beats `theme.mode`, which beats the system's `prefers-color-scheme`.
Clicking the button writes `docsify-theme` and overrides the system from then on.

## Changing the colours

The smallest change is `theme.primaryColor`. `bootstrap.js` calls
`root.style.setProperty('--theme-color', theme.primaryColor)` at boot, which
overrides the `:root` default. Everything using `var(--theme-color)` follows:
active sidebar entries, links, buttons, code accents and the tag cloud.

For anything beyond that, edit `docs/assets/css/00-base.css`:

- `:root { ... }` holds the light palette.
- `body.theme-dark, html.dark-scheme body { ... }` holds the dark palette. The
  dark accent defaults to `#4ec99a`, a touch brighter than the light `#42b883`.

Useful variables: `--theme-color`, `--theme-soft`, `--bg`, `--text-main`,
`--text-body`, `--border-soft`, `--code-bg`, `--table-border`. Reworking these
beats overriding components one by one.

## Details worth knowing

- The cover page rebuilds `.app-nav`; `theme.js` re-adds the button on every
  `doneEach`.
- On toggle, `theme.js` posts a `setConfig` message to `iframe.giscus-frame` so
  the comment widget follows. With comments disabled nothing is listening.
- `theme.mode` is only the starting point. Once the user clicks the button,
  localStorage wins.
- `darkMode` and `darkModeToggle` both decide whether `body.theme-dark` exists,
  which is why the following table has only two distinct outcomes.

| Setting | Result |
| :--- | :--- |
| `darkMode: false` | `theme.js` not loaded, no button; the initial theme still follows `mode`, but only `html.dark-scheme` is set |
| `darkMode: true` + `darkModeToggle: false` | `theme.js` loads and returns, no button; identical partial dark mode |
| `darkMode: true` + `darkModeToggle: true` | Button present, manual toggle, remembered across reloads |
