<div align="center">
  <img src="./logo.svg" alt="Logo" width="88">
  <h1>Document</h1>
  <p><em>Write. Record. Share.</em></p>
  <p>A zero-build blog template built on docsify — write Markdown, push, and it's live</p>
</div>

<div align="center">
  <a href="https://novasheep.github.io/Document/">
    <img src="https://img.shields.io/badge/📖_Live_demo-Visit-42b883?style=for-the-badge&logoColor=white" alt="Live demo"/>
  </a>
  <a href="https://github.com/novasheep/Document/generate">
    <img src="https://img.shields.io/badge/🚀_Use_this_template-Create_repo-6c8ebf?style=for-the-badge&logo=github&logoColor=white" alt="Use this template"/>
  </a>
</div>

<div align="center">
  <img src="https://img.shields.io/badge/docsify-4.x-42b883?style=flat-square" alt="docsify"/>
  <img src="https://img.shields.io/badge/build-none-6c8ebf?style=flat-square" alt="Zero build"/>
  <img src="https://img.shields.io/badge/Python-3.9+-3776ab?style=flat-square&logo=python&logoColor=white" alt="Python"/>
  <img src="https://img.shields.io/badge/license-MIT-e6a23c?style=flat-square" alt="License"/>
</div>

<div align="center">
  <a href="README.md">🀄 中文</a> ·
  <a href="CONTRIBUTING.md">Contributing</a> ·
  <a href="CHANGELOG.md">Changelog</a> ·
  <a href="SECURITY.md">Security</a>
</div>

---

## What it is

**Document** is a static blog template written in Markdown. Push a file to the
repository and GitHub Actions publishes it to Pages — the site is live in about
a minute.

No bundler, no front-end framework, no Node required. Apart from the optional
statistics script (which needs Python), everything runs in the browser.

What sets it apart from a bare docsify template is the **integration**: blog,
portfolio, comments, music player, in-page editor, automatic statistics and
one-click sync are all included — and every one of them can be switched off.

## Why use it

| Trait | In practice |
| :--- | :--- |
| **Zero build** | No webpack, vite or npm. Edit Markdown, refresh the browser. |
| **Configuration first** | Site name, repo, theme colour and 21 feature switches live in three files under `docs/config/`. |
| **Load on demand** | A disabled feature loads no scripts and makes no requests. |
| **Content isolation** | Posts live in `docs/blog/`. Upgrading the template never touches them. |
| **Modular** | 10 plugins, each in its own file. Add or remove one without ripple effects. |

## Quick start

### 1. Create a repository

Click **Use this template** above, or:

```bash
git clone https://github.com/novasheep/Document.git my-blog
cd my-blog
rm -rf .git && git init
```

> Repositories created from the template start with a fresh history. This is
> the recommended route.

### 2. Edit the configuration

One file is enough to get running — `docs/config/site.config.js`:

```javascript
site: {
    name: 'My Blog',
    description: 'Notes on code and life',
},
repository: {
    owner: 'your-github-username',
    name: 'your-repo-name',
    branch: 'main'
}
```

### 3. Preview locally

```bash
python -m http.server 3000 --directory docs
```

Open <http://localhost:3000>. On Windows you can just double-click `preview.bat`.

> Serve over HTTP. Opening `docs/index.html` directly fails because `file://`
> blocks the requests the sidebar and search need.

### 4. Enable Pages

In **Settings → Pages**, set **Source** to **GitHub Actions** (not
`Deploy from a branch`).

### 5. Write and publish

```bash
mkdir -p docs/blog/2026
echo "# My first post" > docs/blog/2026/my-first-post.md
```

Add a line to `docs/_sidebar.md`, then:

```bash
git add -A
git commit -m "feat(blog): add first post"
git push origin main
```

Wait for the workflow (about 1–2 minutes) and the site is updated. On Windows,
`sync.bat` does the commit, pull and push in one step.

## Project layout

```text
Document
├─ docs/                        Published by GitHub Pages
│  ├─ index.html                Entry point, 75 lines
│  ├─ config/                   ★ Configuration centre
│  │  ├─ site.config.js         Name, author, repo, theme
│  │  ├─ features.config.js     21 feature switches
│  │  └─ services.config.js     Comment / OAuth / music credentials
│  ├─ assets/
│  │  ├─ css/                   9 stylesheets by concern
│  │  └─ js/
│  │     ├─ core/               bootstrap.js, docsify-config.js
│  │     └─ plugins/            10 independent plugins
│  ├─ blog/                     Posts
│  ├─ showcase/                 Self-contained HTML pages
│  ├─ guide/                    Guides (currently Chinese)
│  ├─ stats/                    Generated statistics
│  └─ en/                       English mirror
├─ code/                        Python tooling
├─ scripts/                     Sync and build scripts
├─ oauth/                       Optional OAuth token exchange worker
├─ data/                        Statistics output
└─ .github/workflows/           Deploy / CI / stats
```

## Features

### On by default

