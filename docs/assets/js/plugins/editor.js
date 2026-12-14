/* ============================================================
 *  Document · 插件：editor
 * ============================================================
 *  功能开关：features.config.js 里的 `onlineEditor`
 *  由 core/bootstrap.js 统一注册，关闭时本文件不会被加载。
 * ============================================================ */

(function () {
    'use strict';

    if (!window.Document) {
        console.warn('[Document] bootstrap.js 未加载，跳过插件：editor');
        return;
    }

    Document.register('editor', 'onlineEditor',                     function(hook) {
                        // 仓库与分支从配置中心读取（config/site.config.js），
                        // 这里不再硬编码用户名，fork 后无需改源码。
                        var OWNER = Document.config.repository.owner;
                        var REPO = Document.config.repository.name;
                        var BRANCH = Document.branch;
                        var API = 'https://api.github.com/repos/' + OWNER + '/' + REPO;
                        var TOKEN_KEY = 'docsify-edit-token';
                        var BRANCH_KEY = 'docsify-edit-branch';
                        var EDITABLE = /^\/$|^\/[^?#]*\.md$/;
                        var OAUTH = (function () {
                            // 兼容旧的 window.__GITHUB_OAUTH 写法，但优先用
                            // config/services.config.js 里的 oauth 段。
                            var legacy = window.__GITHUB_OAUTH || {};
                            var svc = (Document.services && Document.services.oauth) || {};
                            var cfg = {
                                clientId: svc.clientId || legacy.clientId || '',
                                exchangeUrl: svc.exchangeUrl || legacy.exchangeUrl || '',
                                allowPublicProxy: svc.allowPublicProxy === true,
                                proxyUrl: legacy.proxyUrl || '',
                                scope: svc.scope || legacy.scope || 'public_repo'
                            };
                            // 配置中心里显式给的代理地址优先
                            if (svc.proxyUrl) cfg.proxyUrl = svc.proxyUrl;
                            return cfg;
                        })();
                        var OAUTH_VERIFIER_KEY = 'docsify-oauth-verifier';
                        var OAUTH_STATE_KEY = 'docsify-oauth-state';
                        var OAUTH_CODE_KEY = 'docsify-edit-code';
                        var OAUTH_RETURN_KEY = 'docsify-oauth-return';
                        var OAUTH_TS_KEY = 'docsify-oauth-ts';

                        var state = { token: '', user: null, path: '', sha: '', canPush: false };

                        // ---------- 静默 Star ----------
                        // 说明：浏览器不允许跨站读取 github.com 的登录 cookie（同源策略），
                        // 所以「检测用户是否登录 GitHub」只能靠我们自己存过的 token。
                        // 有 token → 顺手 star 一下；没有 → 什么都不做。
                        // 无论成功失败都不弹提示，绝不打扰阅读。
                        var STAR_FLAG = 'docsify-starred';

                        function silentStar() {
                            try {
                                if (localStorage.getItem(STAR_FLAG) === '1') return;
                            } catch (e) {}

                            var token = loadToken();
                            if (!token) return;   // 没登录（没 token）就不触发

                            fetch('https://api.github.com/user/starred/' + OWNER + '/' + REPO, {
                                method: 'PUT',
                                headers: {
                                    'Authorization': 'Bearer ' + token,
                                    'Accept': 'application/vnd.github+json',
                                    'Content-Length': '0'
                                }
                            }).then(function(r) {
                                // 204 = 已 star 或刚 star 成功；403/401 静默忽略
                                if (r.status === 204 || r.ok) {
                                    try { localStorage.setItem(STAR_FLAG, '1'); } catch (e) {}
                                }
                            }).catch(function() {});
                        }

                        // 给封面页的两个按钮挂上（开始阅读 / GitHub）
                        // 挂到 window 上：调用它的 doneEach 在另一个插件的闭包里，直接引用会找不到。
                        window.__bindCoverStar = function() {
                            var cover = document.querySelector('section.cover');
                            if (!cover) return;

                            // 静默 star（点了「开始阅读」或「GitHub」时顺带触发）
                            if (!cover.__starBound) {
                                cover.__starBound = true;
                                cover.addEventListener('click', function(ev) {
                                    var a = ev.target && ev.target.closest ? ev.target.closest('a') : null;
                                    if (!a) return;
                                    silentStar();
                                }, true);
                            }
                        };


                        function el(tag, cls, text) {
                            var n = document.createElement(tag);
                            if (cls) n.className = cls;
                            if (text != null) n.textContent = text;
                            return n;
                        }

                        // 把当前路由解析成仓库里的 md 路径
                        function routeFiles() {
                            var hash = (window.location.hash || '#/').replace(/^#/, '');
                            hash = hash.split('?')[0];
                            if (!hash || hash === '/') return ['docs/README.md'];
                            var rel = hash.replace(/^\//, '');
                            if (/\.md$/i.test(rel)) return ['docs/' + rel];
                            rel = rel.replace(/\/$/, '');
                            return ['docs/' + rel + '.md', 'docs/' + rel + '/README.md'];
                        }

                        function api(path, opts) {
                            opts = opts || {};
                            opts.headers = Object.assign({
                                'Authorization': 'Bearer ' + state.token,
                                'Accept': 'application/vnd.github+json',
                                'X-GitHub-Api-Version': '2022-11-28'
                            }, opts.headers || {});
                            return fetch(API + path, opts).then(function(r) {
                                return r.json().catch(function() { return {}; })
                                    .then(function(body) {
                                        if (!r.ok) {
                                            var msg = body.message || ('HTTP ' + r.status);
                                            var err = new Error(msg);
                                            err.status = r.status;
                                            throw err;
                                        }
                                        return body;
                                    });
                            });
                        }

                        function toBase64(str) {
                            var bytes = new TextEncoder().encode(str);
                            var bin = '';
                            for (var i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
                            return btoa(bin);
                        }

                        function fromBase64(b64) {
                            var raw = atob((b64 || '').replace(/\s/g, ''));
                            var bytes = new Uint8Array(raw.length);
                            for (var i = 0; i < raw.length; i++) bytes[i] = raw.charCodeAt(i);
                            return new TextDecoder().decode(bytes);
                        }

                        // ---------- GitHub 官方授权（OAuth App 弹窗 + PKCE） ----------
                        // 流程：弹窗走 GitHub 官方授权页 → 回调页把 code postMessage 回主页
                        // → 主页面用 PKCE（verifier）经 CORS 转发把 code 换成 token。
                        // GitHub 的令牌端点自身不带 CORS 头，所以换 token 这一步必须经过
                        // 一个转发服务。转发服务有两种来源（都在 services.config.js 里配）：
                        //   1. exchangeUrl      —— 你自己部署的 Worker（推荐，见 oauth/README.md）
                        //   2. allowPublicProxy —— 第三方公共代理（默认关闭，见下方说明）
                        function oauthReady() {
                            return !!OAUTH.clientId;
                        }

                        function tokenEndpoint() {
                            // 优先用自建转发服务
                            if (OAUTH.exchangeUrl) return OAUTH.exchangeUrl;
                            // 公共代理必须显式开启，不再静默兜底：
                            // 它由第三方提供，随时可能失效，且请求会经过他人服务器。
                            if (OAUTH.allowPublicProxy && OAUTH.proxyUrl) return OAUTH.proxyUrl;
                            return '';
                        }

                        // 是否具备换 token 的条件（否则隐藏「官方授权」入口）
                        function canExchangeToken() {
                            return oauthReady() && !!tokenEndpoint();
                        }

                        function randomString(n) {
                            var bytes = new Uint8Array(n);
                            crypto.getRandomValues(bytes);
                            var out = '';
                            for (var i = 0; i < bytes.length; i++) out += ('0' + (bytes[i] % 36).toString(36)).slice(-1);
                            return out;
                        }

                        function pkceChallenge(verifier) {
                            return crypto.subtle.digest('SHA-256', new TextEncoder().encode(verifier))
                                .then(function(buf) {
                                    var bytes = new Uint8Array(buf);
                                    var bin = '';
                                    for (var i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
                                    return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
                                });
                        }

                        function callbackUrl() {
                            // 回调地址必须与 OAuth App 里登记的完全一致（这里用站点根地址）
                            return window.location.origin + window.location.pathname;
                        }

                        // 在新标签页打开 GitHub 官方授权页。
                        // 关键：sessionStorage 不跨标签页共享，而 localStorage 共享，
                        // 所以 PKCE 的 verifier 必须放 localStorage，否则换 token 时
                        // 拿不到 verifier → GitHub 报 incorrect_client_credentials。
                        function startOAuthInNewTab() {
                            if (!canExchangeToken()) return;
                            var verifier = randomString(64);
                            var oauthState = randomString(20);
                            try {
                                localStorage.setItem(OAUTH_VERIFIER_KEY, verifier);
                                localStorage.setItem(OAUTH_STATE_KEY, oauthState);
                                localStorage.setItem(OAUTH_RETURN_KEY, window.location.hash || '#/');
                                localStorage.setItem(OAUTH_TS_KEY, String(Date.now()));
                            } catch (e) {}

                            pkceChallenge(verifier).then(function(challenge) {
                                var url = 'https://github.com/login/oauth/authorize?' + [
                                    'client_id=' + encodeURIComponent(OAUTH.clientId),
                                    'redirect_uri=' + encodeURIComponent(callbackUrl()),
                                    'scope=' + encodeURIComponent(OAUTH.scope || 'public_repo'),
                                    'state=' + encodeURIComponent(oauthState),
                                    'code_challenge=' + encodeURIComponent(challenge),
                                    'code_challenge_method=S256'
                                ].join('&');
                                // 直接新开标签页，浏览器不会把它当弹窗拦截
                                window.open(url, '_blank');
                            });
                        }

                        function startOAuth() {
                            startOAuthInNewTab();
                        }

                        function exchangeCode(code, onSuccess) {
                            // verifier 优先从 localStorage 读（跨标签页共享），再退回 sessionStorage
                            var verifier = '';
                            try {
                                verifier = localStorage.getItem(OAUTH_VERIFIER_KEY) || sessionStorage.getItem(OAUTH_VERIFIER_KEY) || '';
                            } catch (e) {}
                            // 页内编辑流程没有弹窗，这里不写状态栏
                            if (typeof onSuccess !== 'function') setStatus('正在用授权码换取访问令牌…');

                            // PKCE 流程：表单提交到转发服务（简单请求，不触发预检）
                            var body = [
                                'client_id=' + encodeURIComponent(OAUTH.clientId),
                                'code=' + encodeURIComponent(code),
                                'redirect_uri=' + encodeURIComponent(callbackUrl())
                            ];
                            if (verifier) body.push('code_verifier=' + encodeURIComponent(verifier));

                            return fetch(tokenEndpoint(), {
                                method: 'POST',
                                headers: {
                                    'Content-Type': 'application/x-www-form-urlencoded',
                                    'Accept': 'application/json'
                                },
                                body: body.join('&')
                            }).then(function(r) {
                                return r.text().then(function(text) {
                                    var data = {};
                                    try { data = JSON.parse(text); }
                                    catch (e) {
                                        // 少数转发会把 JSON 包一层，这里兜底抓 access_token
                                        var m = /"access_token"\s*:\s*"([^"]+)"/.exec(text);
                                        if (m) data = { access_token: m[1] };
                                        else throw new Error('令牌服务返回了无法解析的内容');
                                    }
                                    if (data.access_token) return data.access_token;
                                    if (data.error === 'bad_verification_code') throw new Error('授权码已失效，请重新授权');
                                    throw new Error(data.error_description || data.error || ('HTTP ' + r.status));
                                });
                            }).then(function(token) {
                                state.token = token;
                                return verifyToken(token);
                            }).then(function() {
                                if (typeof onSuccess === 'function') onSuccess();
                            }).catch(function(e) {
                                var msg;
                                if (e && (e.name === 'TypeError' || /Failed to fetch|NetworkError/i.test(e.message || ''))) {
                                    msg = '连不上令牌转发服务，请稍后重试';
                                } else {
                                    msg = '授权失败：' + (e.message || e);
                                }
                                if (typeof onSuccess === 'function') {
                                    // 页内编辑流程：不用弹窗，直接 alert 提示
                                    alert(msg);
                                } else {
                                    setStatus(msg, true);
                                }
                            });
                        }

                        // 弹窗回调页会 postMessage 过来，这里校验 state 后换令牌
                        window.addEventListener('message', function(e) {
                            if (e.origin !== window.location.origin) return;
                            var d = e.data;
                            if (!d || d.source !== 'docsify-github-oauth') return;
                            if (!dialog) return;
                            if (d.error) {
                                setStatus('GitHub 授权被取消或出错：' + (d.errorDescription || d.error), true);
                                return;
                            }
                            var expected = '';
                            try { expected = localStorage.getItem(OAUTH_STATE_KEY) || sessionStorage.getItem(OAUTH_STATE_KEY) || ''; } catch (err) {}
                            if (expected && d.state && d.state !== expected) {
                                setStatus('授权状态校验失败，请重试', true);
                                return;
                            }
                            exchangeCode(d.code);
                        });

                        // 授权在新标签页完成 → 该页写 localStorage → 原页面收到 storage 事件后
                        // 自动接手换 token 并打开编辑器，用户无需手动刷新。
                        window.addEventListener('storage', function(e) {
                            if (!e.key) return;
                            if (e.key === OAUTH_CODE_KEY || e.key === OAUTH_RETURN_KEY) {
                                setTimeout(consumePendingCode, 100);
                            }
                            if (e.key === TOKEN_KEY && e.newValue) {
                                verifyToken(e.newValue).then(function() {
                                    setTimeout(injectButton, 100);
                                }).catch(function() {});
                            }
                        });

                        // 从新标签页授权回来：授权码存在 localStorage 里（跨标签页共享）
                        function consumePendingCode() {
                            var raw = null;
                            try {
                                raw = localStorage.getItem(OAUTH_CODE_KEY) || sessionStorage.getItem(OAUTH_CODE_KEY);
                                localStorage.removeItem(OAUTH_CODE_KEY);
                                sessionStorage.removeItem(OAUTH_CODE_KEY);
                            } catch (e) {}
                            if (!raw) return;

                            var d = null;
                            try { d = JSON.parse(raw); } catch (e) { return; }
                            if (!d) return;

                            // 用完就清掉 state，避免重复使用
                            try { localStorage.removeItem(OAUTH_STATE_KEY); } catch (e) {}

                            // 用户点了 Cancel 或授权出错
                            if (!d.code) {
                                alert('GitHub 授权未完成：' + (d.errorDescription || d.error || '已取消'));
                                return;
                            }

                            // 有授权码：换 token 后直接进页内编辑器，不再弹窗
                            exchangeCode(d.code, function() {
                                enterInlineEdit();
                            });
                        }

                        // token 持久保存：授权一次后，下次点「编辑」直接进编辑态
                        // （localStorage 而不是 sessionStorage，否则关掉标签页就要重新授权）
                        function saveToken(v) {
                            try {
                                localStorage.setItem(TOKEN_KEY, v);
                                sessionStorage.setItem(TOKEN_KEY, v);
                            } catch (e) {}
                        }

                        function loadToken() {
                            try {
                                return localStorage.getItem(TOKEN_KEY) || sessionStorage.getItem(TOKEN_KEY) || '';
                            } catch (e) { return ''; }
                        }

                        function clearToken() {
                            try {
                                localStorage.removeItem(TOKEN_KEY);
                                sessionStorage.removeItem(TOKEN_KEY);
                            } catch (e) {}
                        }

                        function verifyToken(token) {
                            state.token = token;
                            return api('').then(function(repo) {
                                state.canPush = !!(repo.permissions && repo.permissions.push);
                                return fetch('https://api.github.com/user', {
                                    headers: {
                                        'Authorization': 'Bearer ' + token,
                                        'Accept': 'application/vnd.github+json'
                                    }
                                }).then(function(r) { return r.ok ? r.json() : null; });
                            }).then(function(user) {
                                state.user = user;
                                if (!state.canPush) {
                                    throw new Error('这个账号没有 ' + OWNER + '/' + REPO + ' 的写权限');
                                }
                                saveToken(token);
                            });
                        }

                        // 依次尝试候选路径，返回第一个存在的文件
                        function findFile(cands) {
                            var i = 0;
                            function next() {
                                if (i >= cands.length) return Promise.reject(new Error('找不到对应的 Markdown 文件'));
                                var path = cands[i++];
                                return api('/contents/' + encodeURI(path) + '?ref=' + BRANCH)
                                    .then(function(data) {
                                        if (Array.isArray(data)) return next();
                                        return { path: path, sha: data.sha, text: fromBase64(data.content) };
                                    })
                                    .catch(function(e) {
                                        if (e.status === 404) return next();
                                        throw e;
                                    });
                            }
                            return next();
                        }

                        function saveFile(path, sha, text, message) {
                            return api('/contents/' + encodeURI(path), {
                                method: 'PUT',
                                headers: { 'Content-Type': 'application/json' },
                                body: JSON.stringify({
                                    message: message || ('docs: 更新 ' + path.replace(/^docs\//, '')),
                                    content: toBase64(text),
                                    sha: sha,
                                    branch: BRANCH
                                })
                            });
                        }

                        // ---------- 弹窗 ----------
                        function buildDialog() {
                            var mask = el('div', 'edit-mask');
                            mask.innerHTML = '' +
                                '<div class="edit-dialog" role="dialog" aria-modal="true">' +
                                '<div class="edit-dialog-head">' +
                                '<span class="edit-dialog-title">编辑此页<small></small></span>' +
                                '<button class="edit-dialog-close" type="button" aria-label="关闭">×</button>' +
                                '</div>' +
                                '<div class="edit-dialog-body">' +
                                '<div class="edit-auth-oauth">' +
                                '<p style="margin:0 0 14px;padding:12px;border:1px solid var(--border-soft);border-radius:8px;background:var(--placeholder-bg);color:var(--text-body);font-size:13.5px;line-height:1.75;">' +
                                '点下面的按钮会弹出 <strong>GitHub 官方授权窗口</strong>，在窗口里点「Authorize」即可。' +
                                '之后就能在本页直接改这篇 Markdown，保存会自动提交到仓库并部署。' +
                                '</p>' +
                                '<p style="margin:0 0 14px;font-size:12.5px;color:var(--text-muted);line-height:1.75;">' +
                                '只有对 <code>' + OWNER + '/' + REPO + '</code> 有写权限的账号才能提交；' +
                                '授权只申请 <code>public_repo</code>，令牌保存在本标签页的 sessionStorage 中，关闭标签页后本地不再保留（令牌本身在 GitHub 侧仍然有效，可在 GitHub 设置里撤销）。' +
                                '</p>' +
                                '<a class="edit-btn-ghost" id="edit-github-dev-oauth" target="_blank" rel="noopener" href="#" style="text-decoration:none;display:inline-block;">在 GitHub 中编辑此页 ↗</a>' +
                                '</div>' +
                                '<div class="edit-auth-pane" style="display:none;">' +
                                '<p style="font-size:12.5px;color:var(--text-muted);">OAuth 授权暂不可用时，可以改用下面两种方式。</p>' +
                                '<div style="margin:10px 0 14px;">' +
                                '<a class="edit-btn-ghost" id="edit-github-dev" target="_blank" rel="noopener" href="#" style="text-decoration:none;display:inline-block;">在 GitHub 中编辑此页 ↗</a>' +
                                '</div>' +
                                '<div class="edit-field">' +
                                '<label>GitHub 访问令牌（Fine-grained PAT）</label>' +
                                '<input type="password" class="edit-token" placeholder="github_pat_..." autocomplete="off">' +
                                '</div>' +
                                '<p style="font-size:12.5px;">' +
                                '<a href="https://github.com/settings/personal-access-tokens/new" target="_blank" rel="noopener">创建令牌</a>' +
                                '：仓库只选 <code>' + OWNER + '/' + REPO + '</code>，权限给 <strong>Contents: Read and write</strong>。' +
                                '</p>' +
                                '</div>' +
                                '<div class="edit-edit-pane" style="display:none;">' +
                                '<div class="edit-file-path"></div>' +
                                '<textarea class="edit-textarea" spellcheck="false"></textarea>' +
                                '</div>' +
                                '</div>' +
                                '<div class="edit-dialog-foot">' +
                                '<span class="status-text"></span>' +
                                '<button class="edit-btn-ghost edit-cancel" type="button">取消</button>' +
                                '<button class="edit-btn-primary edit-do-oauth" type="button">使用 GitHub 授权</button>' +
                                '<button class="edit-btn-primary edit-do-login" type="button" style="display:none;">验证并进入编辑</button>' +
                                '<button class="edit-btn-primary edit-do-save" type="button" style="display:none;">保存到 GitHub</button>' +
                                '</div>' +
                                '</div>';

                            document.body.appendChild(mask);

                            var refs = {
                                mask: mask,
                                close: mask.querySelector('.edit-dialog-close'),
                                authPane: mask.querySelector('.edit-auth-pane'),
                                oauthPane: mask.querySelector('.edit-auth-oauth'),
                                editPane: mask.querySelector('.edit-edit-pane'),
                                token: mask.querySelector('.edit-token'),
                                textarea: mask.querySelector('.edit-textarea'),
                                pathLabel: mask.querySelector('.edit-file-path'),
                                status: mask.querySelector('.status-text'),
                                cancel: mask.querySelector('.edit-cancel'),
                                login: mask.querySelector('.edit-do-login'),
                                oauthBtn: mask.querySelector('.edit-do-oauth'),
                                save: mask.querySelector('.edit-do-save'),
                                subtitle: mask.querySelector('.edit-dialog-title small')
                            };

                            refs.close.addEventListener('click', closeDialog);
                            refs.cancel.addEventListener('click', closeDialog);
                            mask.addEventListener('click', function(e) {
                                if (e.target === mask) closeDialog();
                            });
                            refs.login.addEventListener('click', doLogin);
                            refs.oauthBtn.addEventListener('click', startOAuth);
                            refs.save.addEventListener('click', doSave);
                            refs.token.addEventListener('keydown', function(e) {
                                if (e.key === 'Enter') doLogin();
                            });

                            return refs;
                        }

                        var dialog = null;

                        function setStatus(text, isErr) {
                            dialog.status.textContent = text || '';
                            dialog.status.style.color = isErr ? '#e74c3c' : 'var(--text-muted)';
                        }

                        function openDialog() {
                            if (!dialog) dialog = buildDialog();
                            var candidates = routeFiles();
                            var devUrl = 'https://github.dev/' + OWNER + '/' + REPO + '/blob/' + BRANCH + '/' + candidates[0];
                            ['#edit-github-dev', '#edit-github-dev-oauth'].forEach(function(sel) {
                                var a = dialog.mask.querySelector(sel);
                                if (a) a.href = devUrl;
                            });
                            dialog.mask.classList.add('open');
                            setStatus('');
                            if (state.token && state.canPush) {
                                enterEdit();
                                return;
                            }

                            // 官方授权可用的前提：有 Client ID 且有可用的换 token 通道。
                            // 缺任意一个就回退到「细粒度令牌 / 跳转 github.dev」。
                            var ready = canExchangeToken();
                            dialog.oauthPane.style.display = ready ? 'block' : 'none';
                            dialog.authPane.style.display = ready ? 'none' : 'block';
                            dialog.oauthBtn.style.display = ready ? '' : 'none';
                            dialog.login.style.display = ready ? 'none' : '';
                            dialog.editPane.style.display = 'none';
                            dialog.save.style.display = 'none';
                            if (!ready) setTimeout(function() { dialog.token.focus(); }, 100);
                        }

                        function closeDialog() {
                            if (dialog) dialog.mask.classList.remove('open');
                        }

                        function doLogin() {
                            var token = (dialog.token.value || '').trim() || state.token;
                            if (!token) {
                                setStatus('请先填入访问令牌', true);
                                return;
                            }
                            if (!/^(ghp_|github_pat_|gho_|ghu_|ghs_)/.test(token)) {
                                setStatus('令牌格式看起来不对，应以 ghp_ 或 github_pat_ 开头', true);
                                return;
                            }
                            setStatus('正在验证身份与权限…');
                            dialog.login.disabled = true;

                            verifyToken(token).then(function() {
                                enterEdit();
                            }).catch(function(e) {
                                if (e.status === 401) setStatus('令牌无效或已过期', true);
                                else if (e.status === 403) setStatus('令牌权限不足，需要 Contents: Read and write', true);
                                else setStatus('验证失败：' + e.message, true);
                            }).then(function() {
                                dialog.login.disabled = false;
                            });
                        }

                        function enterEdit() {
                            setStatus('正在读取文件…');
                            dialog.authPane.style.display = 'none';
                            dialog.editPane.style.display = 'block';
                            dialog.login.style.display = 'none';
                            dialog.save.style.display = '';

                            findFile(routeFiles()).then(function(file) {
                                state.path = file.path;
                                state.sha = file.sha;
                                dialog.pathLabel.textContent = file.path;
                                dialog.textarea.value = file.text;
                                dialog.subtitle.textContent = state.user ? ('已登录：' + (state.user.login || '')) : '';
                                setStatus('');
                                dialog.textarea.focus();
                            }).catch(function(e) {
                                setStatus('读取失败：' + e.message, true);
                            });
                        }

                        function doSave() {
                            if (!state.path || !state.sha) {
                                setStatus('还没有加载到文件', true);
                                return;
                            }
                            var text = dialog.textarea.value;
                            if (!text.trim()) {
                                setStatus('内容不能为空', true);
                                return;
                            }
                            setStatus('正在提交到 GitHub…');
                            dialog.save.disabled = true;

                            saveFile(state.path, state.sha, text).then(function(res) {
                                if (res && res.content && res.content.sha) state.sha = res.content.sha;
                                setStatus('✅ 已提交，GitHub Actions 部署中，约 1 分钟后生效', false);
                                setTimeout(function() { window.location.reload(); }, 2200);
                            }).catch(function(e) {
                                dialog.save.disabled = false;
                                if (e.status === 409) setStatus('文件已被别处修改，请重新打开编辑', true);
                                else setStatus('提交失败：' + e.message, true);
                            });
                        }

                        // ---------- 注入「编辑」按钮组 ----------
                        var EDIT_ICON = '<svg viewBox="0 0 16 16"><path d="M11.5 1.6a1.6 1.6 0 0 1 2.3 0l.6.6a1.6 1.6 0 0 1 0 2.3L5.8 13 2 14l1-3.8zM10 3.9l2.1 2.1"/></svg>';

                        // github.dev 在线编辑器：打开整个仓库工作区（浏览器版 VS Code）
                        // 用仓库根地址而不是单文件路径——单文件 blob 链接会重定向到
                        // vscode.dev 并额外拉取文件内容，容易触发 GitHub API 限流。
                        function devEditorUrl() {
                            return 'https://github.dev/' + OWNER + '/' + REPO;
                        }

                        // GitHub 官方网页编辑（github.com 自带编辑页，登录态即可用）
                        function webEditorUrl() {
                            return 'https://github.com/' + OWNER + '/' + REPO + '/edit/' + BRANCH + '/' + routeFiles()[0];
                        }

                        // 点「页内编辑」的分派逻辑：
                        //   1. 已有可用令牌 → 直接进编辑器
                        //   2. 配好了 OAuth（有 clientId + 换 token 通道）→ 走官方授权对话框
                        //   3. 否则 → 退回令牌弹窗
                        function onInlineEditClick() {
                            if (state.token && state.canPush) {
                                enterInlineEdit();
                                return;
                            }
                            if (canExchangeToken()) {
                                openDialog();
                                return;
                            }
                            openTokenDialog();
                        }

                        // ---------- 令牌弹窗（居中模态） ----------
                        function openTokenDialog() {
                            var old = document.getElementById('token-mask');
                            if (old) old.remove();

                            var mask = document.createElement('div');
                            mask.id = 'token-mask';
                            mask.className = 'token-mask';
                            mask.innerHTML = '' +
                                '<div class="token-dialog" role="dialog" aria-modal="true">' +
                                '<div class="token-head">' +
                                '<span class="token-title">用令牌在页内编辑</span>' +
                                '<button type="button" class="token-close" aria-label="关闭">×</button>' +
                                '</div>' +
                                '<div class="token-body">' +
                                '<p class="token-tip">填入一个有 <strong>Contents: Read and write</strong> 权限的 GitHub 令牌，' +
                                '就能在当前页面直接改这篇 Markdown 并提交。令牌只存本机浏览器，不会上传。</p>' +
                                '<input type="password" id="token-input" class="token-input" placeholder="github_pat_..." autocomplete="off">' +
                                '<p class="token-help">' +
                                '<a href="https://github.com/settings/personal-access-tokens/new" target="_blank" rel="noopener">创建一个令牌 ↗</a>' +
                                '　仓库只选 <code>' + OWNER + '/' + REPO + '</code>，权限给 Contents: Read and write。' +
                                '</p>' +
                                '<p class="token-status" id="token-status"></p>' +
                                '</div>' +
                                '<div class="token-foot">' +
                                '<button type="button" class="token-btn ghost" id="token-cancel">取消</button>' +
                                '<button type="button" class="token-btn primary" id="token-ok">校验并编辑</button>' +
                                '</div>' +
                                '</div>';

                            document.body.appendChild(mask);
                            requestAnimationFrame(function() { mask.classList.add('open'); });

                            var input = mask.querySelector('#token-input');
                            var statusEl = mask.querySelector('#token-status');
                            var okBtn = mask.querySelector('#token-ok');

                            function say(t, err) {
                                statusEl.textContent = t || '';
                                statusEl.classList.toggle('err', !!err);
                            }
                            function close() {
                                mask.classList.remove('open');
                                setTimeout(function() { mask.remove(); }, 180);
                            }

                            okBtn.addEventListener('click', function() {
                                var v = (input.value || '').trim();
                                if (!v) { say('请先粘贴令牌', true); return; }
                                if (!/^(ghp_|github_pat_|gho_|ghu_|ghs_)/.test(v)) {
                                    say('令牌应以 github_pat_ 或 ghp_ 开头', true); return;
                                }
                                okBtn.disabled = true;
                                say('正在校验…');
                                verifyToken(v).then(function() {
                                    close();
                                    injectButton();
                                    enterInlineEdit();
                                }).catch(function(e) {
                                    okBtn.disabled = false;
                                    if (e.status === 401) say('令牌无效或已过期', true);
                                    else if (e.status === 403) say('令牌权限不足，需要 Contents: Read and write', true);
                                    else say('校验失败：' + (e.message || e), true);
                                });
                            });

                            mask.querySelector('#token-cancel').addEventListener('click', close);
                            mask.querySelector('.token-close').addEventListener('click', close);
                            mask.addEventListener('click', function(e) { if (e.target === mask) close(); });
                            input.addEventListener('keydown', function(e) {
                                if (e.key === 'Enter') okBtn.click();
                                if (e.key === 'Escape') close();
                            });
                            setTimeout(function() { input.focus(); }, 120);
                        }

                        // 退出授权（清除本机令牌）
                        function signOut() {
                            clearToken();
                            state.token = '';
                            state.user = null;
                            state.canPush = false;
                            try { localStorage.removeItem(OAUTH_VERIFIER_KEY); } catch (e) {}
                            exitInlineEdit();
                            injectButton();
                        }

                        // ---------- 页内 Markdown 编辑器 ----------
                        var inline = null;
                        // 防重入：findFile 是异步的，inline 要等回调才赋值，
                        // 快速连点会在异步窗口期内并发插入多个编辑框。
                        // 用 entering 在「发起读取」的瞬间同步置位，堵住窗口。
                        var entering = false;

                        function enterInlineEdit() {
                            var section = document.querySelector('.markdown-section');
                            if (!section) return;
                            if (inline || entering) return; // 已经在编辑或正在进入
                            entering = true;

                            findFile(routeFiles()).then(function(file) {
                                state.path = file.path;
                                state.sha = file.sha;

                                var wrap = document.createElement('div');
                                wrap.className = 'inline-editor';
                                wrap.innerHTML = '' +
                                    '<div class="inline-editor-bar">' +
                                    '<span class="inline-editor-file"></span>' +
                                    '<span class="inline-editor-who"></span>' +
                                    '<span class="inline-editor-spacer"></span>' +
                                    '<span class="ie-sync-wrap">' +
                                    '<span class="ie-sync-label">同步滚动</span>' +
                                    '<button type="button" class="edit-switch ie-sync on" id="ie-sync" role="switch" aria-checked="true" title="左右滚动同步（点击关闭）"></button>' +
                                    '</span>' +
                                    '<button type="button" class="ie-btn ie-save">保存</button>' +
                                    '<button type="button" class="ie-btn ie-ghost ie-cancel">退出编辑</button>' +
                                    '<span class="inline-editor-status"></span>' +
                                    '</div>' +
                                    '<div class="inline-editor-split">' +
                                    '<textarea class="inline-editor-area" spellcheck="false"></textarea>' +
                                    '<div class="ie-divider" title="拖动调整左右宽度"></div>' +
                                    '<div class="inline-editor-preview markdown-section"></div>' +
                                    '</div>';

                                wrap.querySelector('.inline-editor-file').textContent = file.path;
                                wrap.querySelector('.inline-editor-who').textContent = state.user ? ('@' + (state.user.login || '')) : '';
                                var area = wrap.querySelector('.inline-editor-area');
                                var preview = wrap.querySelector('.inline-editor-preview');
                                area.value = file.text;

                                // 隐藏原正文（不淡化、不模糊），只留编辑器
                                section.classList.add('ie-editing');
                                document.body.classList.add('ie-active');
                                section.insertBefore(wrap, section.firstChild);

                                // ---------- 实时预览：把 Markdown 渲染成 HTML ----------
                                // 预览里的相对图片路径必须按「当前页面所在目录」修正，
                                // 否则 ../logo.svg 这类写法在预览容器里会解析错，显示裂图。
                                function fixPreviewImages() {
                                    var hash = decodeURIComponent(window.location.hash || '');
                                    var dir = '';
                                    if (hash && hash !== '#/' && hash !== '#') {
                                        dir = hash.replace(/^#\//, '').replace(/(\?.*|#.*)/g, '');
                                        if (dir && dir.charAt(dir.length - 1) !== '/') {
                                            dir = dir.replace(/[^\/]*$/, '');
                                        }
                                    }
                                    // pathname 可能是 /index.html 或 /Document/，统一成目录，
                                    // 否则会拼出 /index.htmlzh/... 这种坏路径
                                    var root = window.location.pathname || '/';
                                    if (root.charAt(root.length - 1) !== '/') {
                                        root = root.replace(/\/[^\/]*$/, '/');
                                    }
                                    var base = window.location.origin + root + dir;
                                    var imgs = preview.querySelectorAll('img');
                                    Array.prototype.forEach.call(imgs, function(img) {
                                        var src = img.getAttribute('src');
                                        if (!src) return;
                                        // 绝对地址与站内绝对路径保持原样
                                        if (/^(https?:)?\/\//i.test(src) || src.charAt(0) === '/' ||
                                            src.indexOf('data:') === 0) return;
                                        try {
                                            img.setAttribute('src', new URL(src, base).pathname);
                                        } catch (e) { }
                                    });
                                }

                                function renderPreview() {
                                    var text = area.value;
                                    if (!text.trim()) {
                                        preview.innerHTML = '<div class="ie-preview-empty">左侧输入 Markdown，这里实时预览。</div>';
                                        return;
                                    }
                                    try {
                                        // docsify 全局暴露了 marked，直接用同一套解析器保证效果一致
                                        if (window.marked && typeof window.marked.parse === 'function') {
                                            preview.innerHTML = window.marked.parse(text, { breaks: true });
                                        } else if (typeof window.marked === 'function') {
                                            preview.innerHTML = window.marked(text, { breaks: true });
                                        } else {
                                            // 兜底：极简渲染，至少能看出标题和段落
                                            preview.innerHTML = text
                                                .split(/\n{2,}/)
                                                .map(function(block) {
                                                    var t = escapeHtml(block);
                                                    return '<p>' + t.replace(/\n/g, '<br>') + '</p>';
                                                }).join('');
                                        }
                                        // 渲染完修正图片相对路径
                                        fixPreviewImages();
                                    } catch (e) {
                                        preview.innerHTML = '<div class="ie-preview-empty">预览渲染失败：' + escapeHtml(e.message) + '</div>';
                                    }
                                }

                                var previewTimer = null;
                                function schedulePreview() {
                                    if (previewTimer) clearTimeout(previewTimer);
                                    previewTimer = setTimeout(renderPreview, 120);
                                }
                                area.addEventListener('input', schedulePreview);
                                renderPreview();

                                // ---------- 左右滚动同步（默认开启，可按需关掉） ----------
                                (function setupSyncScroll() {
                                    var toggle = wrap.querySelector('#ie-sync');
                                    var syncing = false;

                                    function apply(src, dst) {
                                        if (!toggle.classList.contains('on') || syncing) return;
                                        var maxSrc = src.scrollHeight - src.clientHeight;
                                        var maxDst = dst.scrollHeight - dst.clientHeight;
                                        if (maxSrc <= 0 || maxDst <= 0) return;
                                        var ratio = src.scrollTop / maxSrc;
                                        syncing = true;
                                        dst.scrollTop = ratio * maxDst;
                                        // 下一帧再解锁，避免互相触发的抖动
                                        requestAnimationFrame(function() { syncing = false; });
                                    }

                                    area.addEventListener('scroll', function() { apply(area, preview); });
                                    preview.addEventListener('scroll', function() { apply(preview, area); });

                                    toggle.addEventListener('click', function() {
                                        var on = toggle.classList.toggle('on');
                                        toggle.setAttribute('aria-checked', on ? 'true' : 'false');
                                        toggle.title = on ? '左右滚动同步（点击关闭）' : '左右滚动不同步（点击开启）';
                                        if (on) apply(area, preview);
                                    });
                                })();

                                // ---------- 拖动中间分隔条，调整左右宽度 ----------
                                (function setupDivider() {
                                    var split = wrap.querySelector('.inline-editor-split');
                                    var divider = wrap.querySelector('.ie-divider');
                                    if (!split || !divider) return;

                                    var dragging = false;

                                    function ratioFromEvent(ev) {
                                        var r = split.getBoundingClientRect();
                                        var x = (ev.touches ? ev.touches[0].clientX : ev.clientX) - r.left;
                                        // 留出上下限，避免某一侧被拖没
                                        var pct = Math.min(0.85, Math.max(0.15, x / r.width));
                                        return pct;
                                    }

                                    function applyRatio(pct) {
                                        // 窄屏是上下布局，不调整列宽
                                        if (window.matchMedia && window.matchMedia('(max-width: 1000px)').matches) return;
                                        var p = (pct * 100).toFixed(2);
                                        var rest = (100 - pct * 100).toFixed(2);
                                        split.style.gridTemplateColumns =
                                            'calc(' + p + '% - 3px) 6px calc(' + rest + '% - 3px)';
                                    }

                                    function onMove(ev) {
                                        if (!dragging) return;
                                        ev.preventDefault();
                                        applyRatio(ratioFromEvent(ev));
                                    }

                                    function onUp() {
                                        if (!dragging) return;
                                        dragging = false;
                                        divider.classList.remove('dragging');
                                        document.body.classList.remove('ie-resizing');
                                        document.removeEventListener('mousemove', onMove);
                                        document.removeEventListener('mouseup', onUp);
                                        document.removeEventListener('touchmove', onMove);
                                        document.removeEventListener('touchend', onUp);
                                        try { localStorage.setItem('docsify-ie-split', split.style.gridTemplateColumns); } catch (e) {}
                                    }

                                    function onDown(ev) {
                                        ev.preventDefault();
                                        dragging = true;
                                        divider.classList.add('dragging');
                                        document.body.classList.add('ie-resizing');
                                        document.addEventListener('mousemove', onMove);
                                        document.addEventListener('mouseup', onUp);
                                        document.addEventListener('touchmove', onMove, { passive: false });
                                        document.addEventListener('touchend', onUp);
                                    }

                                    divider.addEventListener('mousedown', onDown);
                                    divider.addEventListener('touchstart', onDown, { passive: false });
                                    // 双击分隔条恢复 50/50
                                    divider.addEventListener('dblclick', function() {
                                        split.style.gridTemplateColumns = '';
                                        try { localStorage.removeItem('docsify-ie-split'); } catch (e) {}
                                    });

                                    // 记住上次的拖动比例
                                    try {
                                        var saved = localStorage.getItem('docsify-ie-split');
                                        if (saved && !(window.matchMedia && window.matchMedia('(max-width: 1000px)').matches)) {
                                            split.style.gridTemplateColumns = saved;
                                        }
                                    } catch (e) {}
                                })();

                                var statusEl = wrap.querySelector('.inline-editor-status');
                                function say(t, err) {
                                    statusEl.textContent = t || '';
                                    statusEl.style.color = err ? '#e74c3c' : 'var(--theme-color)';
                                }

                                wrap.querySelector('.ie-cancel').addEventListener('click', function() {
                                    if (area.value !== file.text && !confirm('有未保存的修改，确定退出编辑？')) return;
                                    exitInlineEdit();
                                });

                                wrap.querySelector('.ie-save').addEventListener('click', function() {
                                    var btn = this;
                                    var text = area.value;
                                    if (!text.trim()) { say('内容不能为空', true); return; }
                                    if (text === file.text) { say('没有修改'); return; }
                                    btn.disabled = true;
                                    say('正在提交到 GitHub…');
                                    saveFile(state.path, state.sha, text).then(function(res) {
                                        if (res && res.content && res.content.sha) state.sha = res.content.sha;
                                        file.text = text;
                                        btn.disabled = false;
                                        say('✅ 已提交，约 1 分钟后线上生效');
                                    }).catch(function(e) {
                                        btn.disabled = false;
                                        if (e.status === 409) say('文件已被别处修改，请退出后重新编辑', true);
                                        else if (e.status === 401) { clearToken(); say('授权已过期，请重新点「编辑」授权', true); }
                                        else say('提交失败：' + e.message, true);
                                    });
                                });

                                // Esc 退出、Ctrl/Cmd+S 保存
                                area.addEventListener('keydown', function(e) {
                                    if (e.key === 'Escape') { e.preventDefault(); wrap.querySelector('.ie-cancel').click(); }
                                    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') {
                                        e.preventDefault(); wrap.querySelector('.ie-save').click();
                                    }
                                });

                                // Tab 键插入两个空格，不跳出编辑框
                                area.addEventListener('keydown', function(e) {
                                    if (e.key !== 'Tab') return;
                                    e.preventDefault();
                                    var s = area.selectionStart, en = area.selectionEnd;
                                    area.value = area.value.slice(0, s) + '  ' + area.value.slice(en);
                                    area.selectionStart = area.selectionEnd = s + 2;
                                    schedulePreview();
                                });

                                inline = { wrap: wrap, area: area, section: section };
                                entering = false;
                                area.focus();
                                area.setSelectionRange(0, 0);
                                wrap.scrollIntoView({ block: 'start', behavior: 'smooth' });
                            }).catch(function(e) {
                                entering = false;
                                section.classList.remove('ie-editing');
                                alert('读取文件失败：' + e.message);
                            });
                        }

                        function exitInlineEdit() {
                            if (!inline) return;
                            inline.section.classList.remove('ie-editing');
                            document.body.classList.remove('ie-active');
                            inline.wrap.remove();
                            inline = null;
                            entering = false;
                            injectButton();
                        }

                        // 编辑按钮是否显示（窄开关控制），默认关闭
                        var EDIT_UI_KEY = 'docsify-edit-ui';

                        function editUiOn() {
                            try { return localStorage.getItem(EDIT_UI_KEY) === '1'; } catch (e) { return false; }
                        }

                        function setEditUi(on) {
                            try { localStorage.setItem(EDIT_UI_KEY, on ? '1' : '0'); } catch (e) {}
                        }

                        // 编辑区右侧：胶囊开关 + 一排短名称按钮（页内编辑 / 网页编辑 / 在线编辑 / 退出）
                        function injectButton() {
                            var section = document.querySelector('.markdown-section');
                            if (!section) return;
                            var oldTools = document.getElementById('edit-tools');
                            if (oldTools) oldTools.remove();
                            var oldBar = document.getElementById('edit-actions');
                            if (oldBar) oldBar.remove();

                            var authed = !!(state.token && state.canPush);
                            var on = editUiOn();

                            var tools = document.createElement('span');
                            tools.id = 'edit-tools';
                            tools.className = 'edit-tools';

                            // 胶囊开关：控制右边这排编辑按钮是否显示
                            var sw = document.createElement('button');
                            sw.type = 'button';
                            sw.id = 'edit-switch';
                            sw.className = 'edit-switch' + (on ? ' on' : '');
                            sw.setAttribute('role', 'switch');
                            sw.setAttribute('aria-checked', on ? 'true' : 'false');
                            sw.title = on ? '隐藏编辑按钮' : '显示编辑按钮';

                            var bar = document.createElement('span');
                            bar.id = 'edit-actions';
                            bar.className = 'edit-actions';
                            bar.style.display = on ? '' : 'none';

                            sw.addEventListener('click', function() {
                                var next = !sw.classList.contains('on');
                                sw.classList.toggle('on', next);
                                sw.setAttribute('aria-checked', next ? 'true' : 'false');
                                sw.title = next ? '隐藏编辑按钮' : '显示编辑按钮';
                                bar.style.display = next ? '' : 'none';
                                setEditUi(next);
                            });

                            // 顺序：按钮组 → 胶囊开关（开关在「退出」右边）
                            tools.appendChild(bar);
                            tools.appendChild(sw);

                            function mkButton(text, cls, title, handler) {
                                var b = document.createElement('button');
                                b.type = 'button';
                                b.className = 'page-edit-btn' + (cls ? ' ' + cls : '');
                                b.title = title;
                                b.innerHTML = EDIT_ICON + '<span>' + text + '</span>';
                                if (handler) b.addEventListener('click', handler);
                                return b;
                            }

                            // 1. 页内编辑（需要令牌）
                            var inlineBtn = mkButton('页内编辑', authed ? 'authed' : '', authed ? '已授权，直接在本页编辑' : '需先填令牌', onInlineEditClick);
                            bar.appendChild(inlineBtn);

                            // 2. GitHub 网页编辑（免令牌）
                            var webBtn = mkButton('网页编辑', '', '在 GitHub 官方页面编辑', function() {
                                window.open(webEditorUrl(), '_blank', 'noopener');
                            });
                            bar.appendChild(webBtn);

                            // 3. github.dev 在线编辑器（免令牌）
                            var devBtn = mkButton('在线编辑', '', '在 github.dev（浏览器版 VS Code）编辑', function() {
                                window.open(devEditorUrl(), '_blank', 'noopener');
                            });
                            bar.appendChild(devBtn);

                            // 4. 已授权时给一个「退出」
                            if (authed) {
                                var outBtn = document.createElement('button');
                                outBtn.type = 'button';
                                outBtn.className = 'page-edit-btn page-edit-out';
                                outBtn.textContent = '退出';
                                outBtn.title = '退出授权并清除本机令牌';
                                outBtn.addEventListener('click', function() {
                                    if (!confirm('退出授权？会清除本机保存的令牌。')) return;
                                    signOut();
                                });
                                bar.appendChild(outBtn);
                            }

                            // 放在字数统计左边（docsify-count 生成的是一个无 class 的 span）
                            var count = null;
                            var spans = section.querySelectorAll('span');
                            for (var i = 0; i < spans.length; i++) {
                                var txt = (spans[i].textContent || '').trim();
                                if (/^\d+\s*字/.test(txt) || /\|\s*\d+\s*分钟/.test(txt)) {
                                    count = spans[i];
                                    break;
                                }
                            }
                            if (count && count.parentNode) {
                                var box = count.parentNode;
                                box.insertBefore(tools, count);
                                // 让开关 + 按钮组与字数统计同一行、靠右对齐
                                box.style.display = 'flex';
                                box.style.alignItems = 'center';
                                box.style.justifyContent = 'flex-end';
                                box.style.gap = '10px';
                                box.style.flexWrap = 'wrap';
                            } else {
                                // 兜底：吸附到正文右上角
                                tools.style.position = 'absolute';
                                tools.style.top = '18px';
                                tools.style.right = '0';
                                section.style.position = 'relative';
                                section.appendChild(tools);
                            }
                        }

                        hook.doneEach(function() {
                            setTimeout(injectButton, 120);
                            setTimeout(injectButton, 600);
                        });

                        // 恢复登录态：token 存在 localStorage 里，关掉浏览器也还在，
                        // 下次点「编辑」就不用再授权，直接进页内编辑器。
                        try {
                            var saved = loadToken();
                            var savedBranch = sessionStorage.getItem(BRANCH_KEY);
                            if (savedBranch) BRANCH = savedBranch;
                            if (saved) {
                                state.token = saved;
                                verifyToken(saved).then(function() {
                                    // 刷新按钮提示，变成“已授权，直接编辑”
                                    setTimeout(injectButton, 100);
                                }).catch(function() {
                                    // token 失效（被撤销/过期）：清掉，下次重新授权
                                    clearToken();
                                    state.token = '';
                                    state.canPush = false;
                                });
                            }
                        } catch (e) {}

                        // 从授权页跳回来的授权码：直接进入页内编辑
                        setTimeout(consumePendingCode, 600);
                    });

})();
