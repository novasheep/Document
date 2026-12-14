# Statistics

A Python script walks the whole repository, measures the documentation and code,
and writes a statistics page plus JSON data. GitHub Actions refreshes it daily.
**On by default**, but it needs Python 3.9+ locally or the Actions workflow to
run.

## Configuration

| Setting | File | Default | Notes |
| :--- | :--- | :--- | :--- |
| `statistics` | `docs/config/features.config.js` | `true` | Feature switch; off hides the sidebar entry |
| `statistics.page` | `docs/config/services.config.js` | `'stats/README.md'` | Reserved — no plugin reads it |
| `statistics.showOnHome` | `docs/config/services.config.js` | `true` | Reserved — no script reads it |
| `OUT_MARKDOWN` | `code/analyze_docs.py` | `docs/stats/README.md` | Page output; a copy is also written to `docs/zh/stats/README.md` |
| `OUT_JSON` | `code/analyze_docs.py` | `data/stats.json` | Full dataset |
| `HISTORY_JSON` | `code/analyze_docs.py` | `data/stats-history.json` | Daily snapshots |
| `HISTORY_LIMIT` | `code/analyze_docs.py` | `400` | Snapshots kept, deduplicated by date |
| `SKIP_DIRS` | `code/analyze_docs.py` | `.git`, `.github/workflows`, `.idea`, `.vscode`, `.venv`, `venv`, `node_modules`, `__pycache__`, `.tmp_tools`, `logs` | Directories excluded from the walk |
| `SECTION_LABELS` | `code/analyze_docs.py` | Chinese names for `blog` / `showcase` / `guide` / `stats` / `en` / `assets` | Section display names |
| `CODE_SUFFIXES` | `code/analyze_docs.py` | `.py` `.js` `.ts` `.ps1` `.bat` `.sh` `.yml` `.json` `.html` `.css` | Files counted as code |
| `repo_slug` | `code/analyze_docs.py` (`render_markdown`) | `"novasheep/Document"` | Hard-coded base for commit links |

Two of the reserved keys matter if you expect behaviour from them.
`feature-guards.js` hides the entry by matching a fixed route list
(`/stats/`, `/stats/README.md`, `/zh/stats/`, `/zh/stats/README.md`), not by
reading `statistics.page`, and nothing reads `statistics.showOnHome`.

## Switch

The switch is `statistics` in `features.config.js`, `true` by default. Turning it
off makes `feature-guards.js` remove sidebar links pointing at `/stats/`,
`/stats/README.md`, `/zh/stats/` or `/zh/stats/README.md`.

The script and the scheduled workflow are unaffected: files keep being generated,
the entry just disappears from the navigation.

To stop the scheduled run entirely, delete or disable
`.github/workflows/stats.yml`. Flipping the switch does not touch Actions.

## Commands

The script uses only the Python standard library. Run it from the repository
root:

```bash
python code/analyze_docs.py            # write the page and JSON, append a snapshot
python code/analyze_docs.py --check    # CI mode: verify it runs, write nothing
python code/analyze_docs.py --stdout   # print the page Markdown to stdout
python code/analyze_docs.py --quiet    # suppress the summary; combine with the above
```

On Windows you can also double-click `stats.bat` at the repository root; it runs
`analyze_docs.py` and then `build_tags.py`.

What the modes do:

- The default mode writes `docs/stats/README.md`, `docs/zh/stats/README.md` (when
  `docs/zh/` exists) and `data/stats.json`, and appends today's snapshot to
  `data/stats-history.json`.
- `--check` only verifies that rendering starts with a `# ` heading, then exits
  0 or 1. It never touches the history.
- `--stdout` prints the Markdown instead of writing files, which makes it easy to
  pipe or diff.

## Generated files

| File | Contents |
| :--- | :--- |
| `docs/stats/README.md` | Statistics page for the English site: cards, document size, section share, file types, longest documents, commit activity, contributors, recent commits, trends |
| `docs/zh/stats/README.md` | Byte-identical copy for the Chinese mirror |
| `data/stats.json` | Full dataset: per-file path, title, words, lines, headings, code blocks, images, links, plus git statistics |
| `data/stats-history.json` | One snapshot per run, deduplicated by date, capped at 400 |

Counting rules: CJK characters count one each, Latin text counts by word, and
code block content is included. `SKIP_DIRS` is honoured, but directories outside
`docs/` such as `code/`, `scripts/` and `.github/` are counted as their own
sections rather than being dropped.

**Language caveat:** `render_markdown()` has no locale switch; every heading and
label it emits is Chinese. `docs/stats/README.md` is therefore a Chinese page
served at the English route, and the copy written to `docs/zh/stats/` is
identical rather than translated.

## Scheduled workflow

`.github/workflows/stats.yml` runs once a day:

- Trigger: `cron: "0 18 * * *"`, which is 18:00 UTC — 02:00 in UTC+8.
- `workflow_dispatch` allows a manual run.
- Steps: check out with `fetch-depth: 0` (full history is needed for contributor
  and activity numbers), install Python 3.11, run `analyze_docs.py`, run
  `build_tags.py`, then commit with `git-auto-commit-action`.
- Commits use `GITHUB_TOKEN`, which does not trigger `deploy.yml`. The workflow
  therefore ends with a `createWorkflowDispatch` call to deploy the site.

`file_pattern` covers `docs/stats/README.md`, `docs/zh/stats/README.md`,
`docs/blog/tags.md`, `docs/zh/blog/tags.md`, `data/stats.json` and
`data/stats-history.json`, so the Chinese mirror is committed along with the
English files.

## Changing the scope

- **Skip more directories**: extend `SKIP_DIRS`.
- **Add or rename a section label**: edit `SECTION_LABELS`. There is no `zh`
  entry, so the Chinese mirror's section shows up as `zh`.
- **Keep more history**: change `HISTORY_LIMIT`.
- **Move the output**: change `OUT_MARKDOWN` / `OUT_JSON` / `HISTORY_JSON`, and
  update `file_pattern` in `stats.yml` to match.
- **Count different file types as code**: edit `CODE_SUFFIXES`.

If you fork the repository, change `repo_slug` inside `render_markdown` — commit
links in the "recent commits" table are hard-coded to `novasheep/Document`. The
generated page also tells readers to run `scripts/stats.bat`, which does not
exist; the entry point is `stats.bat` at the repository root.

## Local preview

```bash
python -m http.server 3000 --directory docs
```

Then open <http://localhost:3000/#/stats/>. The script reads git history; in a
checkout without `.git` the git-related sections degrade to placeholders instead
of raising an error.