- **Full-text search** — local index, Chinese and English
- **Light / dark theme** — follows the system, manual toggle available
- **Collapsible sidebar** — remembers which groups are open
- **Math** — KaTeX, including chemistry via mhchem
- **Diagrams** — Mermaid flowcharts, sequence diagrams, class diagrams
- **Code blocks** — language label, copy button, collapse
- **Table enhancement** — numeric columns right-aligned, `^` for row merging
- **Word count**, **image zoom**, **prev/next pagination**
- **Automatic statistics** — word counts, code lines, commit activity
- **Tags and archive** — generated from post metadata

### Off by default (needs your own setup)

| Feature | What it needs | Guide |
| :--- | :--- | :--- |
| giscus comments | Discussions enabled + the giscus app | [Comments](https://novasheep.github.io/Document/#/guide/features/comment) |
| In-page editor | GitHub OAuth or an access token | [Editor](https://novasheep.github.io/Document/#/guide/features/editor) |
| Music player | Audio sources, optionally a self-hosted API | [Music](https://novasheep.github.io/Document/#/guide/features/music) |

These three are off on purpose: each requires credentials or content of your
own, and each talks to a third-party service. While off, none of their code is
loaded and no request is made.

## Configuration

```javascript
// features.config.js — one switch decides whether anything loads
window.DOCUMENT_FEATURES = {
    search: true,
    math: true,
    comments: false,      // off → giscus is never loaded
    music: false,         // off → player is never loaded
    onlineEditor: false,  // off → editor is never loaded
};
```

| File | Contents |
| :--- | :--- |
| `site.config.js` | Site name, description, author, repository, theme, deploy path, footer |
| `features.config.js` | 21 feature switches |
| `services.config.js` | giscus credentials, OAuth settings, music API |

**What to change after forking:**

| File | Key | Change to |
| :--- | :--- | :--- |
| `site.config.js` | `site.name` | Your site name |
| `site.config.js` | `site.description` | Your description |
| `site.config.js` | `repository.owner` | Your GitHub username |
| `site.config.js` | `repository.name` | Your repository name |
| `docs/_coverpage.md` | GitHub link | Your repository URL |
| `docs/README.md`, `README.md` | Badge links | Your repository URL |

That's the whole migration.

## Writing

Posts live in `docs/blog/`. The first line must be a level-1 heading, followed
by date and tags:

```markdown
# My first post

> 2026-12-14
>
> Tags: notes / tinkering

Body text…
```

Tags feed the tag page; the date is used for ordering. Remember to add a line
to `docs/_sidebar.md`.

## Tech stack

| Layer | Choice | Notes |
| :--- | :--- | :--- |
| Rendering | [docsify](https://docsify.js.org/) 4.x | Parses Markdown in the browser |
| Theme | Vue theme + custom CSS | Primary colour `#42b883`, configurable |
| Comments | [giscus](https://giscus.app/) | Optional, backed by Discussions |
| Music | [APlayer](https://aplayer.js.org/) | Optional |
| Deploy | GitHub Pages + Actions | Pushes to `main` publish automatically |
| Stats | Python 3.9+ (stdlib only) | No third-party dependencies |

All external dependencies come from CDNs; versions are declared in the
`DEPENDENCIES` table in `assets/js/core/docsify-config.js`.

## Commands

```bash
# Validation
python code/check_links.py --all        # internal dead links
python code/check_encoding.py           # UTF-8 without BOM
python code/analyze_docs.py --check     # statistics script self-check
python code/build_tags.py --check       # tag script self-check

# Generation
python code/analyze_docs.py             # stats page + data/stats.json
python code/build_tags.py               # tags page
node scripts/build_music.js             # local playlist (needs Node)
```

## Branches

| Branch | Purpose | Long-lived |
| :--- | :--- | :--- |
| `main` | Released template, deploys on push | Yes |
| `dev` | Integration branch | Yes |
| `archive/personal` | Original author's personal site snapshot | Yes |
| `feat/*` `fix/*` `docs/*` `refactor/*` | Short-lived work | No |

Commits follow [Conventional Commits](https://www.conventionalcommits.org/).
See [CONTRIBUTING.md](CONTRIBUTING.md) for the full conventions.

## License

**Code** is licensed under [MIT](LICENSE) — free for commercial use.

**Sample posts and demo pages** (content under `docs/blog/` and
`docs/showcase/`) are licensed under
[CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).

Personal content in the `archive/personal` branch is not covered by either
license.

Third-party resources (docsify, APlayer, KaTeX, Mermaid, giscus) remain under
their own licenses.

## Contributing

Issues and pull requests are welcome:

- 🐛 **Bugs / dead links** — [open an issue](https://github.com/novasheep/Document/issues)
- 💡 **Feature ideas** — [open an issue](https://github.com/novasheep/Document/issues)
- 📝 **Docs** — fork, branch as `docs/*`, open a PR
- 🔧 **Code** — read [CONTRIBUTING.md](CONTRIBUTING.md) and run the checks first

Please report security issues privately as described in [SECURITY.md](SECURITY.md).

## Roadmap

- ✅ **v1.0** — Template: config centre, modularisation, feature switches, docs
- 🚧 **v1.1** — Blogging: richer front matter, auto sidebar, RSS / Sitemap
- 📋 **v2.0** — Modernisation: docsify v5, theme system, visual config generator

Details in [CHANGELOG.md](CHANGELOG.md).

<div align="center">
  <p>If this template helps you, a ⭐️ is always welcome.</p>
</div>
