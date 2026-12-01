# Guides

These pages are about the site itself: how the folders are laid out, how to write Markdown, how deployment works, and how comments are wired up.

If you just want to read the notes, feel free to skip this section.

| Page | What it covers |
| :--- | :--- |
| [Structure](structure.md) | Folder layout and where files go |
| [Markdown Syntax](markdown.md) | A quick reference for common syntax |
| [Deploy & Actions](deploy.md) | From commit to live site |
| [Comments](/guide/comment.md) | How giscus is configured |

## In one sentence

The site is just the `docs` folder, all Markdown. docsify renders it in the browser — no build step. Pushing to `main` triggers GitHub Actions, which publishes it to Pages.
