# Feature overview

The site's features fall into two groups: reading capabilities and integrations
(comments, in-page editing, music). **Everything is on by default.** The three
integrations degrade gracefully when credentials are missing — comments show a
placeholder, the editor falls back to a fine-grained token, and the music player
plays only local tracks — so turning them on is safe even before you configure
anything.

Core switches live in `docs/config/features.config.js`; the three integrations
live in their own file, `docs/config/integrations.config.js`. Turning a feature
off means its scripts, styles and third-party dependencies are never loaded,
and no request is made — it is not merely hidden from the UI.

## On by default

No configuration needed.

| Feature | Switch | Notes | Guide |
| :--- | :--- | :--- | :--- |
| Full-text search | `search` | Local index, English and Chinese | [Search](search.md) |
| Light / dark theme | `darkMode` | Follows the system, manual toggle | [Theme](theme.md) |
| Collapsible sidebar | `sidebarFold` | Remembers open groups | [Sidebar](sidebar.md) |
| Math | `math` | KaTeX, including mhchem | [Markdown extensions](markdown-ext.md) |
| Diagrams | `mermaid` | Flow, sequence, class diagrams | [Markdown extensions](markdown-ext.md) |
| Code blocks | `codeEnhance` | Language label, copy, collapse | [Markdown extensions](markdown-ext.md) |
| Table enhancement | `tableEnhance` | Numbers right-aligned, `^` merges rows | [Markdown extensions](markdown-ext.md) |
| Word count | `wordCount` | Shows the word count for the page | [Markdown extensions](markdown-ext.md) |
| Image zoom | `zoomImage` | Click an image to enlarge | [Markdown extensions](markdown-ext.md) |
| Prev / next pagination | `pagination` | Follows sidebar order | — |
| Multi-language | `i18n` | English at `/`, Chinese at `/zh/` | [i18n](i18n.md) |
| Tags / archive | `tags` `archive` | Generated from post metadata | [Tags](tags.md) |
| Statistics | `statistics` | Words, code lines, commit activity | [Statistics](stats.md) |
| Portfolio | `portfolio` | Self-contained HTML pages | — |
| Footer | `footer` | Configurable text and links; **off by default** | — |

## Integrations

On by default. Each degrades gracefully without credentials, and while off, none
of its code is loaded.

| Feature | Switch | What you need | Guide |
| :--- | :--- | :--- | :--- |
| giscus comments | `comments` | Discussions enabled, giscus app installed, two IDs | [Comments](comment.md) |
| In-page editor | `onlineEditor` | A GitHub OAuth app or a fine-grained token | [Editor](editor.md) |
| Music player | `music` | Audio files, optionally a self-hosted API | [Music](music.md) |

The full OAuth setup is covered separately in [GitHub OAuth](oauth.md).

## Turning an integration off

Edit `docs/config/integrations.config.js` and set the key to `false`:

```javascript
window.DOCUMENT_INTEGRATIONS = {
    comments: false,      // off → giscus never loads
    music: false,         // off → APlayer never loads
    onlineEditor: false,  // off → the editor never loads
};
```

Then fill in the credentials in the matching guide. Credentials go in
`docs/config/services.config.js`.

## The configuration files

| File | Contents | Example |
| :--- | :--- | :--- |
| `site.config.js` | Information about the site itself | Name, author, repository, accent colour, language |
| `features.config.js` | Core feature switches | `search: true` |
| `integrations.config.js` | Comments / editor / music switches | `music: true` |
| `services.config.js` | Third-party credentials | giscus repoId, OAuth clientId |

## Deployment

Site URL, subpath and custom domain configuration: [Deploy configuration](deploy-config.md).

## Adding your own feature

Do not patch `assets/js/core/`. Add a file under `docs/assets/js/plugins/`:

```javascript
(function () {
    'use strict';
    if (!window.Document) return;

    Document.register('my-feature', 'myFeature', function (hook) {
        hook.doneEach(function () {
            // manipulate the DOM here
        });
    });
})();
```

Then add `myFeature: true` to `features.config.js` and register the file in
`PLUGIN_FILES` inside `docsify-config.js`.

`Document.register` de-duplicates automatically, so a repeated registration
never binds the same handler twice.
