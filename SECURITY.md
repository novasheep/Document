# Security policy

## Supported versions

| Version | Supported |
| :--- | :--- |
| 1.x | ✅ |
| < 1.0 | ❌ (pre-template history, on `archive/personal`) |

## Reporting a vulnerability

Please **do not open a public issue** for security problems.

Use GitHub's private reporting: go to the **Security** tab of this repository and
choose **Report a vulnerability**. If that is unavailable, contact the maintainer
by email (listed on the maintainer's GitHub profile).

Include:

- What the issue is and where it appears (file, page, or configuration)
- Steps to reproduce
- What an attacker could do with it
- Any suggested fix

Expect an initial response within about a week. This is a volunteer project, so
there is no guaranteed response time, but genuine reports are taken seriously.

## Threat model

It helps to be explicit about what this project does and does not defend against.

**In scope.** Vulnerabilities that let someone who visits a site built from this
template:

- read or exfiltrate another visitor's credentials
- gain write access to the repository through the in-page editor
- run arbitrary script in another visitor's browser through site content
- abuse the optional OAuth token-exchange worker as an open proxy

**Out of scope.** Issues that require the attacker to already control the
repository, the GitHub account, or the visitor's machine. Also out of scope:
denial of service against third-party CDNs, and problems in docsify, giscus,
APlayer, KaTeX or Mermaid themselves — report those upstream.

## How credentials are handled

### The in-page editor

The editor can authenticate two ways.

**GitHub OAuth (recommended).** The browser runs the OAuth flow with PKCE. The
`client_secret` never appears in front-end code — it lives only in the token
exchange worker's environment variables. The requested scope is `public_repo`,
and before any commit the editor calls the GitHub API to confirm the token
actually has write access to the target repository.

**Fine-grained personal access token (fallback).** A token the visitor creates
themselves, scoped to a single repository with `Contents: Read and write`. It is
stored in both `localStorage` and `sessionStorage` under
`docsify-edit-token`.

> **Important.** Closing the tab clears the local copy. It does **not** revoke
> the token — GitHub has already issued it, and it stays valid server-side until
> it expires or you revoke it. To revoke a token, go to
> <https://github.com/settings/tokens>. Set a short expiry (30–90 days) when you
> create one.

The editor verifies write permission before entering edit mode, so a token
belonging to an account without access to the repository cannot commit.

### The OAuth token exchange worker

GitHub's token endpoint does not return CORS headers, so a browser cannot call it
directly. This project includes `oauth/worker.js`, a Cloudflare Worker you deploy
yourself.

- It reads `GITHUB_CLIENT_SECRET` from the Worker's environment, never from the
  repository.
- It accepts both JSON and form-encoded request bodies.
- It returns only `access_token`, `token_type` and `scope` — no extra fields.
- `ALLOWED_ORIGIN` restricts which site may call it. Set it. Leaving it unset
  falls back to `*`, which makes the worker usable by anyone.

### The public CORS proxy

Older versions of this template silently fell back to a third-party public proxy
(`cors-anywhere`) to exchange tokens. That is now **off by default**. The public
proxy is operated by someone else: it can see every request, it can disappear
without notice, and relying on it means your visitors' OAuth codes pass through
infrastructure you do not control.

To use it deliberately, set `allowPublicProxy: true` in
`docs/config/services.config.js` **and** provide a proxy URL. Deploying your own
Worker is strongly preferred.

### giscus comments

giscus stores comments in GitHub Discussions. It loads a script from
`giscus.app` and requires visitors to be signed in to GitHub to comment. No
credentials of yours are exposed; the `repoId` and `categoryId` are public
identifiers, not secrets.

### Repository secrets in workflows

- `deploy.yml` requests `contents: read`, `pages: write`, `id-token: write` —
  the minimum for Pages deployment.
- `stats.yml` requests `contents: write` because it commits generated statistics
  back. It uses the default `GITHUB_TOKEN`, which cannot trigger further
  workflow runs, preventing loops.
- `ci.yml` requests `contents: read` only.

Committed secrets are not used anywhere in this project. Never add one; the
`.gitignore` covers `.env`, `*.key` and `*.secret`.

## Optional features are off by default

Comments, the music player and in-page editing are all disabled by default. Each
introduces a third-party dependency or a credential, and enabling one is a
deliberate decision made by whoever runs the site. While disabled, none of their
code is loaded and no requests are made.

## Dependencies

All third-party libraries load from CDNs, with versions pinned in the
`DEPENDENCIES` table inside `docs/assets/js/core/docsify-config.js`. That is the
single place to review or bump them.

This project ships no build step and no `node_modules`. The only optional
runtime dependency is Python 3.9+ for the statistics and tag scripts, which use
the standard library exclusively.

There is no automated dependency-update bot. Review the pinned versions
periodically; CDN-hosted libraries are not patched for you.

## Content licensing

The entire repository — framework, configuration, scripts, workflows and the
sample content shipped with the template — is licensed under MIT. Personal
content on the `archive/personal` branch predates the template and is outside
that grant. If you deploy this template, you are responsible for the licensing
of content you add.
