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
  <img src="https://img.shields.io/github/last-commit/novasheep/Document?style=flat-square&color=b06cbf" alt="Last commit"/>
</div>

<div align="center">
  <a href="README_zh.md">🀄 中文</a> ·
  <a href="CONTRIBUTING.md">Contributing</a> ·
  <a href="CHANGELOG.md">Changelog</a> ·
  <a href="SECURITY.md">Security</a> ·
  <a href="https://novasheep.github.io/Document/#/guide/getting-started">Get started</a>
</div>

---

## What is this

**Document** is a static site template for writing a blog in Markdown. Push a file and GitHub Actions publishes it to Pages — the site is live in about a minute.

No bundler, no front-end framework, no Node required. Apart from the optional statistics script, which needs Python, everything runs in the browser.

What separates it from a bare docsify template is the **integration**: blog, portfolio, comments, music player, in-page editor, automatic statistics and one-click sync are all included — and every one of them can be switched off in a single configuration file.

## Why use it

| Trait | In practice |
| :--- | :--- |
| **Zero build** | No webpack, vite or npm. Edit Markdown, refresh the browser. |
| **Configuration first** | Site name, repo, accent colour and 21 feature switches live in four files under `docs/config/`. |
| **Load on demand** | A disabled feature loads no scripts and makes no requests. |
| **Content isolation** | Posts live in `docs/blog/`. Upgrading the template never touches them. |
| **Modular** | 12 plugins, each in its own file. Add or remove one without ripple effects. |

## Five-minute setup

### 1. Create your repository

Click **Use this template** above, or:

```bash
git clone https://github.com/novasheep/Document.git my-blog
cd my-blog
rm -rf .git && git init
```

> A repository created from the template starts with a fresh history, without this project's commits. That is the recommended route.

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

Open <http://localhost:3000>. On Windows you can double-click `preview.bat`.

> Serve over HTTP. Opening `docs/index.html` directly fails because `file://` blocks the requests the sidebar and search depend on.

### 4. Enable GitHub Pages

In **Settings → Pages**, set **Source** to **GitHub Actions** — not "Deploy from a branch".

### 5. Write and publish

```bash
mkdir -p docs/blog/2026
echo "# My first post" > docs/blog/2026/my-first-post.md
```

Add a sidebar entry in `docs/_sidebar.md`, then:

```bash
git add -A
git commit -m "feat(blog): add first post"
git push origin main
```

The workflow takes a minute or two. On Windows, `sync.bat` does the commit, pull and push in one step.

