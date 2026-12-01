# Document

<div align="center">
  <img src="../logo.svg" alt="Logo" width="72">
  <h2>Notes, projects and guides</h2>
  <p><em>Minimal, searchable, write-and-publish</em></p>
</div>

<div align="center">
  <img src="https://img.shields.io/github/stars/novasheep/Document?style=flat-square&logo=github&color=42b883" alt="GitHub stars"/>
  <img src="https://img.shields.io/github/last-commit/novasheep/Document?style=flat-square&color=6c8ebf" alt="Last commit"/>
  <img src="https://img.shields.io/badge/Deploy-GitHub%20Pages-42b883?style=flat-square&logo=githubactions&logoColor=white" alt="Deploy"/>
  <img src="https://img.shields.io/badge/Stack-docsify-42b883?style=flat-square" alt="docsify"/>
</div>

<div class="home-hero">
  <p>This is the English entry of novasheep's documentation site: technical notes, a small showcase, and the guides for this site itself.</p>
</div>

## Sections

<div class="showcase-grid">
  <a class="showcase-card" href="#/en/guide/structure.md">
    <strong>📖 Guides</strong>
    <span>Structure, Markdown syntax, deployment and comments.</span>
    <em>Open the guides →</em>
  </a>
  <a class="showcase-card" href="#/showcase/">
    <strong>🎨 Showcase</strong>
    <span>Self-contained HTML pages and visual demos.</span>
    <em>Browse the showcase →</em>
  </a>
  <a class="showcase-card" href="#/stats/">
    <strong>📊 Statistics</strong>
    <span>Word counts, code lines and commit activity.</span>
    <em>View statistics →</em>
  </a>
  <a class="showcase-card" href="#/">
    <strong>🀄 中文站点</strong>
    <span>博客与作品集目前只有中文版本。</span>
    <em>切换到中文 →</em>
  </a>
</div>

## How to publish

1. Write a Markdown file under `docs/` (blog posts go to `docs/blog/<year>/`);
2. Add one line to `docs/_sidebar.md`;
3. Double-click `sync.bat` in the repository root — GitHub Actions deploys to <https://novasheep.github.io/Document/> automatically.

> See [Document Structure](/guide/structure.md) for the writing conventions, and [CONTRIBUTING.md](https://github.com/novasheep/Document/blob/main/CONTRIBUTING.md) for the branching rules.

## Directory layout

```bash
Document
├─ docs/               # GitHub Pages source
│  ├─ README.md        # Home page
│  ├─ _coverpage.md    # Cover page
│  ├─ _sidebar.md      # Sidebar navigation
│  ├─ blog/            # Blog posts, archived by year
│  ├─ showcase/        # Standalone HTML pages
│  ├─ guide/           # Guides for this site
│  ├─ stats/           # Generated statistics page
│  └─ index.html       # docsify configuration
├─ code/               # Python tooling
├─ data/               # Generated statistics data
├─ scripts/            # One-click sync scripts
└─ .github/workflows/  # Deploy / CI / stats workflows
```

<div align="center">
  <p>If this site helps you, a ⭐️ is always welcome.</p>
</div>
