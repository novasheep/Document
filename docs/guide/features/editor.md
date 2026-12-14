# In-page editor

Edit the current Markdown page in place and commit it to the repository through
the GitHub API. **On by default** — with the credentials left empty it degrades
gracefully (falling back to the token method), so it is safe to leave on.

## Configuration

| Setting | File | Default | Notes |
| :--- | :--- | :--- | :--- |
| `onlineEditor` | `docs/config/integrations.config.js` | `true` | Loads `editor.js` |
| `repository.owner` | `docs/config/site.config.js` | `'novasheep'` | Owner of the target repository |
| `repository.name` | `docs/config/site.config.js` | `'Document'` | Repository name |
| `repository.branch` | `docs/config/site.config.js` | `'main'` | Commit branch, also used in the GitHub edit links |
| `oauth.clientId` | `docs/config/services.config.js` | `''` | GitHub OAuth app client ID |
| `oauth.exchangeUrl` | `docs/config/services.config.js` | `''` | Token exchange endpoint, see [GitHub OAuth](oauth.md) |
| `oauth.allowPublicProxy` | `docs/config/services.config.js` | `false` | Allow falling back to a public CORS proxy |
| `oauth.scope` | `docs/config/services.config.js` | `'public_repo'` | Scope requested at authorisation |

`editor.js` still reads the legacy `window.__GITHUB_OAUTH` object, but the
`oauth` block in `services.config.js` takes precedence.

If `sessionStorage['docsify-edit-branch']` is set, it overrides
`repository.branch` at load time. Nothing in the template writes that key, so it
is only a debugging hook.

## Switch

The switch is `onlineEditor` in `integrations.config.js`, `true` by default. While
it is off, `editor.js` is not loaded: no edit buttons appear and no request goes
to the GitHub API.

`assets/js/core/oauth-callback.js` is loaded unconditionally, but it returns
immediately unless the address bar carries `code` or `error`, so an idle page
makes no call.

With the switch on, a row of buttons appears at the top-right of the content,
next to the word count: **页内编辑** (edit in page), **网页编辑** (edit on
github.com), **在线编辑** (edit on github.dev), plus **退出** (sign out) when a
token is active. A pill toggle beside them shows or hides the row; its state is
stored in `localStorage['docsify-edit-ui']`.

The button labels are Chinese on both language mirrors.

## Three ways to edit

### 1. GitHub authorisation (recommended)

Requires both `oauth.clientId` and a working exchange endpoint. Clicking
**页内编辑** opens a dialog; **使用 GitHub 授权** opens the GitHub authorisation
page in a new tab. After you approve, `oauth-callback.js` stores the code, the
original tab picks it up through a `storage` event, exchanges it for a token and
drops you straight into the editor.

Authorisation requests `public_repo`. Saving sends
`PUT /repos/{owner}/{repo}/contents/{path}`, and once the commit lands the page
reloads after a short pause so the Actions deploy can finish.

### 2. Fine-grained access token

When OAuth is not configured or not usable, **页内编辑** opens a token dialog
instead. Create a token at
<https://github.com/settings/personal-access-tokens/new>:

- **Repository access**: only `owner/name`;
- **Permissions → Contents**: **Read and write**;
- Nothing else is required.

The token must start with `github_pat_` or `ghp_` (the validator also accepts
`gho_`, `ghu_` and `ghs_`). The plugin calls `GET /repos/{owner}/{repo}` to check
`permissions.push`, then `GET /user` for the login name. An account without write
access is rejected immediately.

### 3. Hand off to github.dev or github.com

No token needed. **在线编辑** opens `https://github.dev/{owner}/{repo}` — the
whole repository in a browser-based VS Code. **网页编辑** opens
`https://github.com/{owner}/{repo}/edit/{branch}/{path}`. Both rely on your
existing GitHub session, and you commit the change yourself. Good for the
occasional edit when you would rather not authorise the site.

## Permissions

Either path requires the signed-in account to have push access to
`owner/name`. For a public repository, `public_repo` or Contents read-write is
enough. A private repository needs a wider OAuth scope and wider token
permissions.

## Token storage, precisely

`saveToken()` writes the token to **both localStorage and sessionStorage** under
the key `docsify-edit-token`. So:

- Closing the tab only clears the sessionStorage copy. The localStorage copy
  survives, is re-validated on the next visit and picked up automatically.
- **退出** or clearing site data only deletes the local copies.
- **The token stays valid on GitHub's side** until it expires or is revoked. To
  actually invalidate it, revoke it in your GitHub settings: fine-grained tokens
  at <https://github.com/settings/personal-access-tokens>, OAuth grants at
  <https://github.com/settings/applications>.

The text in the old dialog saying the token lives in sessionStorage for the
current tab contradicts the implementation; this section is the accurate one.
The OAuth `code_verifier`, `state` and authorisation code live in localStorage
under `docsify-oauth-verifier`, `docsify-oauth-state` and `docsify-edit-code`;
the code is cleared once it has been exchanged.

## Saving

- **409** means the file changed elsewhere. Exit and reopen so you do not
  overwrite someone else's commit.
- **401** means the token is no longer valid; the plugin clears the local copy.
- The editor is a textarea with a live preview beside it. `Ctrl/Cmd+S` saves,
  `Esc` exits, `Tab` inserts two spaces.
- Drag the divider to change the split; the ratio is kept in
  `localStorage['docsify-ie-split']` and double-clicking the divider resets it.
  A toggle in the toolbar enables or disables synchronised scrolling.
- The commit message defaults to `docs: 更新 <path>`, with the leading `docs/`
  stripped. Change it in `saveFile()`.
- Preview is rendered by marked, the same parser docsify uses, so what you see
  matches the final page.

## A side effect worth knowing

When a valid token is present, `editor.js` will silently star the repository
once — `PUT /user/starred/{owner}/{repo}`, guarded by
`localStorage['docsify-starred']`. It fires when you click a link on the cover
page. Nothing is shown either way. Remove `silentStar()` if you would rather not
have that behaviour.
