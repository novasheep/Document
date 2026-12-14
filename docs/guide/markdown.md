# Markdown syntax

Everything on this site is Markdown, parsed in the browser by docsify. This page
covers what the site actually supports and what you will actually use.

## Headings

```markdown
# Level 1 — the post title
## Level 2 — main sections
### Level 3 — subsections
```

Use exactly one level-1 heading per post, as the first line. Scripts read it to
get the post title.

## Emphasis

```markdown
**bold**
*italic*
***bold italic***
~~strikethrough~~
```

## Lists

```markdown
- unordered item
- another item
- **bold** inside a list

1. ordered item
2. second item
```

Nest with indentation:

```markdown
- top level
    - second level
        - third level
```

## Links

```markdown
[link text](https://example.com)
[with a title](https://example.com "hover text")
[relative link](./other-page.md)
```

### Internal links and the language prefix

English pages live at `/`, Chinese at `/zh/`. A link inside a Chinese page must
carry the prefix:

```markdown
[结构说明](/zh/guide/structure.md)      ← inside docs/zh/
[Structure](/guide/structure.md)        ← inside docs/
```

Links to images or other shared assets do not need a prefix.

## Images

Put images in an `images/` folder beside the post and reference them relatively:

```markdown
![screenshot](./images/screenshot.png)
```

The site rewrites raw HTML `<img>` paths so that relative paths resolve the same
way as Markdown images. Clicking an image zooms it.

## Blockquotes

```markdown
> Quoted text.
>
> With a second paragraph.
```

## Tables

```markdown
| Left | Centre | Right |
| :--- | :----: | ----: |
| a | b | c |
```

Two enhancements run automatically:

**Numeric columns right-align themselves.** No need to write alignment colons:

```markdown
| Item | Count | Share |
| :--- | :--- | :--- |
| Posts | 12 | 46% |
```

**Cell merging with `^`.** A cell containing `^` merges with the cell above it in
the same column:

```markdown
| Group | Item | Note |
| :--- | :--- | :--- |
| Reading | Search | Local index |
| ^ | Theme | Follows system |
```

## Code

Inline: `` `const x = 1` ``.

Fenced blocks get a language label, a copy button and a collapse toggle:

````markdown
```python
def hello(name):
    return f"Hello, {name}"
```
````

Common language identifiers: `bash`, `python`, `javascript`, `json`, `yaml`,
`html`, `css`, `sql`, `diff`, `text`.

A `diff` block highlights additions and removals:

````markdown
```diff
+ added line
- removed line
```
````

## Math

Inline with `$...$`, display with `$$...$$`:

```markdown
Inline: $E = mc^2$

$$
H(D_2) = -\left(\frac{2}{4}\log_2 \frac{2}{4} + \frac{2}{4}\log_2 \frac{2}{4}\right) = 1
$$
```

Chemistry works too, via mhchem:

```markdown
$$\ce{Hg^2+ ->[I-] HgI2 ->[I-] [Hg^{II}I4]^2-}$$
```

## Diagrams

A fenced `mermaid` block becomes a diagram:

````markdown
```mermaid
flowchart LR
    A[Write Markdown] --> B[git push]
    B --> C{GitHub Actions}
    C -->|success| D[Published]
    C -->|failure| E[Read the log]
```
````

Sequence diagrams, class diagrams and Gantt charts are supported too.

## Footnotes

```markdown
A statement that needs a source[^1].

[^1]: The source goes here.
```

## Horizontal rule

```markdown
---
```

Careful: a `---` block directly under a line of text is interpreted as a setext
heading, not a rule. Leave a blank line before it.

## Raw HTML

Inline HTML passes through. Useful for centring or colouring:

```html
<div align="center">
  <strong>Centred and bold</strong>
</div>
```

Keep styling inline; the site's CSS does not target arbitrary classes you invent.

## What this site does not support

Worth stating plainly, so you do not waste time trying:

| Not supported | Why |
| :--- | :--- |
| Ruby annotations (`{text\|pinyin}`) | Needs a plugin the site does not load |
| Horizontal image slideshows (`<![...],[...]>`) | Third-party renderer feature |
| Automatic TOC via `[TOC]` | Not a docsify feature; sidebar covers this |

If you need one of these, enable the relevant plugin in
`docs/config/features.config.js` or add one under `docs/assets/js/plugins/`.
