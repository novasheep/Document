/* ============================================================
 *  Document · 插件：language
 * ============================================================
 *  功能开关：features.config.js 里的 `i18n`
 *  由 core/bootstrap.js 统一注册，关闭时本文件不会被加载。
 *
 *  职责：
 *   1. 语言来源按优先级决定：URL 前缀 > 用户手动选择 > 环境自动判断
 *   2. 环境自动判断依据：浏览器语言、时区、语言偏好列表
 *   3. 渲染语言切换器，切换时跳到另一种语言的对应页面
 *
 *  目录约定（见 config/site.config.js 的 i18n 段）：
 *   英文（默认语言）→ docs/            → 访问路径 /
 *   中文           → docs/zh/          → 访问路径 /zh/
 * ============================================================ */

(function () {
    'use strict';

    if (!window.Document) {
        console.warn('[Document] bootstrap.js 未加载，跳过插件：language');
        return;
    }

    Document.register('language', 'i18n', function (hook, vm) {
        var D = Document;
        var cfg = (D.config.i18n) || {};

        // 默认语言（英文）与镜像语言（中文）
        var DEFAULT_LANG = cfg.defaultLanguage || 'en';
        var ZH_PREFIX = (cfg.localePrefixes && cfg.localePrefixes.zh) || 'zh';
        var STORE_KEY = 'document-lang';
        var AUTO_DETECT = cfg.autoDetect !== false;

        // 检测规则来自配置，方便用户改
        var DETECT = cfg.detect || {};
        var ZH_LANGS = DETECT.chineseLanguages ||
            ['zh', 'zh-cn', 'zh-tw', 'zh-hk', 'zh-sg'];
        var ZH_TZ = DETECT.chineseTimezones || [
            'Asia/Shanghai', 'Asia/Chongqing', 'Asia/Harbin', 'Asia/Urumqi',
            'Asia/Hong_Kong', 'Asia/Macau', 'Asia/Taipei', 'Asia/Singapore'
        ];

        // 语言显示名
        var LABELS = {
            en: cfg.labels && cfg.labels.en ? cfg.labels.en : 'English',
            zh: cfg.labels && cfg.labels.zh ? cfg.labels.zh : '中文'
        };
        var HTML_LANG = { en: 'en', zh: 'zh-CN' };

        // ---------- 当前路径解析 ----------
        // docsify 用 hash 路由，路径形如 #/guide/structure
        function currentPath() {
            var hash = window.location.hash || '';
            var path = hash.replace(/^#/, '');
            if (!path) path = '/';
            path = path.split('?')[0];
            if (path.charAt(0) !== '/') path = '/' + path;
            return path;
        }

        // 当前语言：看路径有没有 /zh 前缀
        function langOf(path) {
            if (!path) path = currentPath();
            return new RegExp('^/' + ZH_PREFIX + '(/|$)').test(path) ? 'zh' : 'en';
        }

        // 去掉语言前缀，得到「与语言无关的资源路径」
        function stripLang(path) {
            if (!path) path = currentPath();
            return path.replace(new RegExp('^/' + ZH_PREFIX + '(?=/|$)'), '') || '/';
        }

        // 把与语言无关的路径还原成某语言下的访问路径
        function localizedPath(path, lang) {
            var bare = stripLang(path);
            if (bare === '/' ) {
                return lang === 'zh' ? '/' + ZH_PREFIX + '/' : '/';
            }
            return lang === 'zh' ? '/' + ZH_PREFIX + bare : bare;
        }

        // ---------- 环境自动判断 ----------
        // 依据优先级：浏览器语言偏好 > 时区
        // 全部为本地判断，不请求任何外部服务，不上报 IP
        function detectByEnvironment() {
            if (!AUTO_DETECT) return DEFAULT_LANG;

            // 1) 浏览器语言偏好列表，比如 ['zh-CN', 'zh', 'en-US']
            var langs = [];
            try {
                if (navigator.languages && navigator.languages.length) {
                    langs = Array.prototype.slice.call(navigator.languages);
                } else if (navigator.language) {
                    langs = [navigator.language];
                }
            } catch (e) { }

            for (var i = 0; i < langs.length; i++) {
                var code = String(langs[i] || '').toLowerCase();
                for (var j = 0; j < ZH_LANGS.length; j++) {
                    if (code.indexOf(String(ZH_LANGS[j]).toLowerCase()) === 0) return 'zh';
                }
                if (code.indexOf('en') === 0) return 'en';
            }

            // 2) 时区兜底：中文使用区
            try {
                var tz = (Intl.DateTimeFormat().resolvedOptions().timeZone || '');
                for (var k = 0; k < ZH_TZ.length; k++) {
                    if (tz.toLowerCase() === String(ZH_TZ[k]).toLowerCase()) return 'zh';
                }
            } catch (e) { }

            return DEFAULT_LANG;
        }

        // ---------- 语言状态 ----------
        function savedLang() {
            try {
                var v = localStorage.getItem(STORE_KEY);
                if (v === 'zh' || v === 'en') return v;
            } catch (e) { }
            return null;
        }

        function saveLang(lang) {
            if (cfg.rememberChoice === false) return;
            try { localStorage.setItem(STORE_KEY, lang); } catch (e) { }
        }

        // 解析「该用哪种语言」：URL 前缀最优先，其次用户选择，最后环境
        function resolveLang() {
            var path = currentPath();
            // 路径里明确带了语言前缀 → 以路径为准
            if (new RegExp('^/' + ZH_PREFIX + '(/|$)').test(path)) return 'zh';
            // 英文的显式前缀：/en/
            if (/^\/en(\/|$)/.test(path)) return 'en';

            var saved = savedLang();
            if (saved) return saved;

            return detectByEnvironment();
        }

        // ---------- 首屏重定向 ----------
        // 封面页（根路径 #/）永远展示，不做自动跳转——用户需要在封面上
        // 看到语言切换按钮，自己决定读哪种语言。自动语言匹配只作用于
        // 直接访问某个内容页（如 #/guide/xxx）时，按用户环境补上语言前缀。
        var redirected = false;

        function maybeRedirect() {
            if (redirected) return;
            var path = currentPath();

            // 根路径 = 封面页，不跳，让封面正常显示
            if (path === '/' || path === '' || path === '/README' || path === '/README.md') {
                return;
            }

            // 已经带语言前缀（/zh/ 或 /en/）或用户手动选过，尊重现状
            if (new RegExp('^/' + ZH_PREFIX + '(/|$)').test(path)) return;
            if (/^\/en(\/|$)/.test(path)) return;
            if (savedLang()) return;

            // 没带前缀、没手动选过：按环境补前缀
            var target = detectByEnvironment();
            if (target === 'zh') {
                redirected = true;
                window.location.replace(
                    window.location.pathname + window.location.search + '#' + localizedPath(path, 'zh')
                );
            }
        }

        // ---------- 注入切换器 ----------
        function buildSwitcher() {
            // 幂等：mounted 可能多次触发
            if (document.getElementById('lang-selector')) return false;

            // 不能挂在 main 里：封面页时 docsify 会给 main 加 display:none，
            // 控件会跟着消失。统一挂到 body。
            var nav = document.querySelector('body > .app-nav');
            if (!nav) {
                var stray = document.querySelector('.app-nav');
                if (stray && stray.parentElement !== document.body) {
                    stray.parentElement.removeChild(stray);
                }
                nav = document.createElement('nav');
                nav.className = 'app-nav';
                document.body.appendChild(nav);
            }

            var wrap = document.createElement('ul');
            wrap.className = 'app-nav-list';

            // 语言切换：用按钮而不是 select，移动端更好点
            var li = document.createElement('li');
            li.className = 'lang-switch';
            li.innerHTML =
                '<button id="lang-selector" type="button" aria-label="Switch language">' +
                '<span class="lang-current"></span>' +
                '<svg viewBox="0 0 20 20" width="12" height="12" fill="none" ' +
                'stroke="currentColor" stroke-width="1.8" stroke-linecap="round">' +
                '<path d="M4 7l6 6 6-6"/></svg>' +
                '</button>' +
                '<ul class="lang-menu" role="menu">' +
                '<li><button type="button" data-lang="en">' + LABELS.en + '</button></li>' +
                '<li><button type="button" data-lang="zh">' + LABELS.zh + '</button></li>' +
                '</ul>';
            wrap.appendChild(li);

            // 只清掉语言切换器，保留 theme 插件可能已插入的按钮
            var existing = nav.querySelector('.lang-switch');
            if (existing) existing.parentElement.removeChild(existing);

            var list = nav.querySelector('.app-nav-list');
            if (list) {
                list.appendChild(li);
            } else {
                nav.appendChild(wrap);
            }

            var btn = li.querySelector('#lang-selector');
            var menu = li.querySelector('.lang-menu');
            var currentLabel = li.querySelector('.lang-current');
            function syncLabel() {
                var lang = langOf();
                currentLabel.textContent = LABELS[lang];
                document.documentElement.setAttribute('lang', HTML_LANG[lang] || 'en');
            }
            syncLabel();

            btn.addEventListener('click', function (e) {
                e.preventDefault();
                e.stopPropagation();
                li.classList.toggle('open');
            });

            // 点菜单项：切换语言
            menu.addEventListener('click', function (e) {
                var target = e.target.closest ? e.target.closest('[data-lang]') : null;
                if (!target) return;
                e.preventDefault();

                var lang = target.getAttribute('data-lang');
                saveLang(lang);
                li.classList.remove('open');

                var dest = localizedPath(currentPath(), lang);
                window.location.hash = '#' + dest;
                syncLabel();
            });

            // 点外面关闭菜单
            document.addEventListener('click', function (e) {
                if (!li.contains(e.target)) li.classList.remove('open');
            });

            return true;
        }

        // ---------- 生命周期 ----------
        hook.mounted(function () {
            maybeRedirect();
            buildSwitcher();
        });

        hook.doneEach(function () {
            // 路由切换后同步按钮上的语言名与 <html lang>
            var current = document.querySelector('.lang-current');
            if (current) {
                var lang = langOf();
                current.textContent = LABELS[lang];
                document.documentElement.setAttribute('lang', HTML_LANG[lang] || 'en');
            }
            // 标题与 meta description 随语言变化
            if (typeof D.refreshMeta === 'function') D.refreshMeta();
        });

        // 暴露给其它插件/调试使用
        D.i18n = {
            current: function () { return langOf(); },
            detect: detectByEnvironment,
            localizedPath: localizedPath,
            stripLang: stripLang
        };
    });

})();
