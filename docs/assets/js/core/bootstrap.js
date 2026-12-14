/* ============================================================
 *  Document · 核心引导
 * ============================================================
 *  职责：
 *   1. 合并配置、补默认值、解析部署路径；
 *   2. 把配置注入成 CSS 变量与页面 meta；
 *   3. 按 features.config.js 的开关，按需加载插件与第三方依赖；
 *   4. 给插件提供统一的注册与销毁机制，避免路由切换重复绑定。
 *
 *  这个文件必须在所有插件之前加载，且必须在 docsify 之前执行完
 *  配置计算部分。
 * ============================================================ */

(function (window, document) {
    'use strict';

    var VERSION = '1.0.0';

    // ---------- 默认值 ----------
    var DEFAULTS = {
        site: {
            name: 'Document',
            description: '',
            tagline: '',
            language: 'zh-CN',
            logo: './logo.svg'
        },
        author: { name: '', bio: '', avatar: '', github: '', email: '' },
        repository: { owner: '', name: '', branch: 'main' },
        theme: { mode: 'auto', primaryColor: '#42b883', darkModeToggle: true, sidebarWidth: '300px' },
        deploy: { baseUrl: '', subPath: '' },
        navigation: { pagination: true, expandActive: true, collapsibleGroups: true, auto2top: true },
        footer: { enabled: true, text: '© {year} {name}', links: [] }
    };

    var FEATURE_DEFAULTS = {
        search: true, sidebarFold: true, tableEnhance: true, codeEnhance: true,
        math: true, mermaid: true, wordCount: true, zoomImage: true,
        pagination: true, darkMode: true, i18n: true,
        statistics: true, portfolio: true, tags: true, archive: true,
        footer: true, rss: false, sitemap: false
    };

    // 集成功能默认值：评论 / 编辑 / 音乐。它们与核心阅读功能分开存放，
    // 但最终合并进 features，插件仍然只从 Document.features 读取。
    var INTEGRATION_DEFAULTS = {
        comments: true,
        onlineEditor: true,
        music: true
    };

    var SERVICE_DEFAULTS = {
        giscus: { repo: '', repoId: '', category: 'Announcements', categoryId: '' },
        oauth: { clientId: '', exchangeUrl: '', allowPublicProxy: false, scope: 'public_repo' },
        music: { api: '', localPlaylist: './assets/music/local.json', onlineSearch: false, account: false }
    };

    // ---------- 深合并：只合并一层就够了，配置都是扁平的 ----------
    function merge(base, extra) {
        var out = {};
        var key;
        for (key in base) {
            if (Object.prototype.hasOwnProperty.call(base, key)) out[key] = base[key];
        }
        for (key in extra) {
            if (!Object.prototype.hasOwnProperty.call(extra, key)) continue;
            var value = extra[key];
            if (value === undefined || value === null) continue;
            // 嵌套对象合并一层
            if (typeof value === 'object' && !Array.isArray(value) &&
                typeof out[key] === 'object' && out[key] !== null && !Array.isArray(out[key])) {
                out[key] = merge(out[key], value);
            } else {
                out[key] = value;
            }
        }
        return out;
    }

    var siteConfig = merge(DEFAULTS, window.DOCUMENT_CONFIG || {});
    var features = merge(FEATURE_DEFAULTS, window.DOCUMENT_FEATURES || {});
    var services = merge(SERVICE_DEFAULTS, window.DOCUMENT_SERVICES || {});
    // 集成开关（integrations.config.js）合并进 features，插件读取方式不变
    features = merge(features, merge(INTEGRATION_DEFAULTS, window.DOCUMENT_INTEGRATIONS || {}));

    // ---------- 解析部署根地址 ----------
    // GitHub Pages 项目站的地址形如 https://user.github.io/repo/
    // 本地预览是 http://localhost:3000/
    function resolveBaseUrl() {
        var configured = siteConfig.deploy.baseUrl;
        if (configured) {
            return configured.charAt(configured.length - 1) === '/' ? configured : configured + '/';
        }
        var path = window.location.pathname || '/';
        // 去掉末尾的文件名，只保留目录
        if (path.charAt(path.length - 1) !== '/') {
            path = path.replace(/\/[^\/]*$/, '/');
        }
        return window.location.origin + path;
    }

    var baseUrl = resolveBaseUrl();

    // ---------- 相对站点根的路径 ----------
    // 插件里拼资源地址统一走这里，保证子路径部署不会 404
    function assetUrl(path) {
        var clean = String(path || '').replace(/^\.?\//, '');
        return baseUrl + clean;
    }

    // ---------- 按需加载脚本 ----------
    // 同一个 URL 只加载一次；失败不阻塞其它功能
    var loading = {};

    function loadScript(url, attrs) {
        if (loading[url]) return loading[url];

        loading[url] = new Promise(function (resolve, reject) {
            var script = document.createElement('script');
            script.src = url;
            script.async = true;
            if (attrs) {
                Object.keys(attrs).forEach(function (k) {
                    script.setAttribute(k, attrs[k]);
                });
            }
            script.onload = function () { resolve(url); };
            script.onerror = function () {
                // 加载失败：标记为已完成但记录，避免反复重试拖慢页面
                if (window.console && console.warn) {
                    console.warn('[Document] 资源加载失败，该功能已跳过：' + url);
                }
                resolve(null);
            };
            document.head.appendChild(script);
        });
        return loading[url];
    }

    function loadCss(url) {
        var id = 'css:' + url;
        if (loading[id]) return loading[id];
        loading[id] = new Promise(function (resolve) {
            var link = document.createElement('link');
            link.rel = 'stylesheet';
            link.href = url;
            link.onload = function () { resolve(url); };
            link.onerror = function () { resolve(null); };
            document.head.appendChild(link);
        });
        return loading[id];
    }

    // ---------- 注入主题变量 ----------
    function applyTheme() {
        var root = document.documentElement;
        var theme = siteConfig.theme;

        root.style.setProperty('--theme-color', theme.primaryColor);
        if (theme.sidebarWidth) {
            root.style.setProperty('--sidebar-width', theme.sidebarWidth);
        }

        // 初始模式：auto 跟随系统
        var stored = null;
        try { stored = localStorage.getItem('docsify-theme'); } catch (e) {}

        var mode = theme.mode || 'auto';
        var dark;
        if (stored === 'dark' || stored === 'light') {
            dark = stored === 'dark';
        } else if (mode === 'dark') {
            dark = true;
        } else if (mode === 'light') {
            dark = false;
        } else {
            dark = !!(window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches);
        }

        root.classList.toggle('dark-scheme', dark);
        document.documentElement.setAttribute('data-theme-mode', mode);
    }

    // ---------- 当前语言与本地化文案 ----------
    // 语言前缀约定：中文在 /zh/，其余一律视为默认语言（英文）
    function currentLang() {
        var path = window.location.hash || '';
        path = path.replace(/^#/, '').split('?')[0];
        return /^\/zh(\/|$)/.test(path) ? 'zh' : 'en';
    }

    // 取某个字段的本地化值：优先 localized[lang]，回退到 site 本身
    function localized(field) {
        var lang = currentLang();
        var loc = (siteConfig.localized && siteConfig.localized[lang]) || {};
        if (loc[field] !== undefined && loc[field] !== '') return loc[field];
        return (siteConfig.site && siteConfig.site[field]) || '';
    }

    // ---------- 注入 meta 与标题 ----------
    function applyMeta() {
        var tagline = localized('tagline');
        var desc = localized('description');

        document.title = siteConfig.site.name + (tagline ? ' · ' + tagline : '');

        var meta = document.querySelector('meta[name="description"]');
        if (!meta) {
            meta = document.createElement('meta');
            meta.setAttribute('name', 'description');
            document.head.appendChild(meta);
        }
        meta.setAttribute('content', desc || siteConfig.site.name);

        // 语言标记：让浏览器与屏幕阅读器知道当前页语言
        document.documentElement.setAttribute(
            'lang',
            currentLang() === 'zh' ? 'zh-CN' : (siteConfig.site.language || 'en')
        );
    }

    // ---------- 插件注册表 ----------
    // 插件通过 Document.register(name, featureKey, factory) 注册。
    //
    // 关键时序问题：docsify-config.js 里用 document.write 注入的插件脚本，
    // 会在 docsify-config.js 自身执行完之后才执行。也就是说组装
    // $docsify.plugins 的那一刻，registry 还是空的。
    //
    // 解法：注册时如果 $docsify 已经存在，就直接把工厂推进 plugins 数组。
    // 这样无论插件脚本先执行还是后执行，都一定会进到 docsify 的插件列表里。
    var registry = [];
    var registered = {};

    function syncIntoDocsify(factory) {
        var d = window.$docsify;
        if (!d) return;
        if (!Array.isArray(d.plugins)) d.plugins = [];
        if (d.plugins.indexOf(factory) === -1) d.plugins.push(factory);
    }

    function register(name, featureKey, factory) {
        if (registered[name]) return;   // 防止重复注册
        registered[name] = true;
        registry.push({ name: name, feature: featureKey, factory: factory });
        // $docsify 若已建好（正常情况），立刻同步进去
        syncIntoDocsify(factory);
    }

    // ---------- 路由生命周期 ----------
    // 统一管理需要在路由切换时清理的东西，避免重复绑定与内存泄漏
    var disposers = [];

    function onNavigate(fn) {
        disposers.push(fn);
    }

    function disposeAll() {
        while (disposers.length) {
            var fn = disposers.pop();
            try { fn(); } catch (e) {}
        }
    }

    window.Document = {
        version: VERSION,
        config: siteConfig,
        features: features,
        services: services,
        baseUrl: baseUrl,
        assetUrl: assetUrl,
        loadScript: loadScript,
        loadCss: loadCss,
        register: register,
        onNavigate: onNavigate,
        disposeAll: disposeAll,

        // 给参数化配置用的派生值
        get repoFull() {
            var r = siteConfig.repository;
            return r.owner && r.name ? (r.owner + '/' + r.name) : '';
        },
        get branch() {
            return siteConfig.repository.branch || 'main';
        },

        // 是否开启某个功能
        enabled: function (key) {
            return features[key] === true;
        },

        // 当前语言与本地化文案（供插件使用）
        lang: currentLang,
        localized: localized,
        // 语言切换后刷新标题与 meta
        refreshMeta: applyMeta,

        // 内部使用：按注册顺序返回启用的插件工厂
        activePlugins: function () {
            return registry.filter(function (item) {
                // feature 为 null 表示常驻插件
                return item.feature === null || features[item.feature] === true;
            });
        },

        _registry: registry
    };

    // 尽早应用主题，避免刷新闪白
    applyTheme();
    applyMeta();

    // 监听系统主题变化（mode=auto 时才跟随）
    if (window.matchMedia) {
        try {
            window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', function () {
                if ((siteConfig.theme.mode || 'auto') !== 'auto') return;
                try {
                    if (localStorage.getItem('docsify-theme')) return;
                } catch (e) {}
                document.documentElement.classList.toggle(
                    'dark-scheme',
                    window.matchMedia('(prefers-color-scheme: dark)').matches
                );
            });
        } catch (e) {}
    }

})(window, document);
