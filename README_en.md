# Document

<div align="center">
  <img src="./logo.svg" alt="Logo" width="80">
  <h2>A personal documentation site for notes and projects</h2>
  <p><em>Write in Markdown · Push to publish · Branch-based workflow</em></p>
</div>

<div align="center">
  <a href="https://novasheep.github.io/Document/">
    <img src="https://img.shields.io/badge/📖_Live_Site-Open-42b883?style=for-the-badge&logoColor=white" alt="Live site"/>
  </a>
  <a href="https://github.com/novasheep/Document/actions/workflows/deploy.yml">
    <img src="https://img.shields.io/github/actions/workflow/status/novasheep/Document/deploy.yml?style=for-the-badge&label=Deploy&logo=githubactions&logoColor=white" alt="Deploy status"/>
  </a>
</div>

<div align="center">
  <img src="https://img.shields.io/github/stars/novasheep/Document?style=flat-square&logo=github&color=42b883" alt="GitHub stars"/>
  <img src="https://img.shields.io/github/forks/novasheep/Document?style=flat-square&color=6c8ebf" alt="GitHub forks"/>
  <img src="https://img.shields.io/github/last-commit/novasheep/Document?style=flat-square&color=e6a23c" alt="Last commit"/>
  <img src="https://img.shields.io/github/license/novasheep/Document?style=flat-square&color=b06cbf" alt="License"/>
  <img src="https://img.shields.io/badge/Python-3.9+-3776ab?style=flat-square&logo=python&logoColor=white" alt="Python"/>
  <img src="https://img.shields.io/badge/docsify-4.x-42b883?style=flat-square" alt="docsify"/>
</div>

<div align="center">
  <a href="README.md">🌏 中文</a> ·
  <a href="CONTRIBUTING.md">Contributing</a> ·
  <a href="https://novasheep.github.io/Document/#/en/guide/structure">Site Structure</a>
</div>

---

## Overview

