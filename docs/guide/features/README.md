# Feature overview

The site's features fall into two groups: reading capabilities that are **on by
default**, and optional integrations that are **off by default** because they
need credentials of your own.

Every switch lives in one file: `docs/config/features.config.js`. Turning a
feature off means its scripts, styles and third-party dependencies are never
loaded, and no request is made — it is not merely hidden from the UI.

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
| Footer | `footer` | Configurable text and links | — |

## Off by default

Each of these needs credentials or content you supply. While off, none of their
code is loaded.

| Feature | Switch | What you need | Guide |
| :--- | :--- | :--- | :--- |
| giscus comments | `comments` | Discussions enabled, giscus app installed, two IDs | [Comments](comment.md) |
| In-page editor | `onlineEditor` | A GitHub OAuth app or a fine-grained token | [Editor](editor.md) |
| Music player | `music` | Audio files, optionally a self-hosted API | [Music](music.md) |

The full OAuth setup is covered separately in [GitHub OAuth](oauth.md).

## Turning a feature on

Edit `docs/config/features.config.js` and set the key to `true`:

```javascript
window.DOCUMENT_FEATURES = {
    search: true,
    comments: false,      // set to true to load giscus
    music: false,         // set to true to load APlayer
    onlineEditor: false,  // set to true to load the editor
};
```

Then fill in the credentials in the matching guide. Credentials go in
`docs/config/services.config.js`, never in `features.config.js`.

## The three configuration files

| File | Contents | Example |
| :--- | :--- | :--- |
| `site.config.js` | Information about the site itself | Name, author, repository, accent colour, language |
| `features.config.js` | Feature switches | `music: true` |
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
