/* ============================================================
 *  Document · 插件：feature-guards
 * ============================================================
 *  由 core/bootstrap.js 统一注册（常驻，无开关）。
 *
 *  有些开关不控制「代码是否加载」，而是控制「某个区域要不要出现」：
 *    · statistics → 统计页入口与首页统计卡片
 *    · portfolio  → 作品集侧边栏分组
 *    · tags       → 标签页入口
 *    · archive    → 归档页入口
 *    · footer     → 页脚
 *
 *  这些如果没人读取，开关就成了摆设。这个插件负责落实它们：
 *  渲染完成后，按开关隐藏/补齐对应区域。
 * ============================================================ */

(function () {
    'use strict';

    if (!window.Document) {
        console.warn('[Document] bootstrap.js 未加载，跳过插件：feature-guards');
        return;
    }

    Document.register('feature-guards', null, function (hook) {
        var D = Document;
        var feat = D.features;
        var cfg = D.config;

        // 侧边栏里指向某类页面的链接，按开关决定是否移除
        var ROUTES_BY_FEATURE = {
            statistics: ['/stats/', '/stats/README.md', '/zh/stats/', '/zh/stats/README.md'],
            portfolio: ['/showcase/', '/showcase/README.md', '/zh/showcase/', '/zh/showcase/README.md'],
            tags: ['/blog/tags.md', '/zh/blog/tags.md'],
            archive: ['/blog/2026/', '/blog/archive', '/zh/blog/2026/']
        };

        // 从侧边栏里摘掉被关闭功能的入口
        function pruneSidebar() {
            var nav = document.querySelector('.sidebar-nav');
            if (!nav) return;

            Object.keys(ROUTES_BY_FEATURE).forEach(function (key) {
                if (feat[key] !== false) return;
                var routes = ROUTES_BY_FEATURE[key];
                nav.querySelectorAll('a').forEach(function (a) {
                    var href = a.getAttribute('href') || '';
                    for (var i = 0; i < routes.length; i++) {
                        if (href.indexOf(routes[i]) !== -1) {
                            var li = a.closest('li');
                            if (li) li.parentElement.removeChild(li);
                            break;
                        }
                    }
                });
            });
        }

        // 页脚：按配置渲染，关闭时不显示
        function renderFooter() {
            var existing = document.getElementById('doc-footer');
            if (existing) existing.parentElement.removeChild(existing);

            var footer = cfg.footer || {};
            if (feat.footer === false || footer.enabled === false) return;

            // 文案为空时不渲染：以前这里会回退到默认版权行，
            // 导致清空 text 反而冒出「© 年份 站点名」，与「不要页脚文字」的意图相反。
            var raw = String(footer.text || '').trim();
            var links = footer.links || [];
            if (!raw && !links.length) return;

            var section = document.querySelector('.markdown-section');
            if (!section) return;

            var year = new Date().getFullYear();
            var text = raw
                .replace(/\{year\}/g, String(year))
                .replace(/\{name\}/g, cfg.site.name)
                .replace(/\{owner\}/g, (cfg.repository && cfg.repository.owner) || '');

            var box = document.createElement('div');
            box.id = 'doc-footer';
            box.className = 'doc-footer';

            if (text) {
                var p = document.createElement('p');
                p.textContent = text;
                box.appendChild(p);
            }

            if (links.length) {
                var row = document.createElement('p');
                row.className = 'doc-footer-links';
                links.forEach(function (item, idx) {
                    if (!item || !item.url) return;
                    if (idx > 0) row.appendChild(document.createTextNode(' · '));
                    var a = document.createElement('a');
                    a.href = item.url;
                    a.textContent = item.label || item.url;
                    row.appendChild(a);
                });
                box.appendChild(row);
            }

            section.appendChild(box);
        }

        // 封面页导航控制：封面页（根路径 #/）只显示封面本身的大按钮，
        // 不显示右上角的语言切换与明暗模式按钮；进入内容页后恢复。
        function isCoverPage() {
            var hash = window.location.hash || '';
            if (hash === '' || hash === '#') return true;
            var path = hash.replace(/^#/, '').split('?')[0];
            return path === '/' || path === '';
        }

        function syncTopControls() {
            var nav = document.querySelector('body > .app-nav');
            if (!nav) return;
            nav.style.display = isCoverPage() ? 'none' : '';
        }

        hook.doneEach(function () {
            pruneSidebar();
            renderFooter();
            syncTopControls();
        });

        hook.mounted(function () {
            syncTopControls();
        });
    });

})();