Full walkthrough: [Getting started](https://novasheep.github.io/Document/#/guide/getting-started).

## Project layout

```text
Document
├─ docs/                        Published by GitHub Pages
│  ├─ index.html                Entry point, 78 lines
│  ├─ config/                   ★ Configuration centre
│  │  ├─ site.config.js         Name, author, repository, theme, i18n
│  │  ├─ features.config.js     18 core switches
│  │  ├─ integrations.config.js Comments / editor / music (on by default)
│  │  └─ services.config.js     Comments / OAuth / music credentials
│  ├─ assets/
│  │  ├─ css/                   9 stylesheets by concern
│  │  └─ js/
│  │     ├─ core/               bootstrap, docsify-config, oauth-callback
│  │     └─ plugins/            12 independent plugins
│  ├─ guide/                    Guides (English)
│  ├─ blog/                     Posts (English)
│  ├─ showcase/                 Self-contained HTML pages
│  ├─ stats/                    Generated statistics
│  └─ zh/                       Chinese mirror, same structure
├─ code/                        Python tooling
├─ scripts/                     Sync and build scripts
├─ oauth/                       Optional OAuth token exchange worker
├─ data/                        Statistics output
└─ .github/workflows/           Deploy / CI / stats
```

## Features

### On by default

- **Full-text search** — local index, English and Chinese
- **Light / dark theme** — follows the system, manual toggle available
- **Collapsible sidebar** — remembers which groups are open
- **Math** — KaTeX, including chemistry via mhchem
- **Diagrams** — Mermaid flowcharts, sequence and class diagrams
- **Code blocks** — language label, copy button, collapse toggle
- **Table enhancement** — numeric columns right-aligned, `^` merges rows
- **Word count**, **image zoom**, **prev/next pagination**
- **Automatic statistics** — word counts, code lines, commit activity
- **Tags and archive** — generated from post metadata
- **giscus comments** — drop-in reader discussion, no backend
- **In-page editor** — edit a post in the browser and commit it
- **Music player** — search, play, favourite, local playlists

### Bilingual

- **English** — `/` (default)
- **中文** — `/zh/`

The button in the top-right switches between them and keeps you on the same page. On a first visit the site picks a language from the browser's preferences, then the time zone. That check runs entirely in the browser: no IP lookup, no external request.

### Switching features off

The three integrations (comments, editor, music) are controlled by one file,
`docs/config/integrations.config.js`:

```javascript
window.DOCUMENT_INTEGRATIONS = {
    comments: true,       // set to false and giscus never loads
    music: true,          // set false → APlayer never loads
    onlineEditor: true,   // set false → the editor never loads
};
```

Turning one off means its scripts, styles and third-party dependencies are never fetched.

## Configuration

| File | Contents |
| :--- | :--- |
| `docs/config/site.config.js` | Site name, description, author, repository, theme, deploy path, i18n |
| `docs/config/features.config.js` | 18 core feature switches |
| `docs/config/integrations.config.js` | Comments / editor / music switches |
| `docs/config/services.config.js` | giscus credentials, OAuth settings, music API |

**What to change after forking:**

| File | Key | Change to |
| :--- | :--- | :--- |
| `site.config.js` | `site.name` | Your site name |
| `site.config.js` | `site.description` | Your description |
| `site.config.js` | `repository.owner` | Your GitHub username |
| `site.config.js` | `repository.name` | Your repository name |
| `docs/_coverpage.md` | GitHub link | Your repository URL |
| `docs/zh/_coverpage.md` | GitHub link | Your repository URL |
| `docs/README.md`, `docs/zh/README.md` | Badge links | Your repository URL |
| `README.md`, `README_zh.md` | Badge links | Your repository URL |

That is the whole migration.

## Writing

Posts go under `docs/blog/` (English) or `docs/zh/blog/` (Chinese). The first line must be a level-1 heading; add date and tags underneath:

```markdown
# My first post

> 2026-12-14
>
> Tags: notes / tinkering

Body text…
```

Tags feed the tag page, the date is used for ordering. Remember to add a sidebar entry.

Reference: [Markdown syntax](https://novasheep.github.io/Document/#/guide/markdown).

## Tech stack

| Layer | Choice | Notes |
| :--- | :--- | :--- |
| Rendering | [docsify](https://docsify.js.org/) 4.x | Parses Markdown in the browser |
| Theme | Vue theme + custom CSS | Accent `#42b883`, configurable |
| Comments | [giscus](https://giscus.app/) | Backed by GitHub Discussions |
| Music | [APlayer](https://aplayer.js.org/) | Optional API for online search |
| Deploy | GitHub Pages + Actions | Pushing to `main` publishes |
| Stats | Python 3.9+ (stdlib only) | No third-party dependencies |

All external libraries come from CDNs; versions are declared in the `DEPENDENCIES` table inside `docs/assets/js/core/docsify-config.js`.

## Scripts

| Script | Platform | Purpose |
| :--- | :--- | :--- |
| `sync.bat` | Windows | Commit, pull, push in one step |
| `preview.bat` | Windows | Local preview |
| `stats.bat` | Windows | Regenerate statistics and tags |
| `scripts/sync.ps1` | PowerShell | The sync implementation, cross-platform via pwsh |
| `scripts/build_music.js` | Node (optional) | Scan the songs folder, build the playlist |

On other platforms the commands are equivalent:

```bash
python -m http.server 3000 --directory docs   # preview
python code/analyze_docs.py                    # statistics
python code/build_tags.py                      # tag page
python code/check_links.py --all               # dead links
```

## Verification commands

```bash
# Checks
python code/check_links.py --all        # internal links resolve
python code/check_encoding.py           # UTF-8 without BOM
python code/check_features.py           # switches match their consumers
python code/analyze_docs.py --check     # statistics script runs
python code/build_tags.py --check       # tag script runs
node code/check_config.js               # configuration is valid

# Generation
python code/analyze_docs.py             # stats pages + data/stats.json
python code/build_tags.py               # tag pages
node scripts/build_music.js             # local playlist (needs Node)
```

## Branches

| Branch | Purpose | Long-lived |
| :--- | :--- | :--- |
| `main` | Released template, deploys on push | Yes |
| `dev` | Integration branch | Yes |
| `archive/personal` | Original author's site snapshot | Yes |
| `feat/*` `fix/*` `docs/*` `refactor/*` | Short-lived work | No |

Commits follow [Conventional Commits](https://www.conventionalcommits.org/). Full conventions in [CONTRIBUTING.md](CONTRIBUTING.md).

## Contributing

Issues and pull requests are welcome:

- 🐛 **Bugs / dead links** — [open an issue](https://github.com/novasheep/Document/issues)
- 💡 **Feature ideas** — [open an issue](https://github.com/novasheep/Document/issues)
- 📝 **Docs** — fork, branch as `docs/*`, open a PR
- 🔧 **Code** — read [CONTRIBUTING.md](CONTRIBUTING.md) and run the checks first

For security issues, please follow [SECURITY.md](SECURITY.md) instead of opening a public issue.

## Roadmap

- ✅ **v1.0** — Template: config centre, modularisation, feature switches, bilingual, docs
- 🚧 **v1.1** — Blogging: richer front matter, auto sidebar, RSS / Sitemap
- 📋 **v2.0** — Modernisation: docsify v5, theme system, visual config generator

Details in [CHANGELOG.md](CHANGELOG.md).

## Star History

[![Star History Chart](https://api.star-history.com/svg?repos=novasheep/Document&type=Date)](https://star-history.com/#novasheep/Document&Date)

## License

Everything in this repository — framework, configuration, scripts, workflows and sample content — is released under the [MIT License](LICENSE). Use it commercially, modify it, redistribute it.

Third-party libraries loaded from CDNs keep their own licences (all MIT).

Personal material on the `archive/personal` branch predates the template and is outside this grant.

<div align="center">
  <p>If this template helps you, a ⭐️ is always welcome.</p>
</div>
