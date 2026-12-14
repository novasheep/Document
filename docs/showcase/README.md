# Portfolio

Pages that **must run on their own**: interactive demos, small tools,
visualisations. Each is a self-contained HTML file, and docsify does not parse
them, so you can use `<style>`, `<script>` and external resources freely without
clashing with the site theme.

## Available pages

<div class="showcase-grid">
  <a class="showcase-card" href="showcase/browser-routing-lab.html" target="_blank" rel="noopener">
    <span class="showcase-thumb"><img data-thumb="browser-routing-lab" alt="Browser routing lab" loading="lazy"></span>
    <strong>Browser routing lab</strong>
    <span>Click around to see how the browser actually stacks forward and back navigation.</span>
    <em>Open ↗</em>
  </a>
  <a class="showcase-card" href="showcase/new-year-countdown.html" target="_blank" rel="noopener">
    <span class="showcase-thumb"><img data-thumb="new-year-countdown" alt="Lunar New Year countdown" loading="lazy"></span>
    <strong>Lunar New Year countdown</strong>
    <span>Flip-card style, counting down to the next Spring Festival. Rolls over automatically every year.</span>
    <em>Open ↗</em>
  </a>
</div>

> These two demo pages are written in Chinese. They illustrate what a
> self-contained page can do; the surrounding chrome is English. Delete them
> when you build your own portfolio.

## What each one uses

| Page | File | Main techniques |
| :--- | :--- | :--- |
| Browser routing lab | `browser-routing-lab.html` | DOM state machine, stack visualisation |
| Lunar New Year countdown | `new-year-countdown.html` | CSS 3D flip, Canvas particles, festival date table |

## Adding your own

1. Drop the HTML file into `docs/showcase/`, named in lowercase English with hyphens;
2. The file needs `<title>` and `<meta name="viewport" content="width=device-width, initial-scale=1">`;
3. Add an entry to `docs/_sidebar.md` with `':ignore'` so docsify leaves it alone;
4. Add a card to the grid above.

```markdown
- [My demo](showcase/my-demo.html ':ignore')
```

If you maintain both languages, put the translated page under `docs/zh/showcase/`
with the same filename, and link each sidebar to its own copy.

## Thumbnails

Preview images live in `docs/showcase/thumbs/`, uniformly 1000×700 at JPEG
quality 78. To capture one for a new page:

```bash
python -m http.server 3320 --directory docs
# then open http://127.0.0.1:3320/showcase/<file>.html in a headless browser
```

One caveat: pages that start black and only show content once an animation runs
need a second or two before the screenshot, or you capture an empty frame.

The markup uses a `data-thumb` attribute rather than `src`; a small script
expands it into `thumbs/<name>.jpg`. Replacing an image needs no HTML edit.
