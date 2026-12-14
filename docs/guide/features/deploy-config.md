# Deploy configuration

The site is published from the `docs/` directory by GitHub Pages. The two
deployment-related settings are `deploy.baseUrl` and `deploy.subPath`. **Both work
when left empty**, and there is no feature switch for deployment.

## Configuration

| Setting | File | Default | Notes |
| :--- | :--- | :--- | :--- |
| `deploy.baseUrl` | `docs/config/site.config.js` | `''` | Site root, trailing `/` required; empty means infer from the current URL |
| `deploy.subPath` | `docs/config/site.config.js` | `''` | Reserved — no code reads it |
| `path` (artifact) | `.github/workflows/deploy.yml` | `"./docs"` | Only `docs/` is uploaded as the Pages artifact |
| `repository.owner` / `name` | `docs/config/site.config.js` | `novasheep` / `Document` | Drives edit links, the comment repository and the `repo` badge |

## Switch

There is no deployment switch in `features.config.js`. `deploy.yml` runs on a
push to `main` that touches `docs/**` or the workflow file itself, or on a manual
run from the Actions tab.

`rss` and `sitemap` exist in `features.config.js` and are both `false`. No script
generates `feed.xml` or `sitemap.xml`, so turning them on changes nothing today.

## Three kinds of Pages URL

| Type | URL shape | `baseUrl` example |
| :--- | :--- | :--- |
| User / org site (repository named `user.github.io`) | `https://user.github.io/` | `https://user.github.io/` |
| Project site (any other repository) | `https://user.github.io/repo/` | `https://user.github.io/repo/` |
| Custom domain | `https://example.com/` | `https://example.com/` |

This repository is a project site: `main` is the branch, the repository is named
`Document`, and the default address is `https://novasheep.github.io/Document/`.

## How an empty `baseUrl` is resolved

`resolveBaseUrl()` in `bootstrap.js`:

1. If `deploy.baseUrl` is non-empty, return it, appending `/` when missing.
2. Otherwise take `window.location.pathname`, drop a trailing filename so only the
   directory remains, and prefix `window.location.origin`.

In practice:

- `https://user.github.io/repo/#/guide/` → pathname `/repo/` → base
  `https://user.github.io/repo/`
- `http://localhost:3000/#/` → pathname `/` → base `http://localhost:3000/`
- `https://example.com/docs/index.html#/` → pathname without `index.html` is
  `/docs/` → base `https://example.com/docs/`

Leaving it empty therefore covers project sites, user sites, custom domains and
local preview, and a domain change needs no edit. Fill it in only when the address
bar no longer reflects the real directory: a reverse proxy, a CDN rewrite, or a
route that differs from the directory on disk.

`bootstrap.js` exposes `Document.baseUrl` and `Document.assetUrl(path)`. Most
plugins still use paths relative to the site root — `fetch('./assets/music/local.json')`,
`assets/js/plugins/...` — so `assetUrl` is available but not consistently used.

## Why subpaths need care

docsify uses hash routing: the path part of the URL (`/Document/`) never changes,
and every asset resolves against the directory holding `index.html`. Things that
bite on subpath deployments:

- **Absolute paths need the subpath.** A Markdown link to `/guide/x.md` goes
  through docsify's router and usually works, but a hand-written `/assets/...` in
  HTML, a `<script>` or an `<img>` points at the domain root and 404s on a project
  site. The repository is already written this way: `docsify-config.js` injects
  `assets/js/plugins/...` relatively and `docs/index.html` uses `config/...` and
  `assets/...`.
- **A site that is not at the repository root.** If Pages published the repository
  root with the site under `/docs/`, you would need to know whether the root path
  carries a subdirectory. `deploy.subPath` exists for that case, but nothing reads
  it and inference ignores it, so publishing `docs/` as the Pages root is the
  friction-free layout.
- **OAuth callbacks.** The callback is `location.origin + location.pathname`,
  which on a project site is `https://user.github.io/repo/`. Register the OAuth app
  with exactly that value, trailing slash included.
- **Custom 404.** Hash routing means a refresh never requests a deep path, so a
  404.html is normally unnecessary.
- **`.nojekyll`.** `docs/.nojekyll` is an empty file that stops Pages from running
  Jekyll, which would otherwise drop `_sidebar.md`, `_coverpage.md` and anything
  else starting with an underscore. Do not delete it.

## The deployment pipeline

```text
Edit docs/ locally → commit and push to main
                   → deploy.yml triggers
                   → upload-pages-artifact uploads ./docs
                   → deploy-pages publishes
                   → https://<owner>.github.io/<repo>/
```

Before the first deploy, set **Settings → Pages → Source** to **GitHub Actions**.
`deploy.yml` needs `pages: write` and `id-token: write`; without them the job fails
with `Resource not accessible by integration`.

A `concurrency` group of `pages` with `cancel-in-progress: false` keeps two
deploys from overwriting each other.

## Common problems

| Symptom | Check |
| :--- | :--- |
| Styles missing, scripts 404 | Absolute `/assets/...` paths; a project site needs the repository name in front |
| Subpages 404 on refresh | `routerMode: 'history'` was set; the site uses hash routing |
| Old URL requested after a domain change | An empty `baseUrl` infers from the current address; a hard-coded old domain must be cleared |
| OAuth says `redirect_uri` mismatch | The callback in the OAuth app must match the site root exactly, including the trailing `/` and repository name |
| Deploy succeeds but content is old | Pages caches; wait a minute or force a reload with `Ctrl+F5` |
| Stats-only commits do not deploy | Commits made with `GITHUB_TOKEN` skip the push trigger; `stats.yml` calls `workflow_dispatch` to compensate |

## Order of operations for a custom domain

1. Enter the domain under **Settings → Pages → Custom domain** and save.
2. Wait for GitHub to issue the certificate.
3. Leave `deploy.baseUrl` empty or point it at the new domain with a trailing `/`.
4. Edit links and the comment repository do not depend on the deployment address:
   `repository.*` and `giscus.repo` are their own settings. The OAuth callback is
   derived from the live address, so re-check it in the OAuth app after a domain
   change.
