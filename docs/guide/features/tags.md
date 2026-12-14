# Tags and archive

A script scans blog posts for tags and dates and generates a tags page; CI checks
that the page has not gone stale. **On by default** (`tags` / `archive`) and needs
no external service.

## Configuration

| Setting | File | Default | Notes |
| :--- | :--- | :--- | :--- |
| `tags` | `docs/config/features.config.js` | `true` | Off hides `/blog/tags.md` and `/zh/blog/tags.md` in the sidebar |
| `archive` | `docs/config/features.config.js` | `true` | Off hides archive entries such as `/blog/2026/` |
| `LOCALES` | `code/build_tags.py` | `en` and `zh` | Scans `docs/blog` and `docs/zh/blog`, writing one page each |
| `BLOG_DIR` / `OUT_MD` | `code/build_tags.py` | `docs/blog`, `docs/blog/tags.md` | English directory and output; Chinese lives under `docs/zh/blog/` |
| `SKIP_NAMES` | `code/build_tags.py` | `tags.md`, `README.md` | Index files that are never classified |
| `FRONT_MATTER_RE` | `code/build_tags.py` | `---` block at the very top | Only a front matter block at the start of the file is read |
| `TAG_LINE_RE` | `code/build_tags.py` | `> 标签：` / `> Tags:` | Blockquote tag line |
| `DATE_LINE_RE` | `code/build_tags.py` | `> YYYY-MM-DD` | A date line on its own |
| `SPLIT_RE` | `code/build_tags.py` | `,` `，` `、` `/` `|` `;` `；` | Tag separators |

## Switch

The switch is `tags` (plus `archive`), both `true` by default. Turning either off
makes `feature-guards.js` remove the matching sidebar links:

- `tags` → links containing `/blog/tags.md` or `/zh/blog/tags.md`
- `archive` → links containing `/blog/2026/`, `/blog/archive` or `/zh/blog/2026/`

The script and CI keep running, so the files are still generated — the entry just
stops appearing in the navigation.

To stop generation, remove the `build_tags.py` step from
`.github/workflows/stats.yml` or simply do not run it locally. `tags.md` is not
deleted automatically.

## Declaring tags

Two styles; front matter wins when both are present.

**1. Markdown front matter**

```markdown
---
tags: site-refactor, docsify
---

# Post title
```

Any separator in `SPLIT_RE` works, so `tags: site-refactor / docsify` is fine
too. The key is matched case-insensitively, so `Tags:` is accepted.

**2. A blockquote line in the body**

```markdown
# Post title

> 2026-12-14
>
> Tags: site-refactor / docsify
```

The script accepts `> 标签：` or `> Tags:` with optional leading whitespace, so
English posts write `> Tags: A / B`. The date uses its own `> YYYY-MM-DD` line and
drives sorting and the "latest" column; a post without one sorts last and shows a
dash. The title is the first `# ` heading, falling back to the filename.

Tags are stripped of a leftover `#` prefix and de-duplicated: the same tag twice
in one post counts once.

## What gets generated

`code/build_tags.py` walks every `.md` under the blog directory for each locale,
skips `tags.md` and `README.md`, and writes one page per language:

- A tag cloud at the top, ordered by post count descending, each chip carrying its
  count and linking to `#/blog/tags?id=tag-...` (Chinese:
  `#/zh/blog/tags?id=tag-...`).
- An "All tags" table with tag, post count and latest date. The English page uses
  English column headers from the `STRINGS` table.
- One `##` section per tag, listing post title, link and date, newest first.
- Posts with no tags collected under "Untagged" (`未分类` on the Chinese page).

Whitespace inside a tag is replaced with `-` when building the anchor. The chip
links carry `?id=tag-...`, but nothing in the theme scrolls to that anchor, so
the query is a stable identifier rather than a working jump link.

Post links are written as `/<rel>` — absolute from the site root, for example
`/blog/demo/hello-document.md` or `/zh/blog/demo/hello-document.md`.

## Commands

```bash
python code/build_tags.py            # regenerate both the English and Chinese pages
python code/build_tags.py --check    # CI mode: parse only, write nothing
```

On Windows, `stats.bat` runs the statistics script first and this one second.

## CI checks

`.github/workflows/ci.yml` validates the pages in two steps:

1. `python code/build_tags.py --check` — confirms the script can parse every post.
2. Regenerate, then fail if either `docs/blog/tags.md` or
   `docs/zh/blog/tags.md` changed:

```text
标签页已过期，请本地运行 python code/build_tags.py 后提交
```

So editing a post's tags or date without regenerating `tags.md` fails CI. Run the
script locally and commit the result.

## Archive

There is no separate archive generator. The archive is simply the year
directories, such as `docs/blog/2026/README.md` or a topic folder's
`README.md`, and the sidebar's archive entry points at them. The `archive` switch
only controls whether that entry is visible.

## Notes

- `tags.md` is generated; hand edits are overwritten on the next run.
- The date line must stand alone — `> 2026-12-14` with no other text on the line.
- Front matter is only read when the `---` block is at the very start of the file.
- Tag names are case-sensitive: `Docsify` and `docsify` stay separate.
- English and Chinese tag pages are independent; tags are defined inside each
  language's own blog directory.
- A post that links to a tag page must use the matching language prefix, or the
  link checker in CI fails.
