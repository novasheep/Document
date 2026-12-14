# Hello, Document

> 2026-12-14
>
> Tags: sample / getting-started

A sample post that shows what this template can render. Delete it and replace it
with your own writing.

## What a post looks like

Files go under `docs/blog/`, in a subfolder by year or topic. The first line must
be a level-1 heading — scripts read the post title from it.

The lines underneath are optional metadata:

```markdown
# Post title

> 2026-12-14
>
> Tags: sample / getting-started
```

- The date line is used for ordering, in `YYYY-MM-DD` form
- The tag line feeds the tag page, parsed by `code/build_tags.py`

Front matter works too, if you prefer:

```markdown
---
tags: sample, getting-started
---
```

## Code blocks

Fenced blocks with a language identifier get a label, a copy button and a
collapse toggle:

```python
def hello(name: str) -> str:
    """Does nothing useful."""
    return f"Hello, {name}"


print(hello("Document"))
```

```bash
# Preview locally
python -m http.server 3000 --directory docs
```

## Tables

Numeric columns right-align automatically — no alignment colons needed:

| Feature | Default | Needs setup |
| :--- | :--- | :--- |
| Full-text search | On | No |
| Light / dark theme | On | No |
| giscus comments | Off | Yes |
| Music player | Off | Yes |
| In-page editor | Off | Yes |

A cell containing `^` merges with the cell above it:

| Group | Item | Note |
| :--- | :--- | :--- |
| Reading | Search | Local index, no network |
| ^ | Theme | Follows the system |
| Optional | Comments | Backed by GitHub Discussions |
| ^ | Music | You supply the audio |

## Math

Inline: $E = mc^2$, and $a^2 + b^2 = c^2$.

Display:

$$
H(D_2) = -\left(\frac{2}{4}\log_2 \frac{2}{4} + \frac{2}{4}\log_2 \frac{2}{4}\right) = 1
$$

Chemistry, via mhchem:

$$\ce{Hg^2+ ->[I-] HgI2 ->[I-] [Hg^{II}I4]^2-}$$

## Diagrams

A `mermaid` block becomes a diagram:

```mermaid
flowchart LR
    A[Write Markdown] --> B[git push]
    B --> C{GitHub Actions}
    C -->|success| D[Deployed to Pages]
    C -->|failure| E[Read the log]
```

Sequence diagrams work too:

```mermaid
sequenceDiagram
    participant You
    participant GitHub
    participant Actions
    You->>GitHub: push to main
    GitHub->>Actions: trigger deploy.yml
    Actions->>GitHub: upload docs/ artifact
    GitHub-->>You: site updated
```

## Images

Put images in a sibling `images/` folder and reference them relatively:

```markdown
![screenshot](./images/screenshot.png)
```

The site rewrites relative paths so posts in subfolders still resolve correctly.
Clicking an image zooms it.

## Footnotes

Write `[^1]` in the body to add a footnote[^1].

[^1]: The footnote text goes here; a link back is generated automatically.

## Deleting this post

It exists so you can see what is supported. When you are done looking:

```bash
rm -rf docs/blog/demo
```

Then remove the matching line from `docs/_sidebar.md`.
