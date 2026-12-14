/* ============================================================
 *  Document · 插件：language
 * ============================================================
 *  功能开关：features.config.js 里的 `i18n`
 *  由 core/bootstrap.js 统一注册，关闭时本文件不会被加载。
 * ============================================================ */

(function () {
    'use strict';

    if (!window.Document) {
        console.warn('[Document] bootstrap.js 未加载，跳过插件：language');
        return;
    }

    Document.register('language', 'i18n',                     function(hook, vm) {
                        hook.mounted(function() {
                            // 幂等：如果已经注入过就跳过（mounted 可能被多次触发）
                            if (document.getElementById('lang-selector')) return;

                            // 关键：不能挂在 main 里——封面页时 docsify 会给 main 加
                            // hidden（display:none），控件会跟着消失。统一挂到 body。
                            var nav = document.querySelector('body > .app-nav');
                            if (!nav) {
                                // 如果已有 .app-nav 但不在 body 下（docsify 放在 main 里），先摘掉
                                var stray = document.querySelector('.app-nav');
                                if (stray && stray.parentElement !== document.body) stray.parentElement.removeChild(stray);
                                nav = document.createElement('nav');
                                nav.className = 'app-nav';
                                document.body.appendChild(nav);
                            }

                            var langSwitcher = document.createElement('ul');
                            langSwitcher.className = 'app-nav-list';
                            langSwitcher.innerHTML = `
                                <li>
                                    <select id="lang-selector">
                                        <option value="">中文</option>
                                        <option value="en">English</option>
                                    </select>
                                </li>
                                <li>
                                    <button id="theme-toggle" type="button" aria-label="切换明暗模式"></button>
                                </li>
                            `;
                            nav.innerHTML = '';
                            nav.appendChild(langSwitcher);

                            // ---------- 全局明暗模式 ----------
                            var THEME_KEY = 'docsify-theme';
                            var SUN_ICON = '<svg viewBox="0 0 20 20" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"><circle cx="10" cy="10" r="4"/><path d="M10 2v2M10 16v2M2 10h2M16 10h2M4.3 4.3l1.4 1.4M14.3 14.3l1.4 1.4M15.7 4.3l-1.4 1.4M5.7 14.3l-1.4 1.4"/></svg>';
                            var MOON_ICON = '<svg viewBox="0 0 20 20" width="16" height="16" fill="currentColor"><path d="M12.5 2.5a7.5 7.5 0 1 0 5 13 8.5 8.5 0 0 1-5-13z"/></svg>';

                            var themeBtn = document.getElementById('theme-toggle');

                            function applyTheme(dark) {
                                document.body.classList.toggle('theme-dark', dark);
                                document.documentElement.classList.toggle('dark-scheme', dark);
                                themeBtn.innerHTML = dark ? SUN_ICON : MOON_ICON;
                                themeBtn.setAttribute('aria-label', dark ? '切换到白天模式' : '切换到黑夜模式');
                                try { localStorage.setItem(THEME_KEY, dark ? 'dark' : 'light'); } catch (e) {}
                                // 同步 giscus 主题
                                var frame = document.querySelector('iframe.giscus-frame');
                                if (frame && frame.contentWindow) {
                                    frame.contentWindow.postMessage(
                                        { giscus: { setConfig: { theme: dark ? 'dark' : 'light' } } },
                                        'https://giscus.app'
                                    );
                                }
                            }

                            // 初始：默认白天模式；上次选过深色则恢复
                            var saved = 'light';
                            try { saved = localStorage.getItem(THEME_KEY) || 'light'; } catch (e) {}
                            applyTheme(saved === 'dark');

                            themeBtn.addEventListener('click', function() {
                                applyTheme(!document.body.classList.contains('theme-dark'));
                            });

                            // 监听语言切换
                            var selector = document.getElementById('lang-selector');
                            selector.addEventListener('change', function(e) {
                                var lang = e.target.value;
                                var currentPath = location.hash.replace('#/', '');

                                if (lang === '') {
                                    // 切换到中文
                                    if (currentPath.startsWith('en/')) {
                                        location.hash = '#/' + currentPath.replace('en/', '');
                                    } else {
                                        location.hash = '#/';
                                    }
                                } else {
                                    // 切换到英文
                                    if (currentPath === '' || currentPath === '/') {
                                        location.hash = '#/en/';
                                    } else if (currentPath.startsWith('en/')) {
                                        // 已经在英文页面
                                        return;
                                    } else {
                                        location.hash = '#/en/' + currentPath;
                                    }
                                }
                            });

                            // 根据当前路径设置选择器状态
                            function updateSelector() {
                                var currentPath = location.hash.replace('#/', '');
                                if (currentPath.startsWith('en/')) {
                                    selector.value = 'en';
                                } else {
                                    selector.value = '';
                                }
                            }

                            updateSelector();

                            // 监听路由变化
                            window.addEventListener('hashchange', updateSelector);
                        });
                    });

})();
