<div align="center">
  <img src="./logo-full.svg" alt="Document" width="240">
</div>

<div align="center">
  <p><em>Write it down, and only then do you really understand it.</em></p>
</div>

<div class="badge-row">
  <a href="https://github.com/novasheep/Document" target="_blank" rel="noopener"><img src="https://img.shields.io/github/stars/novasheep/Document?style=flat-square&logo=github&color=42b883" alt="GitHub stars"></a>
  <a href="https://github.com/novasheep/Document/commits/main" target="_blank" rel="noopener"><img src="https://img.shields.io/github/last-commit/novasheep/Document?style=flat-square&color=6c8ebf" alt="Last commit"></a>
  <a href="https://github.com/novasheep/Document/actions/workflows/deploy.yml" target="_blank" rel="noopener"><img src="https://img.shields.io/github/actions/workflow/status/novasheep/Document/deploy.yml?style=flat-square&label=deploy&logo=githubactions&logoColor=white" alt="Deploy status"></a>
  <a href="https://docsify.js.org/" target="_blank" rel="noopener"><img src="https://img.shields.io/badge/built%20with-docsify-42b883?style=flat-square" alt="docsify"></a>
</div>

<div class="home-hero">
  <p>A blog template that renders Markdown in the browser and publishes on push. No bundler, no framework, no Node required — write a file, commit it, and the site is live about a minute later.</p>
</div>

## Start here

<div class="showcase-grid">
  <a class="showcase-card" href="#/guide/getting-started">
    <strong>Get started</strong>
    <span>From creating a repo to publishing your first post, in five steps.</span>
    <em>Follow along →</em>
  </a>
  <a class="showcase-card" href="#/guide/structure">
    <strong>Structure</strong>
    <span>Where each kind of content belongs. One question decides it.</span>
    <em>Take a look →</em>
  </a>
  <a class="showcase-card" href="#/guide/features/">
    <strong>Features</strong>
    <span>Comments, music, the editor, statistics — each one explained.</span>
    <em>Configure →</em>
  </a>
  <a class="showcase-card" href="#/blog/">
    <strong>Blog</strong>
    <span>All posts live here. The sample ones can be deleted.</span>
    <em>Browse →</em>
  </a>
</div>

## What is included

| Capability | Default | Notes |
| :--- | :--- | :--- |
| Markdown rendering | On | Parsed in the browser, zero build |
| Full-text search | On | Local index, no backend |
| Light / dark theme | On | Follows the system, manual toggle |
| Collapsible sidebar | On | Remembers which groups are open |
| Math | On | KaTeX, including chemistry |
| Diagrams | On | Mermaid |
| Code blocks | On | Language label, copy, collapse |
| Table enhancement | On | Numbers right-aligned, `^` merges rows |
| Statistics | On | Python script, scheduled by Actions |
| Tags and archive | On | Generated from post metadata |
| giscus comments | On | Preconfigured; replace the IDs with your own repo's |
| Music player | On | Plays local tracks; online search needs an API |
| In-page editor | On | Falls back to a fine-grained token without OAuth |

Everything is on by default. The three integrations degrade gracefully when
credentials are missing, so you can deploy immediately and configure them later.
Switches live in `docs/config/integrations.config.js`; each has a setup guide
under [Features](guide/features/).

## Three design rules

**One — content is separate from framework.** Your posts live in `docs/blog/`,
framework code in `docs/assets/`, configuration in `docs/config/`. Upgrading the
template never overwrites your writing.

**Two — configure, do not patch.** Site name, repository, accent colour and all
feature switches live in four files under `docs/config/`. You should not need to
touch `assets/js/core/`.

**Three — a disabled feature costs nothing.** Turn it off and its scripts and
third-party dependencies are never loaded, and no request is made.

## Layout

```text
Document
├─ docs/                     Published by GitHub Pages
│  ├─ index.html             Entry point, ~80 lines
│  ├─ config/                Configuration centre — you mostly edit here
│  │  ├─ site.config.js      Name, repo, theme, i18n
│  │  ├─ features.config.js  18 core switches
│  │  ├─ integrations.config.js  Comments / editor / music (on by default)
│  │  └─ services.config.js  Comment / OAuth / music credentials
│  ├─ assets/
│  │  ├─ css/                9 stylesheets by concern
│  │  └─ js/
│  │     ├─ core/            Bootstrap and config assembly
│  │     └─ plugins/         11 independent plugins
│  ├─ guide/                 Guides (this section)
│  ├─ blog/                  Posts
│  ├─ showcase/              Self-contained HTML pages
│  ├─ stats/                 Generated statistics
│  └─ zh/                    Chinese mirror, same structure
├─ code/                     Python tooling
├─ scripts/                  Sync and build scripts
├─ oauth/                    Optional OAuth token exchange
└─ .github/workflows/        Deploy / CI / stats
```

## Languages

This site ships in two languages:

- **English** — `/` (the default)
- **中文** — `/zh/`

The button in the top-right corner switches between them, keeping you on the same
page. On a first visit the site picks a language automatically using the
browser's language preferences and, failing that, the time zone. That check
happens entirely in your browser: no IP lookup, no external request.

You can turn the automatic behaviour off in `site.config.js`:

```javascript
i18n: {
    autoDetect: false,
    defaultLanguage: 'en',
}
```

## Run locally

```bash
git clone <your-repo-url>
cd Document
python -m http.server 3000 --directory docs
```

Open <http://localhost:3000>. On Windows, double-click `preview.bat`.

> Serve over HTTP. Opening `docs/index.html` from disk fails because `file://`
> blocks the requests the sidebar and search need.

## Publish

Pushing to `main` triggers GitHub Actions, which deploys `docs/` to Pages:

```bash
git add -A
git commit -m "feat(blog): add a post"
git push origin main
```

On Windows, `sync.bat` combines the commit, pull and push into one step.

<div align="center">
  <p>If this template helps you, a ⭐️ is always welcome.</p>
</div>
