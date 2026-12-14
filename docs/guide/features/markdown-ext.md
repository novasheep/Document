# Markdown extensions

Standard Markdown plus a handful of plugins for code blocks, tables, diagrams,
math, footnotes and images. **All of these are on by default** and each can be
switched off independently in `docs/config/features.config.js`.

## Configuration

| Setting | File | Default | Notes |
| :--- | :--- | :--- | :--- |
| `codeEnhance` | `docs/config/features.config.js` | `true` | Code label bar, copy button, collapse |
| `tableEnhance` | `docs/config/features.config.js` | `true` | Numeric columns right-aligned, `^` row merge |
| `mermaid` | `docs/config/features.config.js` | `true` | Mermaid diagrams |
| `math` | `docs/config/features.config.js` | `true` | KaTeX and mhchem |
| `zoomImage` | `docs/config/features.config.js` | `true` | Click an image to enlarge |
| `wordCount` | `docs/config/features.config.js` | `true` | Word count at the end of the content |
| `pagination` | `docs/config/features.config.js` | `true` | Prev/next, combined with `navigation.pagination` |
| `count` | `docs/assets/js/core/docsify-config.js` | `{countable: true, fontsize: '0.9em', color: 'rgb(90,90,90)', language: 'chinese'}` | Word-count widget options |
| `$docsify.copyCode` | `docs/assets/js/core/docsify-config.js` | Chinese labels | Text for the `docsify-copy-code` button |

## Switches

Each extension has its own key, all `true` by default. Turning one off stops
`docsify-config.js` from injecting the matching third-party scripts, stylesheets
and plugin file, so no request is made and the syntax falls back to plain
Markdown.

| Feature | Switch | What happens when it is off |
| :--- | :--- | :--- |
| Code blocks | `codeEnhance` | No `docsify-copy-code`, no `code-enhance.js`; blocks are plain `pre` |
| Tables | `tableEnhance` | No `table-enhance.js`; numbers stay left-aligned and a literal `^` is shown |
| Mermaid | `mermaid` | No mermaid, no `docsify-mermaid`; `mermaid` fences render as code |
| Math | `math` | No KaTeX CSS/JS, no mhchem, no `math.js`; `$...$` stays literal |
| Image zoom | `zoomImage` | No `zoom-image.min.js`; clicking an image does nothing |
| Word count | `wordCount` | No `countable.js`; nothing appended to the content |
| Footnotes | — | No switch; `footnote.js` always loads |
| Image paths | — | No switch; `image-path.js` always loads |

The two plugins without a switch, `footnote.js` and `image-path.js`, appear in
`PLUGIN_FILES` with `feature: null`, which is what makes them unconditional.

## Code blocks

```bash
python -m http.server 3000 --directory docs
```

`code-enhance.js` inserts a `.code-head` above each block with a macOS-style dot
row, the language name, a copy button and a chevron. The label comes from the
`lang-*` or `language-*` class: `js` becomes JavaScript, `ts` TypeScript, `py`
Python, `sh`/`bash` Shell/Bash, `yml` YAML, `md` Markdown, and unknown tags are
uppercased as-is. Clicking the head collapses the block; copy uses the Clipboard
API and falls back to `execCommand`. The native `docsify-copy-code` button is
hidden so you do not get two. Both are labelled in Chinese (`复制`, `已复制`,
`复制失败`) on either language mirror.

## Tables

Cells that are purely numeric — digits with optional sign, thousands separators,
decimals or a percent sign — get a `.num` class and are right-aligned. Headers
are excluded, and any cell you align explicitly with `| :---: |` or `| ---: |` is
left alone.

To merge a cell upward, write `^`:

```markdown
| Area | Item | Notes |
| :--- | :--- | :--- |
| Writing | New Markdown file | Put it under `docs/blog/<year>/` |
| ^ | Add a sidebar entry | One line in `_sidebar.md` |
```

The plugin walks up the column, finds the nearest matching cell of the same tag,
increments its `rowSpan` and removes the `^` cell. If nothing matches — or the
cell above is a `th` while this one is a `td` — the `^` stays as text. Tables are
reprocessed after render and via a `MutationObserver`, so tables injected later
still get handled.

## Mermaid

Tag a fence as `mermaid`. The site loads `mermaid@11` plus `docsify-mermaid` and
initialises with `startOnLoad: false` so the plugin drives rendering:

```mermaid
flowchart LR
    A[Write Markdown] --> B{Push to main}
    B -->|yes| C[Actions deploy]
    B -->|no| D[Keep editing]
```

Flowcharts, sequence diagrams, class diagrams and Gantt charts all work. With
`mermaid: false` the same block renders as ordinary code.

## KaTeX and mhchem

Inline math uses `$...$`, display math uses `$$...$$`. The plugin substitutes
KaTeX HTML in `beforeEach`, and mhchem is loaded so `\ce{...}` chemical formulas
render too.

```markdown
Inline: $E = mc^2$

Display:
$$
\int_0^1 x^2 \, dx = \frac{1}{3}
$$
```

A bare `$100` is not treated as math: the regex rejects pure numbers and empty
content. A failure inside KaTeX produces a `.katex-error` element instead of
breaking the page, and inline matching never crosses a line break. Because
substitution runs on the raw Markdown, `$...$` inside a fenced code block is
converted too — avoid paired dollar signs in samples, or disable `math` there.

## Footnotes

Standard `[^id]` references and `[^id]: text` definitions. `footnote.js` turns
references into superscript links in `beforeEach`, converts definitions into
`.footnote` blocks with a return arrow in `afterEach`, and intercepts clicks so
they scroll within the page instead of reloading it.

```markdown
Body text with a note.[^1]

[^1]: The note itself, linked from the bottom of the page.
```

The same plugin fills in portfolio thumbnails declared as
`<img data-thumb="name">`, resolving them to `showcase/thumbs/name.jpg`.

## Images

Ordinary Markdown images work; with `zoomImage` on, clicking one enlarges it.

`image-path.js` is always active and rewrites relative image sources against the
current route directory, so `./images/a.png` in a nested article resolves where
you expect. Sources starting with `http://`, `https://`, `//` or `/` are left
untouched.

## Combinations to watch

- Mermaid fences win over the code header bar when both `mermaid` and
  `codeEnhance` are on.
- `^` inside a table is reserved syntax; put it in inline code to show it.
- Footnotes and image paths have no switch — adding `math: false` or
  `codeEnhance: false` never removes them.