**Document** is a personal documentation site built on [docsify](https://docsify.js.org/). Content is written in Markdown and published to GitHub Pages by GitHub Actions on every push to `main`. No build step, no framework — write, push, done.

The site has four sections:

| Section | Path | Content |
| :--- | :--- | :--- |
| 📝 Blog | `docs/blog/` | Technical notes archived by year |
| 🎨 Showcase | `docs/showcase/` | Standalone HTML pages (countdowns, visual demos) |
| 📖 Guides | `docs/guide/` | Structure, Markdown syntax, deployment, comments |
| 📊 Statistics | `docs/stats/` | Generated word counts, code lines, commit activity |

**Highlights:**

- **No build step** — Markdown is rendered in the browser
- **Full-text search** — built-in docsify search plugin
- **Comments** — giscus backed by GitHub Discussions, no backend
- **One-click sync** — double-click `sync.bat` to commit, pull and push
- **Automated statistics** — a Python script refreshes the stats page daily
- **Branch workflow** — lightweight `main` / `dev` / `feat/*` model

## Quick start

### 1. Clone

```bash
git clone git@github.com:novasheep/Document.git
cd Document
```

### 2. Preview locally

Double-click `preview.bat`, or run:

```bash
python -m http.server 3000 --directory docs
```

Then open <http://localhost:3000>.

> The site must be served over HTTP. Opening `docs/index.html` directly via `file://` breaks the sidebar and search due to CORS restrictions.

### 3. Write

```bash
mkdir docs/blog/2026/my-post
echo "# My Post" > docs/blog/2026/my-post/README.md
```

Add one line under the Blog section of `docs/_sidebar.md`:

```markdown
- [My Post](blog/2026/my-post/README.md)
```

### 4. Publish

Double-click `sync.bat` in the repository root:

```text
check env → refresh stats → commit → pull --rebase → push
                                                        ↓
                             GitHub Actions deploys (about 1-2 minutes)
                                                        ↓
                             https://novasheep.github.io/Document/
```

Pass a custom commit message if you like:

```bat
sync.bat "feat(blog): add an Actions deployment note"
```

### 5. Helper scripts

| Script | Purpose |
| :--- | :--- |
| `sync.bat` | Commit, pull and push — triggers deployment |
| `preview.bat` | Serve the site locally at <http://localhost:3000> |
| `stats.bat` | Regenerate the statistics page |

## Directory layout

```bash
Document
├─ docs/                       # GitHub Pages source
│  ├─ README.md                # Home page
│  ├─ _coverpage.md            # Cover page
│  ├─ _sidebar.md              # Sidebar navigation
│  ├─ index.html               # docsify configuration
│  ├─ blog/                    # Blog posts, archived by year
│  ├─ showcase/                # Standalone HTML pages
│  ├─ guide/                   # Guides for this site
│  ├─ stats/                   # Generated statistics page
│  ├─ en/                      # English mirror
│  └─ .nojekyll                # Disable Jekyll processing
├─ code/                       # Python tooling
│  ├─ analyze_docs.py          # Document and code statistics
│  ├─ check_links.py           # Internal link checker
│  └─ check_encoding.py        # Encoding checker
├─ data/                       # Statistics output (stats.json)
├─ scripts/                    # Sync scripts (PowerShell)
├─ .github/workflows/          # Deploy / CI / stats workflows
├─ sync.bat                    # One-click sync entry
├─ preview.bat                 # Local preview entry
├─ stats.bat                   # Statistics refresh entry
├─ CONTRIBUTING.md             # Branching and commit conventions
├─ README_en.md
└─ README.md
```

## Tech stack

| Layer | Choice | Notes |
| :--- | :--- | :--- |
| Rendering | [docsify](https://docsify.js.org/) 4.x | Markdown parsed in the browser |
| Theme | Vue theme + custom CSS | Accent colour `#42b883` |
| Search | docsify search plugin | Local index, CJK friendly |
| Math | KaTeX | `$...$` and `$$...$$` |
| Diagrams | Mermaid | Fenced ```mermaid blocks |
| Comments | [giscus](https://giscus.app/) | Backed by GitHub Discussions |
| Deployment | GitHub Pages + Actions | Push to `main` publishes |
| Statistics | Python 3.9+ (stdlib only) | No third-party dependencies |

## Workflows

| File | Trigger | Purpose |
| :--- | :--- | :--- |
| `.github/workflows/deploy.yml` | push to `main` (`docs/**`) / manual | Deploy `docs/` to Pages |
| `.github/workflows/ci.yml` | push / PR to `main`, `dev` | Syntax, link and encoding checks |
| `.github/workflows/stats.yml` | daily 02:00 (UTC+8) / manual | Regenerate and commit statistics |

Set **Settings → Pages → Source** to **GitHub Actions** before the first deployment.

## Branching

| Branch | Purpose |
| :--- | :--- |
| `main` | Production, PR-only, every push deploys |
| `dev` | Integration branch |
| `feat/*` | New features and pages |
| `fix/*` | Bug fixes |
| `docs/*` | Documentation only |
| `chore/*` | Scripts, workflows, dependencies |

Commit messages follow [Conventional Commits](https://www.conventionalcommits.org/), e.g. `feat(blog): add an Actions deployment note`.

See [CONTRIBUTING.md](CONTRIBUTING.md) for the full workflow.

## Comments

The giscus widget ships disabled — the page footer shows a setup hint instead. To enable it:

1. Enable **Discussions** under **Settings → General**;
2. Install the [giscus App](https://github.com/apps/giscus);
3. Generate `repo-id` and `category-id` at [giscus.app](https://giscus.app), paste them into the `GISCUS` block in `docs/index.html` and set `enabled: true`.

## Contributing

Issues and pull requests are welcome:

- 🚨 **Bugs / broken links** — [open an issue](https://github.com/novasheep/Document/issues)
- 💭 **Content suggestions** — leave a comment on the relevant page
- 📚 **Documentation** — fork, branch from `docs/*`, open a PR

## Star History

[![Star History Chart](https://api.star-history.com/svg?repos=novasheep/Document&type=Date)](https://star-history.com/#novasheep/Document&Date)

## License

<a rel="license" href="http://creativecommons.org/licenses/by-nc-sa/4.0/"><img alt="Creative Commons License" style="border-width:0" src="https://img.shields.io/badge/license-CC%20BY--NC--SA%204.0-lightgrey" /></a>

This work is licensed under a [Creative Commons Attribution-NonCommercial-ShareAlike 4.0 International License](http://creativecommons.org/licenses/by-nc-sa/4.0/).

<div align="center">
  <p>If this project helps you, a ⭐️ is always welcome.</p>
</div>
