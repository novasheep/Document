# Contributing

Thanks for taking the time to contribute. This page covers the conventions that
keep the project consistent.

## Ways to contribute

| Type | How |
| :--- | :--- |
| Bug, dead link, broken layout | Open an issue with the page URL and a screenshot |
| Feature idea | Open an issue describing the use case first |
| Documentation fix | Branch as `docs/*`, open a PR |
| Code change | Branch as `feat/*` or `fix/*`, run the checks, open a PR |
| Security issue | **Do not** open a public issue — see [SECURITY.md](SECURITY.md) |

## Branch model

Short-lived branches off `main`. No Git Flow.

| Branch | Purpose | Deploys? |
| :--- | :--- | :--- |
| `main` | Released template | Yes, on push |
| `dev` | Integration, for larger changes | No |
| `archive/personal` | Original author's site snapshot | No |
| `feat/*` | New capability | No |
| `fix/*` | Bug fix | No |
| `docs/*` | Documentation only | No |
| `refactor/*` | Restructuring, behaviour unchanged | No |

Lowercase, hyphen-separated: `feat/auto-sidebar`, `fix/sidebar-404`.

## Workflow

```bash
git switch main
git pull --rebase
git switch -c feat/my-change

# make your changes

git add -A
git commit -m "feat(sidebar): 支持按标题自动生成目录"
git push -u origin feat/my-change
```

Then open a pull request against `main`. CI must pass.

## Commit messages

[Conventional Commits](https://www.conventionalcommits.org/):

```text
<type>(<scope>): <description>
```

| Type | Use for | Example |
| :--- | :--- | :--- |
| `feat` | New capability | `feat(music): 支持本地歌单` |
| `fix` | Bug fix | `fix(editor): 修正 OAuth 回调丢失` |
| `docs` | Documentation | `docs(guide): 补充部署路径说明` |
| `style` | Formatting only | `style: 统一表格对齐` |
| `refactor` | Restructure, same behaviour | `refactor(core): 拆分插件注册` |
| `perf` | Performance | `perf(css): 精简重复选择器` |
| `test` | Tests | `test(ci): 增加功能开关检查` |
| `chore` | Maintenance, deps, workflows | `chore(ci): 升级 setup-python` |

Description in Chinese or English, imperative, under 50 characters, no trailing
period. Breaking changes get a `!` and a `BREAKING CHANGE:` footer.

## Where changes belong

This matters more than anything else in this file. Getting it wrong means a
future template upgrade either overwrites your work or silently drops it.

| You are changing… | Edit |
| :--- | :--- |
| Site name, owner, repo, accent colour, language | `docs/config/site.config.js` |
| Whether a feature is on | `docs/config/features.config.js` |
| giscus / OAuth / music credentials | `docs/config/services.config.js` |
| Navigation entries | `docs/_sidebar.md`, `docs/zh/_sidebar.md` |
| Colours, spacing, typography | `docs/assets/css/*.css` |
| One feature's behaviour | `docs/assets/js/plugins/<feature>.js` |
| How configuration becomes `$docsify` | `docs/assets/js/core/docsify-config.js` |
| Configuration defaults, theme injection | `docs/assets/js/core/bootstrap.js` |
| Page shell | `docs/index.html` (rarely) |

**Do not** add configuration keys directly to `bootstrap.js` or hardcode values
in plugins. Everything user-facing goes through `config/`.

## Adding a plugin

1. Create `docs/assets/js/plugins/my-feature.js`:

```javascript
(function () {
    'use strict';
    if (!window.Document) return;

    Document.register('my-feature', 'myFeature', function (hook) {
        hook.doneEach(function () {
            // work here
        });
    });
})();
```

2. Add `myFeature: false` to `docs/config/features.config.js`.
3. Register the file in `PLUGIN_FILES` inside `docs/assets/js/core/docsify-config.js`.

Three rules for plugins:

- **Register, do not self-execute.** `Document.register` de-duplicates, so
  repeated hook registration cannot double-bind handlers.
- **Respect the switch.** If your plugin needs a third-party library, add it to
  `DEPENDENCIES` keyed by the same switch, so it is never loaded when off.
- **Do not leak.** If you attach listeners to `window` or `document`, pair them
  with `Document.onNavigate` cleanup.

`code/check_features.py` fails the build if a declared switch has no consumer, or
if a plugin file is not registered.

## Adding a post

Put it under `docs/blog/` (English) or `docs/zh/blog/` (Chinese). First line is a
level-1 heading; follow with date and tags:

```markdown
# 文章标题

> 2026-12-14
>
> 标签：笔记 / 折腾
```

English posts use `> Tags: notes / tinkering` — both forms are parsed.

Add a sidebar entry. Then regenerate the tag page:

```bash
python code/build_tags.py
```

## Writing in both languages

The site has two parallel trees:

| Language | Content | Sidebar | Access path |
| :--- | :--- | :--- | :--- |
| English (default) | `docs/blog/`, `docs/guide/` … | `docs/_sidebar.md` | `/` |
| Chinese | `docs/zh/blog/`, `docs/zh/guide/` … | `docs/zh/_sidebar.md` | `/zh/` |

If you add a page in one language, add the counterpart too, or at minimum leave
the sidebar entry out of the other language so visitors do not hit a 404. A link
inside a Chinese page must carry the `/zh/` prefix:

```markdown
[结构说明](/zh/guide/structure.md)
```

Shared assets (logos, thumbnails) are not duplicated.

## Before opening a PR

Run these. CI runs the same checks, so doing it locally saves a round trip.

```bash
python code/check_links.py --all        # internal links resolve
python code/check_encoding.py           # UTF-8 without BOM
python code/check_features.py           # switches match their consumers
python code/analyze_docs.py --check     # statistics script runs
python code/build_tags.py --check       # tag script runs
node code/check_config.js               # configuration is valid
```

Check JavaScript syntax if you touched any:

```bash
node --check docs/assets/js/plugins/<file>.js
```

And preview with your own eyes:

```bash
python -m http.server 3000 --directory docs
```

## Prohibited

- No secrets: `.env`, `*.key`, `*.secret`, tokens of any kind
- No single file over 5 MB — compress images first
- Do not hand-edit generated files: `docs/stats/README.md`,
  `docs/zh/stats/README.md`, `docs/blog/tags.md`, `docs/zh/blog/tags.md`,
  `data/stats.json`, `data/stats-history.json`
- Do not push directly to `main` — use a branch and a PR
- Do not add a CSS/JS framework or a build step; the zero-build constraint is
  deliberate

## Image compression

```bash
python -c "from PIL import Image; im=Image.open('big.png'); im.thumbnail((1600,1600)); im.save('big.webp','WEBP',quality=82)"
```

Screenshots work well as WebP at quality 80–85. Photographs can stay JPEG.

## Release process

```text
feat/* → dev → main → Actions deploys
```

1. Merge the feature PR into `dev` when it is a larger change, or straight to
   `main` for small ones.
2. CI must pass.
3. Update `CHANGELOG.md` — add the entry under a new version heading.
4. Tag: `git tag -a v1.1.0 -m "..."` then `git push --tags`.
5. `main` updating triggers `deploy.yml`; the site is live in a minute or two.
