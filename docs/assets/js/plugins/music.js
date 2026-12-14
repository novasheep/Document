/* ============================================================
 *  Document · 插件：music
 * ============================================================
 *  功能开关：features.config.js 里的 `music`
 *  由 core/bootstrap.js 统一注册，关闭时本文件不会被加载。
 * ============================================================ */

(function () {
    'use strict';

    if (!window.Document) {
        console.warn('[Document] bootstrap.js 未加载，跳过插件：music');
        return;
    }

    Document.register('music', 'music',                     function(hook) {
                        var PLAYER_ID = 'site-music-player';
                        // 音乐接口地址来自 config/services.config.js，
                        // 留空则只播放本地歌单（assets/music/local.json）。
                        var NCM_API = Document.services.music.api || '';
                        // 换 key 让旧缓存失效，直接吃新的本地歌单
                        var LIST_KEY = 'docsify-music-list-v4';
                        var ap = null;
                        var accountVersion = 0;
                        var playRequest = 0;
                        var pendingTracks = new Set();
                        var searchTimer = null;
                        var favOpen = false;   // 收藏面板是否展开
                        var myOpen = false;    // 我的歌单面板是否展开

                        // 播放列表落地到 localStorage：刷新/换页后仍然是上次那一份
                        function savedList() {
                            try {
                                var v = JSON.parse(localStorage.getItem(LIST_KEY) || 'null');
                                if (Array.isArray(v) && v.length) {
                                    // APlayer 1.10 用的是 url 字段，这里兼容老数据里的 src
                                    return v.map(function(a) {
                                        return {
                                            name: a.name,
                                            artist: a.artist,
                                            id: a.id,
                                            url: a.url || a.src,
                                            cover: a.cover,
                                            theme: a.theme
                                        };
                                    }).filter(function(a) { return !!a.url; });
                                }
                            } catch (e) {}
                            return null;
                        }

                        function saveList() {
                            if (!ap || !ap.list || !Array.isArray(ap.list.audios)) return;
                            try {
                                localStorage.setItem(LIST_KEY, JSON.stringify(ap.list.audios.map(function(a) {
                                    return { id: a.id, name: a.name, artist: a.artist, url: a.url, cover: a.cover, theme: a.theme };
                                })));
                            } catch (e) {}
                        }

                        // 给播放列表每一行挂一个“移除”按钮（APlayer 没有内置的删除 UI）。
                        // 关键点：APlayer 在列表容器上绑了 click，点 li 内任何位置都会「切歌并播放」。
                        // 所以把监听挂到 document 上、并在【捕获阶段】拦截，比挂在 ol 上更可靠——
                        // 即使 APlayer 重建了列表 DOM，监听依然有效，不会出现“点 × 变成播放”。
                        var listClickBound = false;
                        var removing = false;

                        function bindListRemove() {
                            if (listClickBound) return;
                            listClickBound = true;
                            document.addEventListener('click', function(ev) {
                                var t = ev.target;
                                var btn = t && t.closest ? t.closest('#music-aplayer .music-remove') : null;
                                if (!btn) return;
                                // 捕获阶段直接掐断，APlayer 的切歌逻辑完全收不到这次点击
                                ev.preventDefault();
                                ev.stopPropagation();
                                ev.stopImmediatePropagation();
                                removeTrack(btn);
                            }, true);
                            // 触摸设备：阻止 300ms 后的模拟 click 触发切歌
                            document.addEventListener('touchend', function(ev) {
                                var t = ev.target;
                                var btn = t && t.closest ? t.closest('#music-aplayer .music-remove') : null;
                                if (!btn) return;
                                ev.preventDefault();
                                ev.stopPropagation();
                                ev.stopImmediatePropagation();
                                removeTrack(btn);
                            }, true);
                        }

                        function decorateList() {
                            bindListRemove();
                            var ol = document.querySelector('#music-aplayer .aplayer-list ol');
                            if (!ol) return;

                            Array.prototype.slice.call(ol.children).forEach(function(li) {
                                if (!li || li.nodeType !== 1) return;
                                // 为 APlayer 自己重建的行补按钮
                                if (!li.querySelector('.music-remove')) {
                                    var btn = document.createElement('button');
                                    btn.type = 'button';
                                    btn.className = 'music-remove';
                                    btn.title = '从列表移除';
                                    btn.setAttribute('aria-label', '从列表移除');
                                    btn.textContent = '×';
                                    li.appendChild(btn);
                                }
                                // 用 data 属性记录真实索引，避免 DOM 顺序与 audios 顺序不同步
                                var idx = Array.prototype.indexOf.call(ol.children, li);
                                var b = li.querySelector('.music-remove');
                                if (b) b.setAttribute('data-index', String(idx));
                            });
                        }

                        // 歌单只剩 0~1 首时：显示「恢复默认歌单」文字按钮
                        //   0 首 → 藏起播放器，提示「暂无歌曲」
                        //   1 首 → 播放器保留，提示「列表只剩一首」
                        //
                        // 注意：没有本地歌单时初始化会塞一个 { name:'暂无曲目', url:'' }
                        // 的占位曲目，它的 length 是 1，但并不是真歌。所以这里按
                        // 「有效曲目数」（url 非空）判断，否则空列表会被误报成
                        // 「列表只剩一首」。
                        function realTrackCount() {
                            if (!ap || !ap.list || !ap.list.audios) return 0;
                            return ap.list.audios.filter(function (t) {
                                return t && String(t.url || '').trim() !== '';
                            }).length;
                        }

                        function syncEmptyState() {
                            var bar = document.getElementById('music-empty');
                            var holder = document.getElementById('music-aplayer');
                            var label = document.getElementById('music-empty-text');
                            var restore = document.getElementById('music-restore');
                            var n = realTrackCount();

                            if (bar) bar.style.display = n <= 1 ? 'flex' : 'none';
                            if (holder) holder.style.display = n === 0 ? 'none' : '';
                            if (label) {
                                label.textContent = n === 0 ? '暂无歌曲' : '列表只剩一首';
                            }
                            // 没有有效歌曲时，「恢复默认歌单」没有东西可恢复
                            // （默认列表本身也是空的），藏起来免得点了没反应。
                            if (restore) {
                                var hasDefaults = (window.__musicDefaults || []).some(function (t) {
                                    return t && String(t.url || '').trim() !== '';
                                });
                                restore.style.display = (n === 0 && !hasDefaults) ? 'none' : '';
                            }
                        }

                        // 恢复默认歌单：用启动时拿到的本地曲目重建列表
                        function restoreDefaultList() {
                            var list = (window.__musicDefaults || []).slice();
                            if (!list.length) {
                                notice('没有可恢复的默认歌单');
                                return;
                            }
                            if (!ap) return;
                            try {
                                ap.list.clear();
                                ap.list.add(list);
                                ap.list.switch(0);
                            } catch (e) {
                                notice('恢复失败：' + e.message);
                                return;
                            }
                            saveList();
                            syncEmptyState();
                            setTimeout(decorateList, 60);
                            notice('已恢复默认歌单');
                        }

                        function removeTrack(btn) {
                            if (!ap || removing) return;
                            var ol = document.querySelector('#music-aplayer .aplayer-list ol');
                            if (!ol) return;

                            // 优先用记录的索引，其次按 DOM 位置反推
                            var idx = parseInt(btn.getAttribute('data-index'), 10);
                            if (isNaN(idx) || idx < 0 || idx >= ap.list.audios.length) {
                                var li = btn.closest('li');
                                idx = Array.prototype.indexOf.call(ol.children, li);
                            }
                            if (idx < 0 || idx >= ap.list.audios.length) return;

                            removing = true;
                            var current = ap.list.index;

                            // 最后一首：直接清空整个列表，露出「恢复默认歌单」
                            if (ap.list.audios.length <= 1) {
                                try { ap.pause(); } catch (e) {}
                                try { ap.list.clear(); } catch (e) {}
                                try { localStorage.removeItem(LIST_KEY); } catch (e) {}
                                removing = false;
                                syncEmptyState();
                                return;
                            }

                            try {
                                ap.list.remove(idx);
                                // 删掉正在播的那首时，让播放器落到合法索引，避免串位/停摆
                                if (idx < current) {
                                    ap.list.switch(current - 1);
                                } else if (idx === current) {
                                    ap.list.switch(Math.min(idx, ap.list.audios.length - 1));
                                }
                            } catch (e) {
                                // APlayer 内部偶尔会在列表只剩一首时抛错，这里兜住不影响使用
                            }
                            saveList();
                            setTimeout(function() {
                                removing = false;
                                decorateList();
                                syncEmptyState();
                            }, 120);
                        }

                        // 结果栏左侧的单行轻提示：同时只存在一条，新的直接覆盖旧的
                        var noticeTimer = null;

                        function hideNotice() {
                            var box = document.getElementById('music-notice');
                            if (box) box.style.display = 'none';
                            if (noticeTimer) {
                                clearTimeout(noticeTimer);
                                noticeTimer = null;
                            }
                        }

                        function notice(text) {
                            var box = document.getElementById('music-notice');
                            var txt = document.getElementById('music-notice-text');
                            if (!box || !txt) return;

                            // 覆盖式：先把上一条彻底撤掉，再显示新的
                            hideNotice();
                            txt.textContent = text || '';
                            txt.title = text || '';
                            box.style.display = 'flex';

                            noticeTimer = setTimeout(hideNotice, 4200);
                        }

                        function isBlogRoute() {
                            var hash = window.location.hash || '#/';
                            return /^#\/(blog|en\/blog)(\/|$)/.test(hash);
                        }

                        function wrap() {
                            var box = document.getElementById(PLAYER_ID);
                            if (!box) {
                                box = document.createElement('div');
                                box.id = PLAYER_ID;
                                box.className = 'music-wrap';
                                document.body.appendChild(box);
                            }
                            return box;
                        }

                        // 搜索：网易云搜索 API（有 CORS），再取播放直链。
                        // 单次最多 100 条（接口上限），配合 offset 可以一直翻，尽量多拿。
                        // type=1 搜单曲，type=1000 搜歌单。
                        var SEARCH_PAGE = 100;

                        function search(q, offset, limit, type) {
                            if (!q || !q.trim()) return Promise.resolve([]);
                            var off = offset || 0;
                            var lim = limit || SEARCH_PAGE;
                            var t = type || 1;
                            return fetch(NCM_API + '/search?keywords=' + encodeURIComponent(q) +
                                    '&limit=' + lim + '&offset=' + off + '&type=' + t)
                                .then(function(r) { return r.ok ? r.json() : null; })
                                .then(function(j) {
                                    if (!j || !j.result) return [];
                                    if (t === 1000) {
                                        // 歌单结果：统一成 { id, name, coverImgUrl, trackCount, creator }
                                        return (j.result.playlists || []).filter(function(p) {
                                            return p && p.id;
                                        }).map(function(p) {
                                            return {
                                                id: p.id,
                                                name: p.name || '未命名歌单',
                                                coverImgUrl: p.coverImgUrl || (p.cover && p.cover.img1v1Url) || '',
                                                trackCount: p.trackCount || 0,
                                                playCount: p.playCount || 0,
                                                creator: (p.creator && p.creator.nickname) || ''
                                            };
                                        });
                                    }
                                    return (j.result.songs || []).filter(function(s) { return s && s.id; });
                                })
                                .catch(function() { return []; });
                        }

                        // 搜歌单（带分页）
                        function searchPlaylists(q, offset, limit) {
                            return search(q, offset, limit, 1000);
                        }

                        // ---------- 会员歌曲：用你自己的网易云登录态（Cookie）解锁 ----------
                        // 说明：原版 VIP 曲目没有任何公开接口能合法拿到直链，唯一合规的做法
                        // 是用「你本人」已付费的会员账号——把 MUSIC_U cookie 填进来即可。
                        // cookie 只存在本标签页 sessionStorage（或你勾选记住时存 localStorage），
                        // 不上传、不进仓库；清空即失效。
                        var COOKIE_KEY = 'docsify-ncm-cookie';

                        function getCookie() {
                            try {
                                return sessionStorage.getItem(COOKIE_KEY) || localStorage.getItem(COOKIE_KEY) || '';
                            } catch (e) { return ''; }
                        }

                        // 网易云这些接口要求 cookie 参数是「MUSIC_U=值」的完整形式，
                        // 只给裸值会被当成未登录。这里统一补齐前缀，兼容历史存下的裸值。
                        function normalizeCookie(raw) {
                            var v = String(raw || '').trim();
                            if (!v) return '';
                            // 允许整段粘贴：cookie: a=1; MUSIC_U=xxx; b=2
                            v = v.replace(/^cookie\s*:\s*/i, '');
                            var m = /(?:^|[;\s])MUSIC_U\s*=\s*([^;\s]+)/i.exec(v);
                            if (m) return 'MUSIC_U=' + m[1];
                            // 裸值：去掉可能带的引号和分号
                            v = v.replace(/^["']|["']$/g, '').replace(/[;\s]+$/, '');
                            return !v || /[;\s]/.test(v) || /^MUSIC_U=/i.test(v) ? '' : 'MUSIC_U=' + v;
                        }

                        // 请求里真正用的 cookie 参数
                        function cookieHeader() {
                            return normalizeCookie(getCookie());
                        }

                        // 是否已经填了 cookie（不代表一定有效）
                        function hasCookie() {
                            return !!normalizeCookie(getCookie());
                        }

                        // ---------- 带登录态的网易云数据（账号 / 歌单 / 我喜欢的音乐） ----------
                        // 说明：这些接口必须在请求里带 cookie（query 参数），由配置的网易云 API 代理处理。
                        // 注意：不设任何「兜底 uid」——未登录就只提示登录，
                        // 绝不把某个特定账号的歌单展示给其他访客。

                        function ncmGet(path, credential) {
                            var ck = credential === undefined ? cookieHeader() : credential;
                            var sep = path.indexOf('?') >= 0 ? '&' : '?';
                            var url = NCM_API + path + (ck ? sep + 'cookie=' + encodeURIComponent(ck) : '');
                            return fetch(url, { cache: 'no-store', signal: AbortSignal.timeout(12000) })
                                .then(function(r) { return r.ok ? r.json() : null; })
                                .catch(function() { return null; });
                        }

                        // 用 cookie 换到自己的账号信息（拿到 uid）
                        async function fetchAccount(credential) {
                            var saved = credential || cookieHeader();
                            if (!saved) return null;
                            for (var path of ['/user/account', '/login/status']) {
                                var result = await ncmGet(path + '?timestamp=' + Date.now(), saved);
                                var data = result && (result.data || result);
                                if (data && data.profile && data.profile.userId) return data.profile;
                            }
                            return null;
                        }

                        // 我的歌单（含「我喜欢的音乐」，需要 cookie；cookie 无效时只能拿到公开的）
                        function fetchUserPlaylists(uid) {
                            return ncmGet('/user/playlist?uid=' + encodeURIComponent(uid) + '&limit=1000')
                                .then(function(j) {
                                    return (j && j.playlist) || [];
                                });
                        }

                        // 按 UID 取用户公开信息（昵称、头像）——不需要登录
                        function fetchUserProfile(uid) {
                            return ncmGet('/user/detail?uid=' + encodeURIComponent(uid), '').then(function(j) {
                                var p = j && j.profile;
                                if (p && p.userId) {
                                    return {
                                        userId: p.userId,
                                        nickname: p.nickname || String(p.userId),
                                        avatarUrl: p.avatarUrl || ''
                                    };
                                }
                                return null;
                            });
                        }

                        // 我喜欢的音乐里的歌曲 id 列表
                        function fetchLikedIds(uid) {
                            return ncmGet('/likelist?uid=' + encodeURIComponent(uid)).then(function(j) {
                                return (j && Array.isArray(j.ids)) ? j.ids : [];
                            });
                        }

                        // 歌单详情里的全部歌曲 id（tracks 只给前几首，必须用 trackIds）
                        function fetchPlaylistTrackIds(pid) {
                            return ncmGet('/playlist/detail?id=' + encodeURIComponent(pid)).then(function(j) {
                                var pl = j && j.playlist;
                                if (!pl) return [];
                                if (Array.isArray(pl.trackIds) && pl.trackIds.length) {
                                    return pl.trackIds.map(function(t) { return t.id; });
                                }
                                return (pl.tracks || []).map(function(t) { return t.id; });
                            });
                        }

                        // 批量取歌曲详情（一次 200 首，分批请求）
                        function fetchSongDetails(ids) {
                            if (!ids || !ids.length) return Promise.resolve([]);
                            var chunks = [];
                            for (var i = 0; i < ids.length; i += 200) chunks.push(ids.slice(i, i + 200));
                            return chunks.reduce(function(chain, chunk) {
                                return chain.then(function(acc) {
                                    return ncmGet('/song/detail?ids=' + chunk.join(',')).then(function(j) {
                                        var songs = (j && j.songs) || [];
                                        return acc.concat(songs.map(normSong));
                                    });
                                });
                            }, Promise.resolve([]));
                        }

                        // 把各种接口返回的歌曲对象统一成 renderResults 用的结构
                        function normSong(s) {
                            if (!s) return null;
                            var artists = s.ar || s.artists || [];
                            if (!artists.length && s.album && s.album.artist) artists = [s.album.artist];
                            var al = s.al || s.album || null;
                            return {
                                id: s.id,
                                name: s.name || s.mainTitle || '未知曲目',
                                artists: artists.map(function(a) { return { name: (a && a.name) || '' }; }),
                                album: al ? { picUrl: al.picUrl || al.pic || '' } : null,
                                dt: s.dt || s.duration || 0
                            };
                        }

                        // 带 cookie 请求高音质直链；失败再退回普通接口
                        function trackUrlWithCookie(id) {
                            var ck = cookieHeader();
                            if (!ck) return Promise.resolve('');
                            var levels = ['exhigh', 'standard'];
                            var i = 0;
                            function next() {
                                if (i >= levels.length) return Promise.resolve('');
                                var level = levels[i++];
                                var u = NCM_API + '/song/url/v1?id=' + encodeURIComponent(id) +
                                    '&level=' + level + '&cookie=' + encodeURIComponent(ck);
                                return fetch(u)
                                    .then(function(r) { return r.ok ? r.json() : null; })
                                    .then(function(j) {
                                        var d = j && j.data && j.data[0];
                                        if (d && d.url) return String(d.url).replace(/^http:\/\//i, 'https://');
                                        return next();
                                    })
                                    .catch(next);
                            }
                            return next();
                        }

                        // 取真实播放直链（返回 http 时转 https，否则浏览器会拦截）
                        function trackUrl(id) {
                            return fetch(NCM_API + '/song/url?id=' + encodeURIComponent(id))
                                .then(function(r) { return r.ok ? r.json() : null; })
                                .then(function(j) {
                                    var d = j && j.data && j.data[0];
                                    if (!d || !d.url) return '';
                                    return String(d.url).replace(/^http:\/\//i, 'https://');
                                })
                                .catch(function() { return ''; });
                        }

                        function coverUrl(item) {
                            var al = item && (item.album || item.al);
                            if (!al) return '';
                            var pic = al.picUrl || al.pic;
                            if (!/^https?:\/\//i.test(pic)) return '';
                            return pic ? String(pic).replace(/^http:\/\//i, 'https://') : '';
                        }

                        // 网易云“外链”地址：无需登录就能拿到普通码率的直链，
                        // 覆盖范围比 /song/url 广（很多翻唱/免费版本走这里才拿得到）。
                        function outerUrl(id) {
                            return 'https://music.163.com/song/media/outer/url?id=' + encodeURIComponent(id) + '.mp3';
                        }

                        // 用一个临时 <audio> 探测地址能否真正播放：
                        // 媒体元素不受 CORS 限制，能加载出元数据就说明可以播。
                        function probeAudio(url) {
                            return new Promise(function(resolve) {
                                var el = document.createElement('audio');
                                var done = false;
                                var timer = setTimeout(function() { finish(false); }, 6000);
                                function finish(ok) {
                                    if (done) return;
                                    done = true;
                                    clearTimeout(timer);
                                    el.onloadedmetadata = el.oncanplay = el.onerror = null;
                                    try { el.removeAttribute('src'); el.load(); } catch (e) {}
                                    resolve(ok);
                                }
                                el.preload = 'metadata';
                                el.onloadedmetadata = function() { finish(true); };
                                el.oncanplay = function() { finish(true); };
                                el.onerror = function() { finish(false); };
                                try {
                                    el.src = url;
                                    el.load();
                                } catch (e) {
                                    finish(false);
                                }
                            });
                        }

                        // 给一首歌找出真正能播的地址，按优先级依次尝试：
                        //   1. 如果用���填了网易云 Cookie（本人会员），先走高音质接口——原版 VIP 也能播
                        //   2. 普通 /song/url 接口
                        //   3. 官方外链（翻唱 / 免费版本）
                        function resolvePlayable(t) {
                            return trackUrlWithCookie(t.id).then(function(url) {
                                if (url) {
                                    return probeAudio(url).then(function(ok) { return ok ? url : fallback(); });
                                }
                                return fallback();
                            });

                            function fallback() {
                                return trackUrl(t.id).then(function(url) {
                                    if (!url) return tryOuter();
                                    return probeAudio(url).then(function(ok) {
                                        return ok ? url : tryOuter();
                                    });
                                });
                            }

                            function tryOuter() {
                                var o = outerUrl(t.id);
                                return probeAudio(o).then(function(ok) { return ok ? o : ''; });
                            }
                        }

                        // 归一化歌名，用于判断“是不是同一首歌”：去掉括号注释、空格、标点
                        function normName(name) {
                            return String(name || '')
                                .replace(/[（(].*?[)）]/g, '')      // (Live) (Cover xxx)
                                .replace(/[【\[].*?[\]】]/g, '')
                                .replace(/[\s\-_·・.,，。!！?？:：'"“”‘’/\\|]/g, '')
                                .toLowerCase();
                        }

                        function escapeHtml(s) {
                            return String(s == null ? '' : s).replace(/[&<>"']/g, function(c) {
                                return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
                            });
                        }

                        // 批量取播放直链（song/url 支持逗号分隔 id），一次最多 100 首
                        function batchTrackUrls(ids) {
                            var ck = cookieHeader();
                            var map = {};
                            var chunks = [];
                            for (var i = 0; i < ids.length; i += 100) chunks.push(ids.slice(i, i + 100));
                            return chunks.reduce(function(chain, chunk) {
                                return chain.then(function() {
                                    var u = NCM_API + '/song/url?id=' + chunk.join(',') +
                                        (ck ? '&cookie=' + encodeURIComponent(ck) : '');
                                    return fetch(u)
                                        .then(function(r) { return r.ok ? r.json() : null; })
                                        .then(function(j) {
                                            ((j && j.data) || []).forEach(function(d) {
                                                if (d && d.id && d.url) {
                                                    map[d.id] = String(d.url).replace(/^http:\/\//i, 'https://');
                                                }
                                            });
                                        })
                                        .catch(function() {});
                                });
                            }, Promise.resolve()).then(function() { return map; });
                        }

                        var trackIcons = {
                            play: '<path fill="currentColor" stroke="currentColor" stroke-width="2" stroke-linejoin="round" d="M7 5v14l12-7z"/>',
                            pause: '<path stroke="currentColor" stroke-width="4" stroke-linecap="round" d="M8 6v12M16 6v12"/>',
                            queue: '<path stroke="currentColor" stroke-width="1.8" stroke-linecap="round" d="M3 6h15M3 11h9M3 16h7m8-4v8m-4-4h8"/>',
                            added: '<path stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" d="m5 12 5 5L20 7"/>',
                            loading: '<circle cx="12" cy="12" r="8" stroke="currentColor" stroke-width="2" stroke-dasharray="35 16"/>',
                            prev: '<path fill="currentColor" d="M5 5h2v14H5zm14 0v14L8 12z"/>',
                            next: '<path fill="currentColor" d="M17 5h2v14h-2zM5 5v14l11-7z"/>'
                        };

                        function setTrackIcon(button, icon, label) {
                            if (button.dataset.icon === icon) return;
                            button.dataset.icon = icon;
                            button.title = label;
                            button.setAttribute('aria-label', label);
                            button.querySelector('svg').innerHTML = trackIcons[icon];
                        }

                        function trackButton(className) {
                            var button = document.createElement('button');
                            button.type = 'button';
                            button.className = className;
                            button.innerHTML = '<svg viewBox="0 0 24 24" fill="none" aria-hidden="true"></svg>';
                            return button;
                        }

                        function syncTracks() {
                            if (!ap) return;
                            var audios = ap.list.audios;
                            var queued = new Set(audios.filter(function(song) { return song.id; }).map(function(song) { return String(song.id); }));
                            var current = audios[ap.list.index];
                            var playing = current && !ap.audio.paused;
                            var toggle = document.querySelector('#music-panel .toggle-track');
                            if (toggle) setTrackIcon(toggle, playing ? 'pause' : 'play', playing ? '暂停' : '播放');
                            document.querySelectorAll('#music-results .song-row').forEach(function(row) {
                                var id = row.dataset.track;
                                var active = !!current && String(current.id) === id;
                                var pending = pendingTracks.has(id);
                                var play = row.querySelector('.song-play');
                                var queue = row.querySelector('.song-queue');
                                row.classList.toggle('current', active);
                                play.disabled = pending;
                                queue.disabled = pending || queued.has(id);
                                var action = pending ? 'loading' : active && playing ? 'pause' : 'play';
                                var title = row.querySelector('.music-result-title').textContent;
                                setTrackIcon(play, action, (pending ? '加载中 ' : active && playing ? '暂停 ' : '播放 ') + title);
                                setTrackIcon(queue, queued.has(id) ? 'added' : 'queue', (queued.has(id) ? '已在队列 ' : '加入队列 ') + title);
                            });
                        }

                        async function selectTrack(track, list, enqueue) {
                            if (!ap) return notice('播放器正在加载');
                            var id = String(track.id);
                            if (pendingTracks.has(id)) return;
                            var request = enqueue ? null : ++playRequest;
                            var version = accountVersion;
                            function indexOfTrack() {
                                return ap.list.audios.findIndex(function(song) { return String(song.id) === id; });
                            }
                            var index = indexOfTrack();
                            if (index >= 0) {
                                if (enqueue) return;
                                if (index === ap.list.index) ap.toggle();
                                else {
                                    ap.list.switch(index);
                                    ap.play();
                                }
                                return;
                            }
                            pendingTracks.add(id);
                            syncTracks();
                            try {
                                var alternatives = list.filter(function(song) {
                                    return song.id !== track.id && normName(song.name) === normName(track.name);
                                });
                                for (var candidate of [track].concat(alternatives.slice(0, 3))) {
                                    var url = await resolvePlayable(candidate).catch(function() { return ''; });
                                    if (!ap || version !== accountVersion || (!enqueue && request !== playRequest)) return;
                                    if (!url) continue;
                                    if (indexOfTrack() < 0) {
                                        ap.list.add([{
                                            id: track.id,
                                            name: candidate.name || '未知曲目',
                                            artist: (candidate.artists || candidate.ar || []).map(function(a) { return a.name; }).join('/'),
                                            url: url,
                                            cover: coverUrl(candidate)
                                        }]);
                                    }
                                    if (enqueue) notice('已加入队列 · ' + candidate.name);
                                    else {
                                        ap.list.switch(indexOfTrack());
                                        ap.play();
                                    }
                                    return;
                                }
                                notice('「' + track.name + '」暂无可用音源');
                            } finally {
                                pendingTracks.delete(id);
                                syncTracks();
                            }
                        }

                        function renderResults(list, more) {
                            var box = document.getElementById('music-results');
                            if (!box) return;
                            box.classList.remove('grid');
                            if (!list.length) {
                                box.innerHTML = '<div class="music-noresult">没有找到歌曲，换个关键词试试</div>';
                                return;
                            }
                            var keepTop = box.scrollTop;
                            box.innerHTML = '';
                            list.forEach(function(t, index) {
                                var row = document.createElement('div');
                                row.className = 'music-result song-row';
                                var art = document.createElement('span');
                                art.className = 'song-art';
                                art.textContent = String(index + 1).padStart(2, '0');
                                var cov = coverUrl(t);
                                if (cov) {
                                    var cover = new Image();
                                    cover.alt = '';
                                    cover.loading = 'lazy';
                                    cover.onerror = function() { cover.remove(); };
                                    cover.src = cov;
                                    art.appendChild(cover);
                                }

                                var meta = document.createElement('span');
                                meta.className = 'music-result-meta';
                                var name = document.createElement('span');
                                name.className = 'music-result-title';
                                name.textContent = t.name || '未知曲目';
                                var artist = document.createElement('span');
                                artist.className = 'music-result-artist';
                                var singers = (t.artists || t.ar || []).map(function(a) { return a.name; }).join(' / ');
                                var album = t.album || t.al || {};
                                artist.textContent = [singers || '未知歌手', album.name].filter(Boolean).join(' · ');
                                meta.title = name.textContent + ' — ' + artist.textContent;
                                meta.appendChild(name);
                                meta.appendChild(artist);

                                row.dataset.track = String(t.id);
                                var play = trackButton('song-play');
                                var queue = trackButton('song-queue');
                                play.addEventListener('click', function() { selectTrack(t, list, false); });
                                queue.addEventListener('click', function() { selectTrack(t, list, true); });
                                play.prepend(art, meta);
                                var seconds = Math.floor((t.duration || t.dt || 0) / 1000);
                                if (seconds > 0) {
                                    var duration = document.createElement('span');
                                    duration.className = 'song-time';
                                    duration.textContent = Math.floor(seconds / 60) + ':' + String(seconds % 60).padStart(2, '0');
                                    play.insertBefore(duration, play.lastChild);
                                }
                                row.append(play, queue);
                                box.appendChild(row);
                            });
                            syncTracks();
                            // 加载更多由滚动哨兵负责（见 attachScrollSentinel），
                            // 这里不再插入按钮，避免两套机制并存。
                            box.scrollTop = keepTop;
                        }

                        // 渲染结果区标题栏：数量 + 清空
                        var searchState;
                        var lastHeadText = '';
                        var lastHeadClear = false;
                        function setResultsHead(text, showClear) {
                            var head = document.getElementById('music-results-head');
                            if (!head) return;
                            lastHeadText = text || '';
                            lastHeadClear = !!showClear;
                            head.style.display = text ? 'flex' : 'none';
                            head.querySelector('.music-results-count').textContent = text || '';
                            head.querySelector('.music-results-clear').style.display = showClear ? '' : 'none';
                        }

                        function clearResults() {
                            searchState = { q: '', offset: 0, all: [], loading: false, done: true };
                            if (ap) ap.list.show();
                            var box = document.getElementById('music-results');
                            if (box) {
                                box.innerHTML = '';
                                box.classList.remove('grid');
                                box.scrollTop = 0;
                            }
                            hideNotice();
                            setResultsHead('', false);
                            favOpen = false;
                            myOpen = false;
                            var fav = document.getElementById('music-fav-btn');
                            if (fav) fav.classList.remove('active');
                            var my = document.getElementById('music-my-btn');
                            if (my) my.classList.remove('active');
                            var vt = document.getElementById('music-view-toggle');
                            if (vt) vt.style.display = 'none';
                            var la = document.getElementById('music-list-actions');
                            if (la) la.style.display = 'none';
                        }

                        function build() {
                            if (document.getElementById(PLAYER_ID) && ap) return;
                            // 防止空列表等情况下二次 build 造成监听重复绑定（收藏按钮会点一次触发两次）
                            if (document.getElementById(PLAYER_ID) && document.getElementById(PLAYER_ID).__bound) return;
                            var box = wrap();
                            box.__bound = true;
                            box.innerHTML = '' +
                                '<button type="button" class="music-toggle" id="music-toggle" aria-label="音乐播放器" aria-expanded="false" aria-controls="music-panel">' +
                                '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M4 10v4m4-8v12m4-15v18m4-14v10m4-7v4"/></svg>' +
                                '</button>' +
                                '<div class="music-panel" id="music-panel" role="region" aria-label="音乐播放器" inert>' +
                                '<div class="music-panel-head">' +
                                '<span class="music-panel-title"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="3"/><path d="M5 12a7 7 0 0 1 7-7m7 7a7 7 0 0 1-7 7"/></svg>随心听</span>' +
                                '<span class="music-head-tools">' +
                                '<button class="music-settings-btn" id="music-settings-btn" type="button" title="设置" aria-label="设置">' +
                                '<svg viewBox="0 0 24 24" stroke="currentColor" fill="none" stroke-width="1.8" stroke-linecap="round"><path d="M3 7h4m6 0h8M3 17h8m6 0h4"/><circle cx="10" cy="7" r="3"/><circle cx="14" cy="17" r="3"/></svg>' +
                                '</button>' +
                                '<button class="music-vip-btn" id="music-vip-btn" type="button" aria-label="网易云音乐账号" aria-controls="music-vip-pane" aria-expanded="false">' +
                                '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true">' +
                                '<circle cx="12" cy="8" r="4"/><path d="M4.5 20a7.8 6 0 0 1 15 0"/></svg></button>' +
                                '<button class="music-panel-close" id="music-close" type="button" aria-label="收起"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="m6 9 6 6 6-6"/></svg></button>' +
                                '</span>' +
                                '</div>' +
                                '<div class="music-vip-pane" id="music-vip-pane" hidden>' +
                                '<div class="music-account" id="music-account" hidden>' +
                                '<div><strong id="music-account-name"></strong><small id="music-account-source"></small></div>' +
                                '<button type="button" class="vip-logout" id="music-vip-clear">退出本站</button>' +
                                '</div>' +
                                '<div class="vip-tabs">' +
                                '<button type="button" class="vip-tab active" id="vip-tab-qr">官方扫码</button>' +
                                '<button type="button" class="vip-tab" id="vip-tab-uid">用户 ID</button>' +
                                '<button type="button" class="vip-tab" id="vip-tab-cookie">Cookie</button>' +
                                '</div>' +
                                '<div id="vip-qr-pane">' +
                                '<div class="official-login-links">' +
                                '<a id="official-login" href="https://music.163.com/login" target="_blank" rel="noopener noreferrer"><span id="official-login-label">去官网扫码</span>' +
                                '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M6 18 18 6M7 6h11v11"/></svg></a>' +
                                '<a href="https://music.163.com/#/my/" target="_blank" rel="noopener noreferrer">我的音乐 ↗</a>' +
                                '</div>' +
                                '<p class="qr-guide">扫码登录仅在网易云官网生效。</p>' +
                                '</div>' +
                                // 用用户 ID 读取公开歌单（不需要登录，看不到私密歌单和会员曲目）
                                '<div class="vip-uid" id="vip-uid-pane" style="display:none;">' +
                                '<p class="music-vip-tip" id="vip-uid-help">两种用法：① 填用户 ID 或<a href="https://music.163.com/" target="_blank" rel="noopener noreferrer">个人主页</a>链接，列出该用户的公开歌单；' +
                                '② 直接粘贴歌单链接（形如 <code>…/playlist?id=数字</code>）或纯数字歌单 ID，直接打开这个歌单。</p>' +
                                '<div class="music-vip-row">' +
                                '<input type="text" id="vip-uid-input" aria-describedby="vip-uid-help" placeholder="用户 ID / 个人主页链接 / 歌单链接" aria-label="用户 ID、个人主页链接或歌单链接" autocomplete="off">' +
                                '<button type="button" id="vip-uid-save">使用 ID</button>' +
                                '</div>' +
                                '<p class="vip-uid-hint" id="vip-uid-hint"></p>' +
                                '</div>' +
                                // 粘贴 cookie
                                '<div class="vip-cookie" id="vip-cookie-pane" style="display:none;">' +
                                '<p class="music-vip-tip" id="vip-cookie-help">粘贴网易云登录 Cookie：支持整段（含 <code>MUSIC_U=…</code>）、单独 <code>MUSIC_U=…</code> 或裸值三种形式。' +
                                '按回车后验证登录。查看公开歌单只需填写用户 ID。</p>' +
                                '<div class="music-vip-row">' +
                                '<input type="password" id="music-vip-cookie" aria-label="网易云登录凭证" aria-describedby="vip-cookie-help" placeholder="MUSIC_U=… 或整段 cookie 或裸值" autocomplete="off">' +
                                '<button type="button" id="music-vip-save">验证登录</button>' +
                                '</div>' +
                                '<label class="music-vip-remember"><input type="checkbox" id="music-vip-remember"> 记住</label>' +
                                '</div>' +
                                '<p class="music-vip-status" id="music-vip-status"></p>' +
                                '</div>' +
                                '<div class="music-search">' +
                                '<span class="music-search-input-wrap">' +
                                '<input type="text" id="music-q" aria-label="搜索歌曲或歌单" placeholder="搜索歌曲、歌手或歌单" autocomplete="off">' +
                                '<button type="button" id="music-clear-input" title="清空输入" aria-label="清空输入">×</button>' +
                                '</span>' +
                                '<button type="button" id="music-search-btn">搜索</button>' +
                                '</div>' +
                                '<div class="music-search-tabs">' +
                                '<button type="button" class="mst-btn active" id="music-tab-songs">单曲</button>' +
                                '<button type="button" class="mst-btn" id="music-tab-playlists">歌单</button>' +
                                '<span class="mst-spacer"></span>' +
                                '<button type="button" class="mst-link" id="music-fav-btn" title="我喜欢的音乐">收藏</button>' +
                                '<button type="button" class="mst-link" id="music-my-btn" title="我的歌单">我的歌单</button>' +
                                '</div>' +
                                '<div class="music-results-head" id="music-results-head" style="display:none;">' +
                                '<span class="music-results-count"></span>' +
                                '<span class="music-head-right">' +
                                '<span class="music-view-toggle" id="music-view-toggle" style="display:none;">' +
                                '<button type="button" class="mvt-btn active" id="music-view-list" title="列表式">' +
                                '<svg viewBox="0 0 16 16" fill="currentColor"><path d="M2 3.5h2v2H2zM6 4h8v1H6zM2 7h2v2H2zM6 7.5h8v1H6zM2 10.5h2v2H2zM6 11h8v1H6z"/></svg>' +
                                '</button>' +
                                '<button type="button" class="mvt-btn" id="music-view-grid" title="卡片式">' +
                                '<svg viewBox="0 0 16 16" fill="currentColor"><path d="M2 2h5v5H2zM9 2h5v5H9zM2 9h5v5H2zM9 9h5v5H9z"/></svg>' +
                                '</button>' +
                                '</span>' +
                                '<button type="button" class="music-results-clear" title="清空结果">清空</button>' +
                                '</span>' +
                                '</div>' +
                                '<div class="music-list-actions" id="music-list-actions" style="display:none;">' +
                                '<button type="button" class="mla-btn" id="music-back-btn">← 返回</button>' +
                                '<button type="button" class="mla-btn primary" id="music-replace-btn">替换播放列表</button>' +
                                '<button type="button" class="mla-btn" id="music-restore-btn">恢复默认</button>' +
                                '</div>' +
                                '<div class="music-notice-row" role="status" id="music-notice" style="display:none;">' +
                                '<span class="music-notice-text" id="music-notice-text"></span>' +
                                '<button type="button" class="music-notice-close" id="music-notice-close" aria-label="关闭提示">×</button>' +
                                '</div>' +
                                // 设置面板
                                '<div class="music-settings" id="music-settings" style="display:none;">' +
                                '<div class="music-settings-head">设置</div>' +
                                '<label class="music-setting-item"><input type="checkbox" id="set-show-search" checked> 显示搜索框</label>' +
                                '<label class="music-setting-item"><input type="checkbox" id="set-show-tabs" checked> 显示单曲/歌单切换</label>' +
                                '<label class="music-setting-item"><input type="checkbox" id="set-show-results" checked> 显示搜索结果列表</label>' +
                                '<label class="music-setting-item"><input type="checkbox" id="set-show-volume" checked> 显示音量条</label>' +
                                '<label class="music-setting-item"><input type="checkbox" id="set-show-resize" checked> 允许拖动调整列表高度</label>' +
                                '</div>' +
                                '<div class="music-results" id="music-results"></div>' +
                                '<div class="music-resize-bar" id="music-resize" title="拖动调整列表高度"></div>' +
                                '<div class="music-volume">' +
                                '<div class="music-transport" role="group" aria-label="播放控制"></div>' +
                                '<svg viewBox="0 0 16 16" fill="currentColor" class="music-volume-icon"><path d="M8.5 2.2v11.6L4.8 11H2.2V5h2.6zM11 5.3a3.4 3.4 0 0 1 0 5.4l-.8-.9a2.2 2.2 0 0 0 0-3.6z"/></svg>' +
                                '<input type="range" id="music-volume-range" min="0" max="100" step="1" value="60" aria-label="音量">' +
                                '<span class="music-volume-val" id="music-volume-val">60</span>' +
                                '</div>' +
                                '<div class="aplayer-holder" id="music-aplayer"></div>' +
                                '<div class="music-empty" id="music-empty" style="display:none;">' +
                                '<span class="music-empty-text" id="music-empty-text">歌单已清空</span>' +
                                '<button type="button" class="music-empty-restore" id="music-restore">恢复默认歌单</button>' +
                                '</div>' +
                                '</div>';

                            var transport = box.querySelector('.music-transport');
                            function addControl(icon, label, action) {
                                var control = trackButton(icon === 'play' ? 'toggle-track' : 'skip-track');
                                setTrackIcon(control, icon, label);
                                control.addEventListener('click', function() {
                                    if (!ap || !ap.list.audios.length) return;
                                    playRequest++;
                                    action();
                                });
                                transport.appendChild(control);
                            }
                            addControl('prev', '上一首', function() { ap.skipBack(); });
                            addControl('play', '播放', function() { ap.toggle(); });
                            addControl('next', '下一首', function() { ap.skipForward(); });

                            // 默认歌单：本地歌曲。路径来自 config/services.config.js
                            // 的 music.localPlaylist，默认 assets/music/local.json。
                            // 把 mp3 放进 docs/assets/music/songs/ 后运行 music.bat 会重新生成。
                            var MUSIC_CFG = (Document.services && Document.services.music) || {};
                            var LOCAL_PLAYLIST = MUSIC_CFG.localPlaylist || './assets/music/local.json';

                            fetch(LOCAL_PLAYLIST + '?v=' + Date.now())
                                .then(function(r) { return r.ok ? r.json() : null; })
                                .catch(function() { return null; })
                                .then(function(local) { return local && local.tracks && local.tracks.length ? local : null; })
                                .then(function(local) {
                                    if (local) return { album: local, favs: [] };
                                    // 退路：读 playlist.json 里的收藏
                                    return fetch('./assets/music/playlist.json?v=' + Date.now())
                                        .then(function(r) { return r.ok ? r.json() : {}; })
                                        .catch(function() { return {}; })
                                        .then(function(data) { return { album: null, favs: (data && data.favorites) || [] }; });
                                })
                                .then(function(ctx) {
                                    var saved = savedList();
                                    var defaults;
                                    if (ctx.album) {
                                        defaults = ctx.album.tracks.map(function(t) {
                                            return { name: t.name, artist: t.artist, url: t.src, cover: t.cover || '' };
                                        });
                                    } else {
                                        defaults = [{ name: '暂无曲目', artist: '', url: '', cover: '' }];
                                    }
                                    // 记住默认歌单，「恢复默认歌单」按钮用它重建
                                    window.__musicDefaults = defaults.slice();

                                    var audios;
                                    if (saved && saved.length) {
                                        audios = saved;
                                    } else {
                                        audios = defaults.slice();
                                    }
                                    if (!audios.length) {
                                        audios = defaults.slice();
                                    }
                                    window.__musicFavorites = ctx.favs;
                                    window.__musicResolveAdd = function(item) {
                                        var q = (item.title || '') + ' ' + (item.artist || '');
                                        notice('正在查找「' + q + '」…');
                                        search(q).then(function(found) {
                                            if (!found.length) {
                                                notice('没找到这首歌，试试手动搜索');
                                                return;
                                            }
                                            var candidates = found.slice(0, 4);
                                            var i = 0;
                                            function tryNext() {
                                                if (i >= candidates.length) {
                                                    notice('这首歌没有公开播放源（会员 / 版权曲目），试试手动搜索');
                                                    return;
                                                }
                                                var t = candidates[i++];
                                                resolvePlayable(t).then(function(url) {
                                                    if (!url) return tryNext();
                                                    if (!ap) return;
                                                    ap.list.add([{
                                                        id: t.id,
                                                        name: t.name || '未知曲目',
                                                        artist: (t.artists || []).map(function(a) { return a.name; }).join('/'),
                                                        url: url,
                                                        cover: coverUrl(t)
                                                    }]);
                                                    ap.list.switch(ap.list.audios.length - 1);
                                                    ap.play();
                                                    hideNotice();
                                                }).catch(tryNext);
                                            }
                                            tryNext();
                                        });
                                    };
                                    ap = new APlayer({
                                        container: document.getElementById('music-aplayer'),
                                        fixed: false,
                                        theme: '#23845f',
                                        loop: 'all',
                                        order: 'list',
                                        preload: 'none',
                                        volume: 0.6,
                                        listFolded: false,
                                        listMaxHeight: '260px',
                                        audio: audios
                                    });

                                    ['play', 'pause', 'listswitch', 'listadd', 'listremove', 'listclear', 'ended'].forEach(function(event) {
                                        // APlayer 在修改列表和索引前触发事件。
                                        ap.on(event, function() { queueMicrotask(syncTracks); });
                                    });
                                    syncTracks();
                                    // 列表增删后重新挂“移除”按钮，并把当前列表存起来
                                    ['listadd', 'listremove', 'listclear'].forEach(function(event) {
                                        ap.on(event, function() {
                                            queueMicrotask(function() {
                                                saveList();
                                                syncEmptyState();
                                                decorateList();
                                            });
                                        });
                                    });
                                    // 切歌时同步音量显示
                                    ap.on('listswitch', function() { syncVolumeUi(); });
                                    decorateList();
                                    setTimeout(decorateList, 200);
                                    syncEmptyState();
                                    syncVolumeUi();
                                    // 便于排查问题：控制台可以拿到播放器实例
                                    window.__musicPlayer = ap;
                                });

                            var toggle = document.getElementById('music-toggle');
                            var panel = document.getElementById('music-panel');
                            function showPlayer(open) {
                                box.classList.toggle('open', open);
                                toggle.setAttribute('aria-expanded', String(open));
                                panel.inert = !open;
                                if (open) vipBtn.focus({ preventScroll: true });
                                else {
                                    if (!vipPane.hidden) vipBtn.click();
                                    toggle.focus();
                                }
                            }
                            toggle.addEventListener('click', function() {
                                showPlayer(panel.inert);
                            });
                            document.getElementById('music-close').addEventListener('click', function() {
                                showPlayer(false);
                            });
                            box.addEventListener('keydown', function(event) {
                                if (event.key !== 'Escape') return;
                                if (vipPane.hidden) showPlayer(false);
                                else {
                                    vipBtn.click();
                                    vipBtn.focus();
                                }
                            });
                            document.getElementById('music-restore').addEventListener('click', restoreDefaultList);
                            var noticeClose = document.getElementById('music-notice-close');
                            if (noticeClose) noticeClose.addEventListener('click', hideNotice);

                            // ---------- 音量（自己实现的滑条，稳定可拖） ----------
                            function paintVolume(v) {
                                var range = document.getElementById('music-volume-range');
                                var val = document.getElementById('music-volume-val');
                                if (range) {
                                    range.value = String(v);
                                    range.style.background = 'linear-gradient(to right, var(--theme-color) ' +
                                        v + '%, var(--border-soft) ' + v + '%)';
                                }
                                if (val) val.textContent = String(v);
                            }

                            function syncVolumeUi() {
                                var v = 60;
                                if (ap && ap.audio && typeof ap.audio.volume === 'number') {
                                    v = Math.round(ap.audio.volume * 100);
                                }
                                paintVolume(v);
                            }

                            (function bindVolume() {
                                var range = document.getElementById('music-volume-range');
                                if (!range) return;
                                function apply() {
                                    var v = Math.max(0, Math.min(100, parseInt(range.value, 10) || 0));
                                    if (ap) ap.volume(v / 100);
                                    paintVolume(v);
                                }
                                range.addEventListener('input', apply);
                                range.addEventListener('change', apply);
                                paintVolume(60);
                            })();

                            // ---------- 列表区高度拖拽 + 设置面板 ----------
                            // 拖动列表下方的横条：上下拖动调整列表高度（不是整个面板）。
                            // 高度记在 localStorage，下次打开保持。
                            var SETTINGS_KEY = 'docsify-music-settings';

                            function getSettings() {
                                try {
                                    return JSON.parse(localStorage.getItem(SETTINGS_KEY) || 'null') || {};
                                } catch (e) { return {}; }
                            }
                            function saveSettings(s) {
                                try { localStorage.setItem(SETTINGS_KEY, JSON.stringify(s)); } catch (e) {}
                            }

                            // 应用设置：显示/隐藏各区块，是否允许拖拽
                            function applySettings() {
                                var s = getSettings();
                                var showSearch = s.showSearch !== false;
                                var showTabs = s.showTabs !== false;
                                var showResults = s.showResults !== false;
                                var showVolume = s.showVolume !== false;
                                var allowResize = s.allowResize !== false;

                                var searchEl = document.querySelector('.music-search');
                                var tabsEl = document.querySelector('.music-search-tabs');
                                var resultsEl = document.getElementById('music-results');
                                var resultsHeadEl = document.getElementById('music-results-head');
                                var volumeEl = document.querySelector('.music-volume');
                                var resizeEl = document.getElementById('music-resize');

                                if (searchEl) searchEl.style.display = showSearch ? 'flex' : 'none';
                                if (tabsEl) tabsEl.style.display = showTabs ? 'flex' : 'none';
                                if (volumeEl) volumeEl.classList.toggle('controls-only', !showVolume);
                                if (resizeEl) resizeEl.classList.toggle('disabled', !allowResize);

                                // 搜索结果列表（含标题栏）：隐藏时连拖拽条一起隐藏
                                if (resultsEl) resultsEl.style.display = showResults ? '' : 'none';
                                if (resultsHeadEl && showResults === false) resultsHeadEl.style.display = 'none';
                                if (resizeEl) {
                                    // 列表隐藏时拖拽条也没意义
                                    resizeEl.style.display = showResults ? '' : 'none';
                                }

                                // 同步复选框状态
                                var cb = {
                                    search: document.getElementById('set-show-search'),
                                    tabs: document.getElementById('set-show-tabs'),
                                    results: document.getElementById('set-show-results'),
                                    volume: document.getElementById('set-show-volume'),
                                    resize: document.getElementById('set-show-resize')
                                };
                                if (cb.search) cb.search.checked = showSearch;
                                if (cb.tabs) cb.tabs.checked = showTabs;
                                if (cb.results) cb.results.checked = showResults;
                                if (cb.volume) cb.volume.checked = showVolume;
                                if (cb.resize) cb.resize.checked = allowResize;
                            }

                            (function bindListResize() {
                                var results = document.getElementById('music-results');
                                var handle = document.getElementById('music-resize');
                                if (!results || !handle) return;

                                var SIZE_KEY = 'docsify-music-list-height';

                                function applyHeight(h) {
                                    results.style.height = h + 'px';
                                    results.style.maxHeight = 'none';
                                    results.style.flex = '0 0 auto';
                                }

                                // 恢复上次高度
                                try {
                                    var savedH = parseInt(localStorage.getItem(SIZE_KEY), 10);
                                    if (savedH > 0) applyHeight(savedH);
                                } catch (e) {}

                                var dragging = false, startY = 0, startH = 0;

                                function onDown(ev) {
                                    if (handle.classList.contains('disabled')) return;
                                    ev.preventDefault();
                                    ev.stopPropagation();
                                    dragging = true;
                                    handle.classList.add('dragging');
                                    document.body.classList.add('music-resizing');

                                    startH = results.getBoundingClientRect().height;
                                    var pt = ev.touches ? ev.touches[0] : ev;
                                    startY = pt.clientY;

                                    document.addEventListener('mousemove', onMove);
                                    document.addEventListener('mouseup', onUp);
                                    document.addEventListener('touchmove', onMove, { passive: false });
                                    document.addEventListener('touchend', onUp);
                                }

                                function onMove(ev) {
                                    if (!dragging) return;
                                    ev.preventDefault();
                                    var pt = ev.touches ? ev.touches[0] : ev;
                                    // 向上拉（clientY 减小，dy 为负）= 缩小高度；向下拉 = 展开变大
                                    var dy = pt.clientY - startY;
                                    var maxH = window.innerHeight - 160;
                                    var h = Math.max(120, Math.min(maxH, startH + dy));
                                    applyHeight(h);
                                }

                                function onUp() {
                                    if (!dragging) return;
                                    dragging = false;
                                    handle.classList.remove('dragging');
                                    document.body.classList.remove('music-resizing');
                                    document.removeEventListener('mousemove', onMove);
                                    document.removeEventListener('mouseup', onUp);
                                    document.removeEventListener('touchmove', onMove);
                                    document.removeEventListener('touchend', onUp);

                                    try {
                                        localStorage.setItem(SIZE_KEY, String(Math.round(results.getBoundingClientRect().height)));
                                    } catch (e) {}
                                }

                                handle.addEventListener('mousedown', onDown);
                                handle.addEventListener('touchstart', onDown, { passive: false });

                                // 双击恢复默认（清除固定高度）
                                handle.addEventListener('dblclick', function() {
                                    if (handle.classList.contains('disabled')) return;
                                    results.style.height = '';
                                    results.style.maxHeight = '';
                                    try { localStorage.removeItem(SIZE_KEY); } catch (e) {}
                                });
                            })();

                            // ---------- 设置按钮与面板 ----------
                            (function bindSettings() {
                                var btn = document.getElementById('music-settings-btn');
                                var panel = document.getElementById('music-settings');
                                if (!btn || !panel) return;

                                function toggle(show) {
                                    panel.style.display = show ? 'block' : 'none';
                                }

                                btn.addEventListener('click', function(ev) {
                                    ev.stopPropagation();
                                    var open = panel.style.display !== 'none';
                                    toggle(!open);
                                });

                                // 点击面板外关闭
                                document.addEventListener('click', function(ev) {
                                    if (panel.style.display === 'none') return;
                                    if (!panel.contains(ev.target) && ev.target !== btn && !btn.contains(ev.target)) {
                                        toggle(false);
                                    }
                                });

                                // 各开关
                                function bindCheck(id, key) {
                                    var cb = document.getElementById(id);
                                    if (!cb) return;
                                    cb.addEventListener('change', function() {
                                        var s = getSettings();
                                        s[key] = cb.checked;
                                        saveSettings(s);
                                        applySettings();
                                    });
                                }
                                bindCheck('set-show-search', 'showSearch');
                                bindCheck('set-show-tabs', 'showTabs');
                                bindCheck('set-show-results', 'showResults');
                                bindCheck('set-show-volume', 'showVolume');
                                bindCheck('set-show-resize', 'allowResize');

                                // 初始应用
                                applySettings();
                            })();

                            var input = document.getElementById('music-q');
                            var btn = document.getElementById('music-search-btn');
                            var clearInput = document.getElementById('music-clear-input');

                            function syncClearBtn() {
                                clearInput.style.display = input.value ? 'block' : 'none';
                            }
                            input.addEventListener('input', syncClearBtn);
                            syncClearBtn();
                            clearInput.addEventListener('click', function() {
                                input.value = '';
                                syncClearBtn();
                                clearResults();
                                input.focus();
                            });

                            // ---------- 搜索：单曲 / 歌单 两种模式，滚动加载更多 ----------
                            // searchMode: 'songs' | 'playlists'
                            var searchMode = 'songs';
                            searchState = { q: '', offset: 0, all: [], loading: false, done: false };

                            // 渲染歌单搜索结果
                            function renderPlaylistResults(list) {
                                var box = document.getElementById('music-results');
                                if (!box) return;
                                box.classList.remove('grid');
                                if (!list.length) {
                                    box.innerHTML = '<div class="music-noresult">没有找到歌单</div>';
                                    return;
                                }
                                box.innerHTML = '';
                                list.forEach(function(pl) {
                                    var row = document.createElement('div');
                                    row.className = 'pl-result';

                                    var img = document.createElement('img');
                                    img.className = 'pl-result-cover';
                                    img.alt = '';
                                    img.loading = 'lazy';
                                    if (pl.coverImgUrl) {
                                        img.src = String(pl.coverImgUrl).replace(/^http:\/\//i, 'https://') + '?param=100y100';
                                        img.addEventListener('error', function() { img.style.visibility = 'hidden'; });
                                    } else {
                                        img.style.visibility = 'hidden';
                                    }

                                    var meta = document.createElement('div');
                                    meta.className = 'pl-result-meta';
                                    var name = document.createElement('div');
                                    name.className = 'pl-result-name';
                                    name.textContent = pl.name || '未命名歌单';
                                    var sub = document.createElement('div');
                                    sub.className = 'pl-result-sub';
                                    var bits = [];
                                    if (pl.trackCount) bits.push(pl.trackCount + ' 首');
                                    if (pl.creator) bits.push('by ' + pl.creator);
                                    sub.textContent = bits.join(' · ');
                                    meta.appendChild(name);
                                    meta.appendChild(sub);

                                    var acts = document.createElement('div');
                                    acts.className = 'pl-result-actions';
                                    var openBtn = document.createElement('button');
                                    openBtn.type = 'button';
                                    openBtn.textContent = '打开';
                                    openBtn.addEventListener('click', function() {
                                        loadPlaylistAndShow(pl);
                                    });
                                    var repBtn = document.createElement('button');
                                    repBtn.type = 'button';
                                    repBtn.className = 'primary';
                                    repBtn.textContent = '替换';
                                    repBtn.title = '用这个歌单替换当前播放列表';
                                    repBtn.addEventListener('click', function() {
                                        replaceWithPlaylist(pl, repBtn);
                                    });
                                    acts.appendChild(openBtn);
                                    acts.appendChild(repBtn);

                                    row.appendChild(img);
                                    row.appendChild(meta);
                                    row.appendChild(acts);
                                    box.appendChild(row);
                                });
                            }

                            // 打开搜索结果里的歌单（看曲目）
                            function loadPlaylistAndShow(pl) {
                                var box = document.getElementById('music-results');
                                box.innerHTML = '<div class="music-noresult">正在读取「' + escapeHtml(pl.name || '') + '」…</div>';
                                showViewToggle(false);
                                showListActions({ show: true, back: true, replace: true, restore: true });
                                fetchPlaylistTrackIds(pl.id).then(function(ids) {
                                    if (!ids.length) {
                                        box.innerHTML = '<div class="music-noresult">这个歌单是空的</div>';
                                        return;
                                    }
                                    return fetchSongDetails(ids).then(function(songs) {
                                        songs = songs.filter(Boolean);
                                        if (!songs.length) {
                                            box.innerHTML = '<div class="music-noresult">没读到歌曲</div>';
                                            return;
                                        }
                                        currentPlaylist = pl;
                                        currentSongs = songs;
                                        renderResults(songs);
                                        setResultsHead((pl.name || '歌单') + ' · ' + songs.length + ' 首', true);
                                    });
                                });
                            }

                            // 直接用某个歌单替换当前播放列表
                            function replaceWithPlaylist(pl, btn) {
                                if (!ap) return;
                                var oldText = btn ? btn.textContent : '';
                                if (btn) { btn.disabled = true; btn.textContent = '读取…'; }
                                notice('正在读取「' + (pl.name || '歌单') + '」…');

                                fetchPlaylistTrackIds(pl.id).then(function(ids) {
                                    if (!ids.length) throw new Error('empty');
                                    return fetchSongDetails(ids);
                                }).then(function(songs) {
                                    songs = songs.filter(Boolean);
                                    if (!songs.length) throw new Error('empty');
                                    currentPlaylist = pl;
                                    currentSongs = songs;
                                    return batchTrackUrls(songs.map(function(s) { return s.id; })).then(function(map) {
                                        var list = [];
                                        songs.forEach(function(s) {
                                            var u = map[s.id];
                                            if (!u) return;
                                            list.push({
                                                id: s.id,
                                                name: s.name,
                                                artist: (s.artists || []).map(function(a) { return a.name; }).join('/'),
                                                url: u,
                                                cover: (s.album && s.album.picUrl) || ''
                                            });
                                        });
                                        if (!list.length) throw new Error('noaudio');
                                        try {
                                            ap.pause();
                                            ap.list.clear();
                                            ap.list.add(list);
                                            ap.list.switch(0);
                                        } catch (e) {}
                                        syncEmptyState();
                                        saveList();
                                        setTimeout(decorateList, 60);
                                        notice('已替换为「' + (pl.name || '歌单') + '」，' + list.length + ' 首可播放');
                                    });
                                }).catch(function(e) {
                                    if (e && e.message === 'noaudio') notice('这个歌单没有可播放的音源');
                                    else if (e && e.message === 'empty') notice('这个歌单是空的');
                                    else notice('读取失败，稍后重试');
                                }).then(function() {
                                    if (btn) { btn.disabled = false; btn.textContent = oldText; }
                                });
                            }

                            function renderSearchResults() {
                                var list = searchState.all;
                                if (!list.length) return;
                                if (searchMode === 'playlists') {
                                    renderPlaylistResults(list);
                                    setResultsHead('歌单 · 已加载 ' + list.length + ' 个', true);
                                } else {
                                    renderResults(list, {
                                        label: '加载更多（已 ' + list.length + ' 条）',
                                        onMore: loadMore
                                    });
                                    setResultsHead('单曲 · 已加载 ' + list.length + ' 首', true);
                                }
                                // 滚动加载哨兵
                                attachScrollSentinel();
                            }

                            // 滚动到底部自动加载下一页
                            function attachScrollSentinel() {
                                var box = document.getElementById('music-results');
                                if (!box) return;
                                var old = box.querySelector('.music-load-sentinel');
                                if (old) old.remove();
                                if (searchState.done) return;

                                var sentinel = document.createElement('div');
                                sentinel.className = 'music-load-sentinel';
                                sentinel.textContent = '滚动加载更多…';
                                box.appendChild(sentinel);

                                if (box.__scrollBound) return;
                                box.__scrollBound = true;
                                box.addEventListener('scroll', function() {
                                    if (view !== 'search' || searchState.loading || searchState.done) return;
                                    // 距离底部不足 80px 就加载
                                    if (box.scrollTop + box.clientHeight >= box.scrollHeight - 80) {
                                        loadMore();
                                    }
                                });
                            }

                            function loadMore() {
                                if (searchState.loading || searchState.done || !searchState.q) return;
                                searchState.loading = true;
                                var sentinel = document.querySelector('.music-load-sentinel');
                                if (sentinel) { sentinel.textContent = '加载中'; sentinel.classList.add('loading'); }

                                var type = searchMode === 'playlists' ? 1000 : 1;
                                var page = searchState;
                                search(page.q, page.offset, SEARCH_PAGE, type).then(function(more) {
                                    if (page !== searchState || view !== 'search') return;
                                    searchState.loading = false;
                                    if (!more.length) {
                                        searchState.done = true;
                                        var s = document.querySelector('.music-load-sentinel');
                                        if (s) { s.textContent = '没有更多了'; s.classList.remove('loading'); }
                                        return;
                                    }
                                    var seen = {};
                                    searchState.all.forEach(function(t) { seen[t.id] = 1; });
                                    var add = more.filter(function(t) { return !seen[t.id]; });
                                    searchState.done = more.length < SEARCH_PAGE || !add.length;
                                    searchState.offset += more.length;
                                    searchState.all = searchState.all.concat(add);
                                    renderSearchResults();
                                });
                            }

                            // 从网易云链接里提取资源类型和 id：
                            //   https://music.163.com/#/playlist?id=13401847173
                            //   https://music.163.com/song?id=123   （也兼容 /#/song?id=）
                            //   https://music.163.com/#/album?id=456
                            // 纯数字也认（当歌单 id 或歌曲 id，视当前搜索模式而定）。
                            function parseNcmRef(raw) {
                                var s = String(raw || '').trim();
                                if (!s) return null;

                                // 纯数字：按当前模式解释
                                if (/^\d{3,}$/.test(s)) {
                                    return {
                                        kind: searchMode === 'playlists' ? 'playlist' : 'song',
                                        id: s
                                    };
                                }

                                // 只处理网易云域名下的链接
                                if (!/^https?:\/\//i.test(s)) return null;

                                var url, host, path, params = null;
                                try {
                                    url = new URL(s);
                                    host = url.hostname;
                                    path = url.pathname;
                                    params = url.searchParams;
                                } catch (e) {
                                    return null;
                                }
                                if (!/^(?:[a-z0-9-]+\.)?music\.163\.com$/i.test(host)) return null;

                                // hash 路由形式：https://music.163.com/#/playlist?id=xxx
                                // hash 里的 ?id= 不在 searchParams，需要手动解析
                                var qid = params.get('id');
                                if (!qid && url.hash) {
                                    var m = /[?&]id=(\d+)/.exec(url.hash);
                                    if (m) qid = m[1];
                                }
                                if (!qid) return null;

                                // 判断资源类型：路径或 hash 里出现 playlist/song/album
                                var full = (url.pathname + ' ' + url.hash).toLowerCase();
                                var kind;
                                if (/\/?playlist|\/?discover\/toplist/.test(full) || /playlist/.test(url.hash)) {
                                    kind = 'playlist';
                                } else if (/\bsong\b|\/song/.test(full)) {
                                    kind = 'song';
                                } else if (/album/.test(full)) {
                                    kind = 'album';
                                } else {
                                    // 只有 id 没有明确类型：默认歌单（最常见的分享链接）
                                    kind = 'playlist';
                                }

                                return { kind: kind, id: qid };
                            }

                            // 通过歌单 id 直接打开歌单（构造 {id,name} 后走 loadPlaylistAndShow）
                            function openPlaylistById(pid) {
                                var box = document.getElementById('music-results');
                                box.innerHTML = '<div class="music-noresult">正在读取歌单 #' + escapeHtml(pid) + '…</div>';
                                setView('search');
                                showViewToggle(false);
                                showListActions({ show: true, back: true, replace: true, restore: true });

                                fetchPlaylistTrackIds(pid).then(function(ids) {
                                    if (!ids.length) {
                                        box.innerHTML = '<div class="music-noresult">这个歌单是空的，或 id 无效</div>';
                                        return;
                                    }
                                    return fetchSongDetails(ids).then(function(songs) {
                                        songs = songs.filter(Boolean);
                                        if (!songs.length) {
                                            box.innerHTML = '<div class="music-noresult">没读到歌曲，可能需要重新填 MUSIC_U</div>';
                                            return;
                                        }
                                        // 歌单名先取 id，后续可用 detail 拿真名
                                        var pl = { id: pid, name: '歌单 ' + pid };
                                        // 尝试取真名
                                        ncmGet('/playlist/detail?id=' + encodeURIComponent(pid)).then(function(j) {
                                            if (j && j.playlist && j.playlist.name) pl.name = j.playlist.name;
                                            currentPlaylist = pl;
                                            currentSongs = songs;
                                            renderResults(songs);
                                            setResultsHead((pl.name || '歌单') + ' · ' + songs.length + ' 首', true);
                                        });
                                    });
                                });
                            }

                            // 通过歌曲 id 直接定位到这首歌（放进结果列表并可直接播放）
                            function openSongById(sid) {
                                var box = document.getElementById('music-results');
                                box.innerHTML = '<div class="music-noresult">正在定位歌曲…</div>';
                                setView('search');
                                showListActions({ show: false });
                                fetchSongDetails([sid]).then(function(songs) {
                                    songs = songs.filter(Boolean);
                                    if (!songs.length) {
                                        box.innerHTML = '<div class="music-noresult">没找到这首歌，id 可能无效或需要会员</div>';
                                        return;
                                    }
                                    currentSongs = songs;
                                    renderResults(songs);
                                    setResultsHead('歌曲 · ' + songs.length + ' 首', true);
                                });
                            }

                            function runSearch() {
                                var q = input.value.trim();
                                if (!q) { input.focus(); return; }

                                // 先尝试识别网易云链接 / 纯数字 id
                                var ref = parseNcmRef(q);
                                if (ref) {
                                    if (ref.kind === 'playlist') {
                                        openPlaylistById(ref.id);
                                        return;
                                    }
                                    if (ref.kind === 'song') {
                                        openSongById(ref.id);
                                        return;
                                    }
                                    // album 暂不支持，退回关键词搜索
                                }

                                // 搜索是一个独立视图，统一走状态机
                                setView('search');

                                var results = document.getElementById('music-results');
                                results.classList.remove('grid');
                                results.innerHTML = '<div class="music-noresult">搜索中…</div>';
                                setResultsHead('搜索中…', true);

                                searchState = { q: q, offset: 0, all: [], loading: true, done: false };
                                var type = searchMode === 'playlists' ? 1000 : 1;
                                var currentSearch = searchState;
                                search(q, 0, SEARCH_PAGE, type).then(function(list) {
                                    if (currentSearch !== searchState || view !== 'search') return;
                                    searchState.loading = false;
                                    searchState.all = list.slice();
                                    searchState.offset = list.length;
                                    searchState.done = list.length < SEARCH_PAGE;
                                    if (!list.length) {
                                        setResultsHead('没有匹配结果', true);
                                        results.innerHTML = '<div class="music-noresult">' +
                                            (searchMode === 'playlists' ? '没有找到歌单' : '没有找到歌曲') +
                                            '，换个关键词试试</div>';
                                        return;
                                    }
                                    renderSearchResults();
                                });
                            }
                            btn.addEventListener('click', runSearch);
                            input.addEventListener('keydown', function(e) {
                                if (e.key === 'Enter') { e.preventDefault(); runSearch(); }
                            });
                            document.querySelector('.music-results-clear').addEventListener('click', clearResults);

                            // 单曲 / 歌单 切换
                            document.getElementById('music-tab-songs').addEventListener('click', function() {
                                if (searchMode === 'songs') return;
                                searchMode = 'songs';
                                this.classList.add('active');
                                document.getElementById('music-tab-playlists').classList.remove('active');
                                if (input.value.trim()) runSearch();
                            });
                            document.getElementById('music-tab-playlists').addEventListener('click', function() {
                                if (searchMode === 'playlists') return;
                                searchMode = 'playlists';
                                this.classList.add('active');
                                document.getElementById('music-tab-songs').classList.remove('active');
                                if (input.value.trim()) runSearch();
                            });

                            // ---------- 会员解锁面板 ----------
                            var vipBtn = document.getElementById('music-vip-btn');
                            var vipPane = document.getElementById('music-vip-pane');
                            var vipInput = document.getElementById('music-vip-cookie');
                            var vipStatus = document.getElementById('music-vip-status');

                            var UID_KEY = 'docsify-ncm-uid';
                            var uidInput = document.getElementById('vip-uid-input');
                            var uidHint = document.getElementById('vip-uid-hint');
                            var remember = document.getElementById('music-vip-remember');
                            var accountCard = document.getElementById('music-account');
                            var myProfile = null;
                            var validation = 0;

                            function savedUid() {
                                try { return localStorage.getItem(UID_KEY) || ''; }
                                catch (e) { return ''; }
                            }

                            function paintVipState() {
                                var cookie = hasCookie();
                                var uid = cookie ? '' : savedUid();
                                var active = !!(cookie || uid);
                                var name = myProfile && (myProfile.nickname || String(myProfile.userId));
                                accountCard.hidden = !active;
                                vipBtn.title = name ? name + ' · 管理账号' : active ? '管理本站账号' : '网易云音乐账号';
                                vipBtn.setAttribute('aria-label', vipBtn.title);
                                var avatar = vipBtn.querySelector('img');
                                var src = String(myProfile && myProfile.avatarUrl || '').replace(/^http:/i, 'https:');
                                if (avatar && avatar.getAttribute('src') !== src) avatar.remove();
                                if (/^https:\/\//i.test(src) && !vipBtn.querySelector('img')) {
                                    var photo = new Image();
                                    photo.alt = '';
                                    photo.referrerPolicy = 'no-referrer';
                                    photo.onerror = function() { photo.remove(); };
                                    photo.src = src;
                                    vipBtn.appendChild(photo);
                                }
                                document.getElementById('music-account-name').textContent = name || (uid ? '用户 ' + uid : '已保存的账号');
                                document.getElementById('music-account-source').textContent = uid ? '公开歌单 · ID ' + uid :
                                    myProfile ? 'Cookie 登录 · ID ' + myProfile.userId : 'Cookie · 尚未验证';
                                document.getElementById('vip-uid-save').textContent = active ? '切换 ID' : '使用 ID';
                                document.getElementById('music-vip-save').textContent = active ? '切换账号' : '验证登录';
                                document.getElementById('official-login-label').textContent = active ? '切换到官网扫码' : '去官网扫码';
                            }

                            function resetAccountView(profile) {
                                accountVersion++;
                                validation++;
                                myProfile = profile;
                                vipInput.value = '';
                                uidInput.value = hasCookie() ? '' : savedUid();
                                remember.checked = false;
                                uidHint.textContent = '';
                                vipStatus.textContent = '';
                                lastPlaylistList = [];
                                currentPlaylist = null;
                                currentSongs = [];
                                viewStack = [];
                                if (view && view !== 'search') {
                                    setView('search');
                                    clearResults();
                                }
                                paintVipState();
                            }

                            // 先写入已验证的新身份，再移除另一种身份，避免旧 Cookie 覆盖公开 ID。
                            function changeAccount(profile, credential) {
                                try {
                                    if (credential) {
                                        var store = remember.checked ? localStorage : sessionStorage;
                                        var other = remember.checked ? sessionStorage : localStorage;
                                        store.setItem(COOKIE_KEY, credential);
                                        other.removeItem(COOKIE_KEY);
                                        localStorage.removeItem(UID_KEY);
                                    } else {
                                        if (profile) localStorage.setItem(UID_KEY, String(profile.userId));
                                        else localStorage.removeItem(UID_KEY);
                                        sessionStorage.removeItem(COOKIE_KEY);
                                        localStorage.removeItem(COOKIE_KEY);
                                    }
                                } catch (e) {
                                    window.alert('无法更新本站账号，请检查浏览器的网站存储权限。');
                                    return false;
                                }
                                resetAccountView(profile);
                                return true;
                            }

                            async function restoreAccount() {
                                resetAccountView(null);
                                var version = accountVersion;
                                var uid = savedUid();
                                var profile = hasCookie() ? await fetchAccount() : uid ? await fetchUserProfile(uid) : null;
                                if (version !== accountVersion || !box.isConnected) return;
                                myProfile = profile;
                                paintVipState();
                            }

                            function showAccount(show) {
                                vipPane.hidden = !show;
                                vipBtn.setAttribute('aria-expanded', String(show));
                            }

                            vipBtn.addEventListener('click', function() {
                                var open = !vipPane.hidden;
                                showAccount(!open);
                                validation++;
                                vipInput.value = '';
                                if (!open) {
                                    panel.scrollTop = 0;
                                    paintVipState();
                                    switchVipTab('qr');
                                }
                            });

                            // 标签页切换（三个页签互斥）
                            function switchVipTab(which) {
                                validation++;
                                vipStatus.textContent = '';
                                uidHint.textContent = '';
                                vipInput.value = '';
                                var panes = { qr: 'vip-qr-pane', uid: 'vip-uid-pane', cookie: 'vip-cookie-pane' };
                                var tabs = { qr: 'vip-tab-qr', uid: 'vip-tab-uid', cookie: 'vip-tab-cookie' };
                                Object.keys(panes).forEach(function(k) {
                                    var p = document.getElementById(panes[k]);
                                    var t = document.getElementById(tabs[k]);
                                    if (p) p.style.display = (k === which) ? 'block' : 'none';
                                    if (t) t.classList.toggle('active', k === which);
                                });
                                vipStatus.hidden = which !== 'cookie';
                            }

                            document.getElementById('vip-tab-qr').addEventListener('click', function() { switchVipTab('qr'); });
                            document.getElementById('vip-tab-uid').addEventListener('click', function() {
                                switchVipTab('uid');
                                setTimeout(function() {
                                    var i = document.getElementById('vip-uid-input');
                                    if (i) i.focus();
                                }, 60);
                            });
                            document.getElementById('vip-tab-cookie').addEventListener('click', function() {
                                switchVipTab('cookie');
                                setTimeout(function() { vipInput.focus(); }, 60);
                            });

                            function loadUid(raw) {
                                var uid = String(raw || '').trim();

                                // 先识别「歌单 / 歌曲链接」：用户常常把歌单链接直接贴到
                                // 这个输入框里，此时意图是「打开这个歌单」，不是
                                // 「按用户 ID 看歌单」。
                                //
                                // 注意：只对带 http(s) 的链接做这个判断。纯数字在
                                // 这个框里仍按「用户 ID」处理——这是本框原本的语义，
                                // 否则用户填用户 ID 会被当成歌曲 ID。
                                if (/^https?:\/\//i.test(uid)) {
                                    var ref = parseNcmRef(uid);
                                    if (ref && ref.kind === 'playlist') {
                                        uidHint.className = 'vip-uid-hint';
                                        uidHint.textContent = '';
                                        showAccount(false);
                                        openPlaylistById(ref.id);
                                        return;
                                    }
                                    if (ref && ref.kind === 'song') {
                                        uidHint.className = 'vip-uid-hint';
                                        uidHint.textContent = '';
                                        showAccount(false);
                                        openSongById(ref.id);
                                        return;
                                    }
                                }

                                if (/^https?:\/\//i.test(uid)) {
                                    try {
                                        var profileUrl = new URL(uid);
                                        if (profileUrl.hash.startsWith('#/')) {
                                            profileUrl = new URL(profileUrl.hash.slice(1), profileUrl.origin);
                                        }
                                        if (/^(?:www\.|y\.)?music\.163\.com$/.test(profileUrl.hostname) &&
                                            /^\/(?:m\/)?user\/home\/?$/.test(profileUrl.pathname)) {
                                            uid = profileUrl.searchParams.get('id') || '';
                                        }
                                    } catch (e) {
                                        uid = '';
                                    }
                                }
                                var attempt = ++validation;
                                uidHint.className = 'vip-uid-hint err';
                                if (!/^\d{3,}$/.test(uid)) {
                                    uidHint.textContent = '请输入数字 ID、个人主页链接，或歌单链接';
                                    return;
                                }
                                uidHint.textContent = '正在验证用户…';
                                uidHint.classList.remove('err');
                                fetchUserProfile(uid).then(function(profile) {
                                    if (attempt !== validation || !box.isConnected) return;
                                    if (!profile || String(profile.userId) !== uid) {
                                        uidHint.textContent = '未能验证该用户，请检查 ID 或网络';
                                        uidHint.classList.add('err');
                                        return;
                                    }
                                    if (!changeAccount(profile)) return;
                                    showAccount(false);
                                    openMyPlaylists();
                                    notice('已切换到公开歌单 · ' + profile.nickname);
                                });
                            }

                            document.getElementById('vip-uid-save').addEventListener('click', function() {
                                loadUid(document.getElementById('vip-uid-input').value);
                            });
                            document.getElementById('vip-uid-input').addEventListener('keydown', function(e) {
                                if (e.key === 'Enter') {
                                    e.preventDefault();
                                    loadUid(this.value);
                                }
                            });

                            async function loginWithCookie() {
                                var attempt = ++validation;
                                var credential = normalizeCookie(vipInput.value);
                                vipStatus.classList.toggle('err', !credential);
                                if (!credential) {
                                    vipStatus.textContent = '请输入有效的 MUSIC_U';
                                    return;
                                }
                                vipStatus.textContent = '正在验证账号…';
                                var profile = await fetchAccount(credential);
                                if (attempt !== validation || !box.isConnected) return;
                                if (!profile) {
                                    vipStatus.textContent = '账号验证失败，请检查 Cookie 或网络';
                                    vipStatus.classList.add('err');
                                    return;
                                }
                                if (!changeAccount(profile, credential)) return;
                                showAccount(false);
                                openMyPlaylists();
                                notice('已登录 · ' + (profile.nickname || profile.userId));
                            }

                            document.getElementById('music-vip-save').addEventListener('click', loginWithCookie);
                            vipInput.addEventListener('keydown', function(event) {
                                if (event.key === 'Enter') loginWithCookie();
                            });

                            document.getElementById('music-vip-clear').addEventListener('click', function() {
                                if (!confirm('退出本站账号并清除保存的用户 ID 和 Cookie？官网账号由网易云单独管理。')) return;
                                if (!changeAccount(null)) return;
                                showAccount(false);
                                vipBtn.focus();
                                notice('已退出本站账号');
                            });

                            document.getElementById('official-login').addEventListener('click', function(event) {
                                if (!accountCard.hidden) {
                                    var confirmed = confirm('退出本站账号并打开网易云官网？扫码后仅在官网登录。');
                                    if (!confirmed || !changeAccount(null)) {
                                        event.preventDefault();
                                        return;
                                    }
                                }
                                validation++;
                                vipInput.value = '';
                            });

                            function onAccountStorage(event) {
                                if (!box.isConnected) {
                                    window.removeEventListener('storage', onAccountStorage);
                                    return;
                                }
                                if (event.storageArea !== localStorage ||
                                    (event.key && event.key !== UID_KEY && event.key !== COOKIE_KEY)) return;
                                if (sessionStorage.getItem(COOKIE_KEY)) return;
                                restoreAccount();
                            }
                            window.addEventListener('storage', onAccountStorage);
                            restoreAccount();

                            function renderStaticFavorites() {
                                var favs = window.__musicFavorites || [];
                                var results = document.getElementById('music-results');
                                if (!favs.length) {
                                    results.innerHTML = '<div class="music-noresult">收藏列表为空（填 MUSIC_U 可读取账号里的「我喜欢的音乐」）</div>';
                                    setResultsHead('我的收藏 · 共 0 首', false);
                                    return;
                                }
                                results.innerHTML = '';
                                setResultsHead('我的收藏 · 共 ' + favs.length + ' 首', true);
                                favs.slice(0, 300).forEach(function(item, i) {
                                    var row = document.createElement('div');
                                    row.className = 'music-result';
                                    var idx = document.createElement('span');
                                    idx.className = 'music-result-index';
                                    idx.textContent = String(i + 1);
                                    var meta = document.createElement('div');
                                    meta.className = 'music-result-meta';
                                    var name = document.createElement('div');
                                    name.className = 'music-result-title';
                                    name.textContent = item.title || '未知曲目';
                                    var artist = document.createElement('div');
                                    artist.className = 'music-result-artist';
                                    artist.textContent = item.artist || '';
                                    meta.appendChild(name);
                                    meta.appendChild(artist);
                                    var add = document.createElement('button');
                                    add.className = 'music-result-add';
                                    add.type = 'button';
                                    add.textContent = '点播';
                                    add.addEventListener('click', function() {
                                        if (window.__musicResolveAdd) window.__musicResolveAdd(item);
                                    });
                                    row.appendChild(idx);
                                    row.appendChild(meta);
                                    row.appendChild(add);
                                    results.appendChild(row);
                                });
                            }

                            // 收藏：填了 MUSIC_U 就读账号里真正的「我喜欢的音乐」，否则用静态收藏
                            function openFavorites() {
                                var version = accountVersion;
                                setView('favorites');
                                var results = document.getElementById('music-results');

                                if (!hasCookie()) {
                                    renderStaticFavorites();
                                    return;
                                }
                                results.innerHTML = '<div class="music-noresult">正在读取「我喜欢的音乐」…</div>';
                                setResultsHead('', false);

                                fetchAccount().then(function(p) {
                                    if (version !== accountVersion || view !== 'favorites') return null;
                                    // 没登录就到此为止，绝不拿别人的 uid 兜底
                                    if (!p || !p.userId) {
                                        if (view === 'favorites') {
                                            results.innerHTML = '<div class="music-noresult">请在「网易云音乐 → 我的音乐」中查看官方收藏</div>';
                                            setResultsHead('', false);
                                        }
                                        return null;
                                    }
                                    return fetchUserPlaylists(p.userId);
                                }).then(function(pls) {
                                    if (version !== accountVersion || view !== 'favorites' || !pls) return;
                                    pls = pls || [];
                                    var liked = pls.filter(function(x) { return x.specialType === 5; })[0] ||
                                                pls.filter(function(x) { return /喜欢/.test(x.name || ''); })[0];
                                    if (!liked) {
                                        renderStaticFavorites();
                                        return;
                                    }
                                    loadMyPlaylist(liked, 'favorites');
                                }).catch(function() {
                                    if (version === accountVersion && view === 'favorites') renderStaticFavorites();
                                });
                            }

                            document.getElementById('music-fav-btn').addEventListener('click', function() {
                                // 再点一次回到搜索结果（如果有），否则清空
                                if (view === 'favorites' || view === 'playlist') {
                                    goBackToSearchOrClear();
                                    return;
                                }
                                openFavorites();
                            });

                            // 从「我的歌单 / 收藏」退回搜索结果
                            function goBackToSearchOrClear() {
                                if (searchState.all.length) {
                                    setView('search');
                                    renderSearchResults();
                                } else {
                                    setView('search');
                                    clearResults();
                                }
                            }

                            // ---------- 我的网易云歌单（含「我喜欢的音乐」） ----------
                            // 填了 MUSIC_U 后，用你的账号读取歌单和收藏，点开就能直接播放。
                            // ---------- 我的网易云歌单（含「我喜欢的音乐」） ----------
                            // 两种显示方式：列表式 / 卡片式，用右上角 svg 图标切换
                            var VIEW_KEY = 'docsify-music-view';
                            var myViewMode = 'list';

                            try {
                                var savedView = localStorage.getItem(VIEW_KEY);
                                if (savedView === 'grid') myViewMode = 'grid';
                            } catch (e) {}

                            var lastPlaylistList = [];   // 记住歌单列表，返回时不用重新请求
                            var currentPlaylist = null;  // 当前打开的歌单
                            var currentSongs = [];       // 当前歌单里的歌

                            function applyViewMode(mode) {
                                myViewMode = mode === 'grid' ? 'grid' : 'list';
                                try { localStorage.setItem(VIEW_KEY, myViewMode); } catch (e) {}
                                var results = document.getElementById('music-results');
                                var listBtn = document.getElementById('music-view-list');
                                var gridBtn = document.getElementById('music-view-grid');
                                if (results) results.classList.toggle('grid', myViewMode === 'grid');
                                if (listBtn) listBtn.classList.toggle('active', myViewMode === 'list');
                                if (gridBtn) gridBtn.classList.toggle('active', myViewMode === 'grid');
                            }

                            // ---------- 统一视图状态机 ----------
                            // 之前 favOpen / myOpen / searchMode 各自为政，互相之间没有约束，
                            // 导致「切到我的歌单后点收藏没反应」「返回按钮回错地方」等问题。
                            // 现在所有切换都走 setView()，由它统一管理按钮高亮、标题、操作条。
                            //
                            // view 取值：
                            //   'search'    搜索结果（单曲/歌单由 searchMode 决定）
                            //   'favorites' 我喜欢的音乐
                            //   'mine'      我的歌单列表
                            //   'playlist'  某个歌单的曲目（从 mine 或 search 进来）
                            var view = 'search';
                            var viewStack = [];   // 记录来路，用于「返回」

                            function setView(next, opts) {
                                opts = opts || {};
                                view = next;
                                if (ap) ap.list.hide();

                                // 进入某个歌单的曲目时，保留来源按钮的高亮，
                                // 否则从「收藏」点进去后按钮会突然失焦，看起来像点错了。
                                var highlight = next;
                                if (next === 'playlist') {
                                    highlight = (viewStack[viewStack.length - 1]) || 'mine';
                                }

                                var favBtn = document.getElementById('music-fav-btn');
                                var myBtn = document.getElementById('music-my-btn');
                                if (favBtn) favBtn.classList.toggle('active', highlight === 'favorites');
                                if (myBtn) myBtn.classList.toggle('active', highlight === 'mine');

                                // 兼容旧变量（其它地方还有引用）
                                favOpen = (highlight === 'favorites');
                                myOpen = (highlight === 'mine');

                                // 视图切换按钮（列表/卡片）只在「我的歌单」列表里显示
                                showViewToggle(next === 'mine');

                                // 操作条：返回 / 替换 / 恢复默认
                                if (next === 'playlist') {
                                    showListActions({ show: true, back: true, replace: true, restore: true });
                                } else if (next === 'mine' || next === 'favorites') {
                                    showListActions({ show: true, back: false, replace: false, restore: true });
                                } else {
                                    showListActions({ show: false });
                                }

                                if (!opts.silent) {
                                    var box = document.getElementById('music-results');
                                    if (box) box.scrollTop = 0;
                                }
                            }

                            // 返回上一级
                            function goBack() {
                                var prev = viewStack.pop();
                                if (prev === 'mine') {
                                    openMyPlaylists();
                                } else if (prev === 'favorites') {
                                    openFavorites();
                                } else if (prev === 'search') {
                                    setView('search');
                                    if (searchState.all.length) renderSearchResults();
                                    else clearResults();
                                } else {
                                    openMyPlaylists();
                                }
                            }


                            function showViewToggle(show) {
                                var t = document.getElementById('music-view-toggle');
                                if (t) t.style.display = show ? 'inline-flex' : 'none';
                            }

                            function showListActions(opts) {
                                var bar = document.getElementById('music-list-actions');
                                if (!bar) return;
                                bar.dataset.want = (opts && opts.show) ? 'flex' : 'none';
                                bar.style.display = bar.dataset.want;
                                var back = document.getElementById('music-back-btn');
                                if (back) back.style.display = (opts && opts.back) ? '' : 'none';
                                var rep = document.getElementById('music-replace-btn');
                                if (rep) rep.style.display = (opts && opts.replace) ? '' : 'none';
                                var res = document.getElementById('music-restore-btn');
                                if (res) res.style.display = (opts && opts.restore) ? '' : 'none';
                            }

                            function renderPlaylistRows(pls) {
                                var results = document.getElementById('music-results');
                                results.innerHTML = '';
                                applyViewMode(myViewMode);

                                pls.forEach(function(pl) {
                                    var cover = pl.coverImgUrl
                                        ? String(pl.coverImgUrl).replace(/^http:\/\//i, 'https://')
                                        : '';
                                    var count = (pl.trackCount || 0) + ' 首' +
                                        (pl.specialType === 5 ? ' · 我喜欢的音乐' : '');

                                    if (myViewMode === 'grid') {
                                        // 卡片式
                                        var card = document.createElement('div');
                                        card.className = 'music-card';
                                        card.title = pl.name || '';
                                        var cimg = document.createElement('img');
                                        cimg.className = 'music-card-cover';
                                        cimg.alt = '';
                                        if (cover) {
                                            cimg.src = cover + '?param=200y200';
                                            cimg.addEventListener('error', function() { cimg.style.visibility = 'hidden'; });
                                        } else {
                                            cimg.style.visibility = 'hidden';
                                        }
                                        var cname = document.createElement('div');
                                        cname.className = 'music-card-name';
                                        cname.textContent = pl.name || '未命名歌单';
                                        var ccount = document.createElement('div');
                                        ccount.className = 'music-card-count';
                                        ccount.textContent = count;
                                        card.appendChild(cimg);
                                        card.appendChild(cname);
                                        card.appendChild(ccount);
                                        card.addEventListener('click', function() { loadMyPlaylist(pl); });
                                        results.appendChild(card);
                                        return;
                                    }

                                    // 列表式
                                    var row = document.createElement('div');
                                    row.className = 'music-result';

                                    var art = document.createElement('img');
                                    art.className = 'music-result-cover';
                                    art.alt = '';
                                    if (cover) {
                                        art.src = cover + '?param=80y80';
                                        art.addEventListener('error', function() { art.style.visibility = 'hidden'; });
                                    } else {
                                        art.style.visibility = 'hidden';
                                    }

                                    var meta = document.createElement('div');
                                    meta.className = 'music-result-meta';
                                    var name = document.createElement('div');
                                    name.className = 'music-result-title';
                                    name.textContent = pl.name || '未命名歌单';
                                    var sub = document.createElement('div');
                                    sub.className = 'music-result-artist';
                                    sub.textContent = count;
                                    meta.appendChild(name);
                                    meta.appendChild(sub);

                                    var open = document.createElement('button');
                                    open.className = 'music-result-add';
                                    open.type = 'button';
                                    open.textContent = '打开';
                                    open.addEventListener('click', function() {
                                        loadMyPlaylist(pl);
                                    });

                                    row.appendChild(art);
                                    row.appendChild(meta);
                                    row.appendChild(open);
                                    results.appendChild(row);
                                });
                            }

                            function loadMyPlaylist(pl, from) {
                                var version = accountVersion;
                                currentPlaylist = pl;
                                // 记录来路，供「返回」使用
                                viewStack = [from || (view === 'playlist' ? 'mine' : view)];
                                setView('playlist');
                                var results = document.getElementById('music-results');
                                results.classList.remove('grid');
                                results.innerHTML = '<div class="music-noresult">正在读取「' + escapeHtml(pl.name || '') + '」…</div>';

                                fetchPlaylistTrackIds(pl.id).then(function(ids) {
                                    if (version !== accountVersion || currentPlaylist !== pl) return;
                                    if (!ids.length) {
                                        notice('这个歌单是空的');
                                        results.innerHTML = '<div class="music-noresult">这个歌单是空的</div>';
                                        return;
                                    }
                                    return fetchSongDetails(ids).then(function(songs) {
                                        if (version !== accountVersion || currentPlaylist !== pl) return;
                                        songs = songs.filter(Boolean);
                                        if (!songs.length) {
                                            results.innerHTML = '<div class="music-noresult">没读到歌曲，可能需要重新填 MUSIC_U</div>';
                                            return;
                                        }
                                        currentSongs = songs;
                                        renderResults(songs);
                                        setResultsHead((pl.name || '歌单') + ' · 共 ' + songs.length + ' 首', true);
                                    });
                                });
                            }

                            // 用当前歌单替换播放列表
                            function replacePlayerList() {
                                var version = accountVersion;
                                if (!ap) return;
                                var songs = currentSongs.slice();
                                if (!songs.length) { notice('还没有可以替换的歌单'); return; }
                                notice('正在准备播放列表…');
                                batchTrackUrls(songs.map(function(s) { return s.id; })).then(function(map) {
                                    if (version !== accountVersion) return;
                                    var list = [];
                                    songs.forEach(function(s) {
                                        var u = map[s.id];
                                        if (!u) return;
                                        list.push({
                                            id: s.id,
                                            name: s.name,
                                            artist: (s.artists || []).map(function(a) { return a.name; }).join('/'),
                                            url: u,
                                            cover: (s.album && s.album.picUrl) || ''
                                        });
                                    });
                                    if (!list.length) {
                                        notice('这个歌单没有可播放的音源（可能都需要会员）');
                                        return;
                                    }
                                    try {
                                        ap.pause();
                                        ap.list.clear();
                                        ap.list.add(list);
                                        ap.list.switch(0);
                                    } catch (e) {}
                                    syncEmptyState();
                                    saveList();
                                    setTimeout(decorateList, 60);
                                    notice('已替换为「' + (currentPlaylist && currentPlaylist.name || '歌单') +
                                        '」，' + list.length + ' 首可播放');
                                });
                            }

                            function openMyPlaylists() {
                                var version = accountVersion;
                                setView('mine');
                                currentPlaylist = null;

                                // 已经读过一次就直接复用，返回时秒开
                                if (lastPlaylistList.length) {
                                    renderPlaylistRows(lastPlaylistList);
                                    setResultsHead('我的歌单 · 共 ' + lastPlaylistList.length + ' 个', false);
                                    return;
                                }

                                var results = document.getElementById('music-results');
                                results.classList.remove('grid');
                                results.innerHTML = '<div class="music-noresult">正在读取你的歌单…</div>';
                                setResultsHead('', false);

                                openMyPlaylists.load().then(function(ctx) {
                                    if (version !== accountVersion || view !== 'mine') return;
                                    // 既没登录也没填 UID：提示去登录
                                    if (!ctx.logged && !ctx.readonly) {
                                        results.innerHTML = '<div class="music-noresult">' +
                                            (hasCookie()
                                                ? '本站凭证无效，请在账号设置中查看'
                                                : '在「网易云音乐 → 用户 ID」中粘贴个人主页链接，即可读取公开歌单') +
                                            '</div>';
                                        setResultsHead('', false);
                                        return;
                                    }
                                    if (!ctx.list.length) {
                                        results.innerHTML = '<div class="music-noresult">' +
                                            (ctx.readonly ? '这个用户没有公开歌单' : '这个账号还没有歌单') +
                                            '</div>';
                                        setResultsHead('', false);
                                        return;
                                    }
                                    lastPlaylistList = ctx.list;
                                    renderPlaylistRows(ctx.list);
                                    var suffix = ctx.readonly ? '（公开）' : '';
                                    setResultsHead('我的歌单 · 共 ' + ctx.list.length + ' 个' + suffix, false);
                                }).catch(function() {
                                    if (version !== accountVersion || view !== 'mine') return;
                                    results.innerHTML = '<div class="music-noresult">读取歌单失败，请检查网络或重新登录</div>';
                                });
                            }

                            openMyPlaylists.load = async function() {
                                var version = accountVersion;
                                var cookie = hasCookie();
                                var profile = cookie ? myProfile || await fetchAccount() : null;
                                var uid = cookie ? profile && profile.userId : savedUid();
                                if (version !== accountVersion || !uid) return { logged: false, readonly: false };
                                var list = await fetchUserPlaylists(uid);
                                return { list: list, logged: cookie, readonly: !cookie };
                            };

                            document.getElementById('music-my-btn').addEventListener('click', function() {
                                // 再点一次回到搜索结果
                                if (view === 'mine' || view === 'playlist') {
                                    goBackToSearchOrClear();
                                    return;
                                }
                                openMyPlaylists();
                            });

                            // 视图切换
                            document.getElementById('music-view-list').addEventListener('click', function() {
                                applyViewMode('list');
                                renderPlaylistRows(lastPlaylistList);
                            });
                            document.getElementById('music-view-grid').addEventListener('click', function() {
                                applyViewMode('grid');
                                renderPlaylistRows(lastPlaylistList);
                            });

                            // 返回上一级（歌单曲目 → 来源列表）
                            document.getElementById('music-back-btn').addEventListener('click', function() {
                                currentPlaylist = null;
                                currentSongs = [];
                                goBack();
                            });

                            // 替换播放列表 / 恢复默认
                            document.getElementById('music-replace-btn').addEventListener('click', replacePlayerList);
                            document.getElementById('music-restore-btn').addEventListener('click', restoreDefaultList);
                        }

                        // 只有「封面页」(根路径、无 hash) 不显示音乐按钮；
                        // 站内首页 (#/README) 属于正常页面，要有播放器。
                        function isCoverPage() {
                            var hash = window.location.hash || '';
                            if (hash === '' || hash === '#') return true;
                            // docsify 封面只在根路由展示
                            var path = hash.replace(/^#/, '').split('?')[0];
                            return path === '/' || path === '';
                        }

                        // 封面页：整个 .app-nav（语言/主题/音乐按钮）由 feature-guards.js
                        // 统一隐藏。这里只负责在封面页不渲染播放器本体；
                        // 音乐按钮本身挂在 .app-nav 里，会被一起隐藏，无需单独处理。
                        function syncTopControls() {
                            // 播放器按钮随 .app-nav 一起被 feature-guards 控制，
                            // 这里只清理封面页的播放器实例。
                            if (isCoverPage()) {
                                var el = document.getElementById(PLAYER_ID);
                                if (el) { el.parentNode.removeChild(el); ap = null; }
                            }
                        }

                        hook.doneEach(function() {
                            setTimeout(function() {
                                syncTopControls();
                                if (isCoverPage()) {
                                    var el = document.getElementById(PLAYER_ID);
                                    if (el) { el.parentNode.removeChild(el); ap = null; }
                                    // 封面页：给「开始阅读 / GitHub」挂上静默 star
                                    if (window.__bindCoverStar) window.__bindCoverStar();
                                } else {
                                    build();
                                }
                            }, 0);
                        });
                        hook.mounted(function() {
                            setTimeout(function() {
                                syncTopControls();
                                if (!isCoverPage()) build();
                                else if (window.__bindCoverStar) window.__bindCoverStar();
                            }, 100);
                            setTimeout(function() {
                                syncTopControls();
                                if (window.__bindCoverStar) window.__bindCoverStar();
                            }, 600);
                        });
                    });

})();
