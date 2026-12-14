# Changelog

All notable changes to this project are documented here.

The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

### Planned

- Richer front matter (`title`, `date`, `category`, `cover`, `draft`, `pinned`)
- Automatic sidebar generation from post metadata
- RSS (`feed.xml`) and `sitemap.xml` generation
- Draft exclusion at build time, not merely hidden from navigation

## [1.0.0] — 2026-12-14

The first release intended for use as a template rather than as one person's
blog.

### Added

- **Configuration centre.** All settings live in four files under
  `docs/config/`: `site.config.js` (name, author, repository, theme, deployment,
  i18n), `features.config.js` (18 core switches), `integrations.config.js`
  (comments, editor, music — on by default), `services.config.js` (giscus, OAuth
  and music credentials). No need to read framework code to rebrand the site.
- **Bilingual site.** English at `/`, Chinese mirrored at `/zh/`, with a
  switcher in the top navigation. Language is resolved from the URL prefix, then
  the visitor's prior choice, then browser language preferences, then time zone.
  All detection is local — no IP lookup, no external request.
- **Feature switches that actually unload.** A disabled feature loads no
  scripts, no styles and makes no requests. This is verified in the test suite.
- **Modular plugins.** 12 independent plugin files, each declaring the switch it
  belongs to, registered through a single `Document.register` entry point that
  de-duplicates automatically.
- **Modular stylesheets.** 9 CSS files split by concern, loaded in a defined
  order.
- **New plugins**, extracted from the original monolith: `theme` (dark-mode
  toggle), `language` (switcher and detection), `feature-guards` (makes
  `statistics`, `portfolio`, `tags`, `archive` and `footer` switches effective).
- **`oauth-callback.js`**, handling the `?code=` redirect early enough that the
  query string is cleared before docsify renders.
- **CI hardening**: JavaScript syntax checks, configuration validity checks,
  feature-switch consistency checks (a declared switch with no consumer now
  fails the build), bilingual tag-page freshness, required-file checks.
- Documentation: getting-started, structure, Markdown reference, feature
  configuration (12 pages per language), `AGENTS.md`, `SECURITY.md`, this
  changelog.

### Changed

- `docs/index.html` reduced from 7,483 lines to about 80, now only loading
  configuration, core scripts and stylesheets.
- English is the default and primary language; the previous `docs/en/` mirror was
  removed in favour of `docs/zh/`.
- Repository name, owner, branch, site name and accent colour are no longer
  hardcoded; they are read from configuration.
- The music player reads its API endpoint and playlist path from configuration.
- APlayer is loaded on demand, only when the music switch is on.
- Search and pagination wording follows the language of the current path.
- `build_tags.py` and `analyze_docs.py` write output for both languages.

### Fixed

- **Plugins never ran.** Plugin factories were collected before the plugin
  scripts had executed, so `$docsify.plugins` was empty and every custom plugin
  silently did nothing. Registration now pushes into `$docsify.plugins` directly.
- **OAuth token exchange failed.** The Worker parsed JSON while the client sent
  form-encoded data, producing `invalid_json`. The Worker now accepts both.
- **The OAuth dialog was unreachable.** `openDialog()` had no caller; the edit
  button went straight to the token dialog. OAuth is now preferred when
  configured.
- **`sidebarFold` switch did nothing** — the plugin was registered as always-on.
- **Token lifetime was misdescribed.** Closing the tab clears local storage; it
  does not revoke the token server-side. Documentation and UI text corrected.
- **The public CORS proxy was used silently.** `allowPublicProxy` now defaults to
  false, so a third-party proxy is never used unless explicitly enabled.
- `check_links.py` resolved sidebar links against the site root, producing false
  positives for the Chinese mirror.

### Removed

- 8 copyrighted audio files (~35 MB) from the repository. The music player
  remains; you supply your own audio.
- Personal blog posts and two personal portfolio pages, preserved in the
  `archive/personal` branch.
- `docs/en/` — its guides were Chinese copies of the Chinese guides, and its
  structure page described a layout that no longer existed.
- Stale branches: nine merged `feat/music-*`, `fix/music-*`, `docs/music-*`
  branches whose changes were already in `main`.

### Security

- Public proxy is opt-in, not a silent default.
- OAuth `client_secret` is never present in front-end code; PKCE is used.
- The whole repository is licensed under MIT. Previously the README claimed
  CC BY-NC-SA while `LICENSE` said MIT; the conflict is resolved in favour of
  a single MIT licence.

## [0.x] — before 2026-12-14

This repository was previously one person's documentation site. Its history is
preserved on the `archive/personal` branch and tagged
`backup/pre-template-v1`. Earlier changes were not recorded as releases.

[Unreleased]: https://github.com/novasheep/Document/compare/v1.0.0...HEAD
[1.0.0]: https://github.com/novasheep/Document/releases/tag/v1.0.0
