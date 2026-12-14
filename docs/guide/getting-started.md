# Getting started

Five steps from an empty repository to a published site. Everything here uses
plain commands that work on Windows, macOS and Linux.

## 1. Create your repository

The recommended route is the template, not a fork:

1. Open <https://github.com/novasheep/Document>
2. Click **Use this template → Create a new repository**
3. Pick a name, then clone it:

```bash
git clone https://github.com/<you>/<your-repo>.git my-blog
cd my-blog
```

A fork also works, but it carries the upstream history and makes future
template updates harder to separate from your own writing.

## 2. Edit the configuration

Ninety per cent of the time you only touch one file: `docs/config/site.config.js`.

```javascript
site: {
    name: 'My Blog',                    // shown top-left, in the cover, in <title>
    description: 'Notes on code and life',
},
repository: {
    owner: 'your-github-username',      // your username or org
    name: 'your-repo-name',
    branch: 'main',
},
```

### The full after-fork checklist

| File | Key | Change to |
| :--- | :--- | :--- |
| `docs/config/site.config.js` | `site.name` | Your site name |
| `docs/config/site.config.js` | `site.description` | Your description |
| `docs/config/site.config.js` | `repository.owner` | Your GitHub username |
| `docs/config/site.config.js` | `repository.name` | Your repository name |
| `docs/config/site.config.js` | `theme.primaryColor` | Your accent colour (optional) |
| `docs/_coverpage.md` | GitHub link | Your repository URL |
| `docs/zh/_coverpage.md` | GitHub link | Your repository URL |
| `docs/README.md` | Badge links | Your repository URL |
| `docs/zh/README.md` | Badge links | Your repository URL |
| `README.md` | Badge links | Your repository URL |

Nothing else has to change to get a working site.

## 3. Preview locally

```bash
python -m http.server 3000 --directory docs
```

Open <http://localhost:3000>. On Windows, double-click `preview.bat` instead.

> Serve over HTTP. Opening `docs/index.html` straight from disk fails: `file://`
> blocks the requests the sidebar and search index depend on.

## 4. Enable GitHub Pages

In your repository: **Settings → Pages → Source**, choose **GitHub Actions**.

Do not choose "Deploy from a branch" — the bundled workflow uploads an artifact
and expects `pages: write` permission.

## 5. Write and publish

```bash
mkdir -p docs/blog/2026
```

Create `docs/blog/2026/my-first-post.md`:

```markdown
# My first post

> 2026-12-14
>
> Tags: notes / tinkering

Body text goes here.
```

Add a sidebar entry in `docs/_sidebar.md`, then publish:

```bash
git add -A
git commit -m "feat(blog): add first post"
git push origin main
```

The workflow takes a minute or two. Refresh the page afterwards.

## How the language switch works

The site ships in English at `/` and Chinese at `/zh/`. The language button sits
in the top navigation bar.

By default the site tries to pick the right language for a first-time visitor:

1. If the URL has an explicit prefix (`/zh/`), that wins.
2. Otherwise, if the visitor previously chose a language, that choice is reused.
3. Otherwise, the browser's language preferences are checked.
4. Failing that, the time zone is used — Chinese-speaking time zones get Chinese.
5. Otherwise the default (`en`) is used.

All of this happens locally in the browser. No IP lookup, no external request,
nothing reported anywhere. You can turn it off in `site.config.js`:

```javascript
i18n: {
    autoDetect: false,   // always use defaultLanguage until the user switches
    defaultLanguage: 'en',
}
```

## Where to go next

- [Project structure](structure.md) — what goes where
- [Markdown syntax](markdown.md) — the writing reference
- [Feature configuration](features/) — one page per feature
