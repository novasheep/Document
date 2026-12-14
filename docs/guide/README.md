# Guides

These pages explain how this site works: where files go, how to write, and how
to publish. If you only want to read posts, you can skip this section.

## Start here

| Page | Covers |
| :--- | :--- |
| [Getting started](getting-started.md) | Create a repo, configure it, publish |
| [Project structure](structure.md) | What lives where, and why |
| [Markdown syntax](markdown.md) | Everything the site renders |

## Feature configuration

One page per feature, each describing its switch, its configuration keys and
what happens when it is off.

| Section | Pages |
| :--- | :--- |
| Reading | [Search](features/search.md) · [Theme](features/theme.md) · [Sidebar](features/sidebar.md) · [Markdown extensions](features/markdown-ext.md) · [i18n](features/i18n.md) |
| Optional | [Comments](features/comment.md) · [Editor](features/editor.md) · [OAuth](features/oauth.md) · [Music](features/music.md) · [Statistics](features/stats.md) · [Tags](features/tags.md) |
| Deployment | [Deploy configuration](features/deploy-config.md) |

Start with the [feature overview](features/README.md) if you are not sure which
page you need.

## The short version

The site is the `docs` folder, all Markdown. docsify parses it in the browser —
no build step. Pushing to `main` triggers GitHub Actions, which publishes it to
Pages.

English lives at `/`, Chinese at `/zh/`. Everything that can be configured lives
in `docs/config/`: three files, no need to read framework code.

## Recommended reading order

1. **New to the template** — [Getting started](getting-started.md), then
   [Project structure](structure.md).
2. **Writing your first post** — [Markdown syntax](markdown.md), then the
   [blog index](/blog/README.md) for the file conventions.
3. **Turning on comments, music or the editor** — the matching page under
   [features](features/), plus [Deploy configuration](features/deploy-config.md)
   if your site is not at a github.io root path.
4. **Changing the look** — [Theme](features/theme.md), then
   `docs/assets/css/`.
