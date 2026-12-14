/* ============================================================
 *  Document · 插件：theme
 * ============================================================
 *  功能开关：features.config.js 里的 `darkMode`
 *  由 core/bootstrap.js 统一注册，关闭时本文件不会被加载。
 *
 *  职责：
 *   1. 在顶部导航注入深色模式切换按钮
 *   2. 记住用户选择（localStorage）
 *   3. 切换时同步 giscus iframe 的主题
 *
 *  初始主题在 core/bootstrap.js 里就已应用（避免闪白），
 *  这里只负责「按钮」与「切换」。
 * ============================================================ */

(function () {
    'use strict';

    if (!window.Document) {
        console.warn('[Document] bootstrap.js 未加载，跳过插件：theme');
        return;
    }

    Document.register('theme', 'darkMode', function (hook) {
        var D = Document;
        var cfg = D.config.theme || {};
        var THEME_KEY = 'docsify-theme';

        if (cfg.darkModeToggle === false) return;

        var SUN_ICON = '<svg viewBox="0 0 20 20" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"><circle cx="10" cy="10" r="4"/><path d="M10 2v2M10 16v2M2 10h2M16 10h2M4.3 4.3l1.4 1.4M14.3 14.3l1.4 1.4M15.7 4.3l-1.4 1.4M5.7 14.3l-1.4 1.4"/></svg>';
        var MOON_ICON = '<svg viewBox="0 0 20 20" width="16" height="16" fill="currentColor"><path d="M12.5 2.5a7.5 7.5 0 1 0 5 13 8.5 8.5 0 0 1-5-13z"/></svg>';

        function isDark() {
            return document.body.classList.contains('theme-dark');
        }

        function applyTheme(dark) {
            document.body.classList.toggle('theme-dark', dark);
            document.documentElement.classList.toggle('dark-scheme', dark);

            var btn = document.getElementById('theme-toggle');
            if (btn) {
                btn.innerHTML = dark ? SUN_ICON : MOON_ICON;
                btn.setAttribute('aria-label', dark ? '切换到白天模式' : '切换到黑夜模式');
            }

            try {
                localStorage.setItem(THEME_KEY, dark ? 'dark' : 'light');
            } catch (e) { }

            // 同步 giscus 主题（评论未启用时这里什么也不会发生）
            var frame = document.querySelector('iframe.giscus-frame');
            if (frame && frame.contentWindow) {
                try {
                    frame.contentWindow.postMessage(
                        { giscus: { setConfig: { theme: dark ? 'dark' : 'light' } } },
                        'https://giscus.app'
                    );
                } catch (e) { }
            }
        }

        // ---------- 注入按钮 ----------
        // 关键：不假设 .app-nav 已存在，也不假设 language 插件先执行。
        // 每次调用都检查并补齐，确保按钮最终一定在导航里。
        function buildToggle() {
            if (document.getElementById('theme-toggle')) return;

            var nav = document.querySelector('body > .app-nav');
            if (!nav) {
                // 若 docsify 把 nav 放在了 main 里（封面页会隐藏 main），先搬出来
                var stray = document.querySelector('.app-nav');
                if (stray) {
                    stray.parentElement.removeChild(stray);
                    nav = stray;
                    document.body.appendChild(nav);
                } else {
                    nav = document.createElement('nav');
                    nav.className = 'app-nav';
                    document.body.appendChild(nav);
                }
            }

            var list = nav.querySelector('.app-nav-list');
            if (!list) {
                list = document.createElement('ul');
                list.className = 'app-nav-list';
                nav.appendChild(list);
            }

            var li = document.createElement('li');
            li.className = 'theme-switch';
            li.innerHTML = '<button id="theme-toggle" type="button" ' +
                'aria-label="切换明暗模式"></button>';
            list.appendChild(li);

            var btn = li.querySelector('#theme-toggle');
            // 初始态与 bootstrap 已应用的状态保持一致
            var dark = document.documentElement.classList.contains('dark-scheme') || isDark();
            applyTheme(dark);

            btn.addEventListener('click', function () {
                applyTheme(!isDark());
            });
        }

        hook.mounted(function () {
            buildToggle();
            // 语言插件可能在稍后重建导航，补一次
            setTimeout(buildToggle, 0);
            setTimeout(buildToggle, 200);
        });

        hook.doneEach(function () {
            // 封面页会重建 .app-nav，这里补回按钮
            buildToggle();
            var dark = document.documentElement.classList.contains('dark-scheme');
            document.body.classList.toggle('theme-dark', dark);
        });
    });

})();
