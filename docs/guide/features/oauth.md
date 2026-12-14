# GitHub OAuth

The "click one button and authorise on GitHub's own page" route into the
[in-page editor](editor.md). **On by default** — it needs a registered OAuth app
and a small token-exchange service you deploy yourself. Until you configure
those, the editor falls back to a fine-grained token.

## Configuration

| Setting | File | Default | Notes |
| :--- | :--- | :--- | :--- |
| `onlineEditor` | `docs/config/integrations.config.js` | `true` | Without it no OAuth entry point appears |
| `oauth.clientId` | `docs/config/services.config.js` | `''` | OAuth app client ID; public by design |
| `oauth.exchangeUrl` | `docs/config/services.config.js` | `''` | Your token-exchange endpoint (recommended) |
| `oauth.allowPublicProxy` | `docs/config/services.config.js` | `false` | Allow a third-party public CORS proxy |
| `oauth.proxyUrl` | `docs/config/services.config.js` or legacy `window.__GITHUB_OAUTH.proxyUrl` | none | Proxy address; `services.config.js` ships without this key |
| `oauth.scope` | `docs/config/services.config.js` | `'public_repo'` | Scope requested at authorisation |

`client_secret` never goes into front-end configuration. It belongs in the
Worker's environment only.

## Why a small service is required

GitHub's token endpoint, `https://github.com/login/oauth/access_token`, does not
send CORS headers, so a static site cannot read the response with `fetch`. The
classic flow also demands `client_secret`, which in front-end code is simply a
public leak. A purely static site therefore needs a server hop: the browser sends
`code` and the PKCE `code_verifier`, the server holds the secret, exchanges them
and returns the `access_token`.

## The flow

1. Click **页内编辑** → **使用 GitHub 授权**. `editor.js` generates a 64-character
   verifier and a 20-character `state`, stores them in localStorage, computes the
   `S256` challenge and opens `https://github.com/login/oauth/authorize` in a new
   tab.
2. GitHub redirects back to the site root with `?code=&state=`. The
   always-loaded `docs/assets/js/core/oauth-callback.js` writes the code to
   `localStorage['docsify-edit-code']`, clears the query string and returns to the
   original hash route. It also notifies the opener with `postMessage` and closes
   the tab when it was opened as a popup.
3. The original tab sees a `storage` event and calls `exchangeCode()`. It POSTs
   `application/x-www-form-urlencoded` with `client_id`, `code`, `redirect_uri`
   and `code_verifier` to `oauth.exchangeUrl`.
4. The exchange service returns JSON containing `access_token`. The editor
   verifies the identity and push permission, then enters the editing state.

PKCE is the reason a leaked authorisation code is not enough: without the locally
stored verifier it cannot be exchanged.

## Registering the OAuth app

1. Open <https://github.com/settings/developers> and click **New OAuth App**.
2. Set **Homepage URL** and **Authorization callback URL** to the site root, for
   example `https://<owner>.github.io/<repo>/`. The callback must match the
   address the browser actually lands on, including the trailing `/`. For local
   work, register a second app pointing at `http://localhost:3000/`.
   The code builds the callback as `location.origin + location.pathname`, with no
   hash, so do not append `#/...`.
3. Copy the **Client ID** into `services.oauth.clientId`. You can also generate a
   client secret for the Worker.

## Deploying the Cloudflare Worker

`oauth/worker.js` in this repository is a ready-made exchange service, and the
free tier is ample for a personal site. `oauth/README.md` covers both the
dashboard and wrangler paths:

1. Deploy `oauth/worker.js` as a Worker.
2. Set the Worker environment variables: `GITHUB_CLIENT_SECRET` (a secret) and
   `ALLOWED_ORIGIN` (your site origin, e.g. `https://<owner>.github.io`).
3. Put the Worker URL into `services.oauth.exchangeUrl`.

The Worker only accepts `POST`, echoes `ALLOWED_ORIGIN` back in the CORS header,
and trims its response to `access_token`, `token_type` and `scope`. It accepts
both JSON and form-encoded request bodies, so the current client works as-is. If
`GITHUB_CLIENT_SECRET` is absent it falls back to PKCE alone, and if
`ALLOWED_ORIGIN` is unset it allows `*` — fine for local testing, never for
production.

`oauth/README.md` is current: it points at the `oauth` block in
`docs/config/services.config.js` and the `onlineEditor` switch in
`integrations.config.js`. An older revision mentioned pasting values into
`window.__GITHUB_OAUTH` in `docs/index.html`; the code still accepts that legacy
object, but the config centre wins.

## Why the public proxy is off by default

`allowPublicProxy` defaults to `false`. A public CORS proxy is run by a third
party: requests pass through someone else's server, can be logged, and can be
rate-limited or shut down without notice. Making it the default fallback would
hand your login flow to infrastructure you do not control.

Turning the flag on is also not sufficient by itself. `tokenEndpoint()` requires
a `proxyUrl` as well, and that value is only read from the legacy
`window.__GITHUB_OAUTH.proxyUrl` or an `oauth.proxyUrl` you add to
`services.config.js` by hand. Use `exchangeUrl` instead.

## Switch

The switch is `onlineEditor` in `integrations.config.js`, `true` by default. With
it off, `editor.js` never loads, so no **使用 GitHub 授权** button exists and no
authorisation or exchange request is made. `oauth-callback.js` is always loaded
but returns immediately without a `code` parameter.

With it on but no `clientId`, or no usable exchange endpoint, `canExchangeToken()`
is false: the editor silently falls back to the token dialog or to github.dev.

## Security notes

- Request `public_repo` and nothing more. Widening `scope` for convenience gives
  the site write access it does not need.
- The `access_token` is written to sessionStorage and then localStorage (see the
  [editor guide](editor.md) for the exact keys). Revoking it happens in GitHub
  settings, not in the browser.
- Set `ALLOWED_ORIGIN` on the Worker to your own domain so nobody else can use it
  as a free token exchange.
- The `state` value is checked against localStorage before an exchange, so a
  stray callback from another origin or tab is rejected.
