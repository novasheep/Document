/* ============================================================
 *  Document · 插件：comments
 * ============================================================
 *  功能开关：features.config.js 里的 `comments`
 *  由 core/bootstrap.js 统一注册，关闭时本文件不会被加载。
 * ============================================================ */

(function () {
    'use strict';

    if (!window.Document) {
        console.warn('[Document] bootstrap.js 未加载，跳过插件：comments');
        return;
    }

    Document.register('comments', 'comments',                     function(hook, vm) {
                        // 在 https://giscus.app 生成的配置，统一来自 config/services.config.js
                        // 未填 repoId / categoryId 时显示占位提示，不会加载 giscus。
                        var SVC = Document.services.giscus;
                        var GISCUS = {
                            enabled: true,
                            repo: SVC.repo,
                            repoId: SVC.repoId,
                            category: SVC.category,
                            categoryId: SVC.categoryId,
                            // docsify 用 hash 路由，location.pathname 恒为站点根路径，
                            // 因此不能用 pathname 映射，改用 specific + 自定义 data-term
                            mapping: SVC.mapping || 'specific',
                            strict: SVC.strict,
                            reactionsEnabled: '1',
                            emitMetadata: '0',
                            inputPosition: SVC.inputPosition || 'top',
                            // 主题跟随全局明暗模式，切换时由 postMessage 同步
                            theme: document.body.classList.contains('theme-dark') ? 'dark' : 'light',
                            lang: SVC.lang || 'zh-CN',
                            loading: 'lazy'
                        };

                        // 当前路由（去掉查询串与锚点），用作 discussion 的 term
                        function routePath() {
                            var hash = window.location.hash || '#/';
                            var path = hash.replace(/^#/, '');
                            if (!path) path = '/';
                            path = path.split('?')[0];
                            if (!path.startsWith('/')) path = '/' + path;
                            return path || '/';
                        }

                        function buildPlaceholder() {
                            // 占位提示跟随当前语言，双语站点两边都能看懂
                            var zh = Document.lang && Document.lang() === 'zh';
                            var guide = zh
                                ? '#/zh/guide/features/comment'
                                : '#/guide/features/comment';
                            if (zh) {
                                return '' +
                                    '<div class="giscus-wrap">' +
                                    '<div class="giscus-title">💬 评论与讨论</div>' +
                                    '<div class="giscus-placeholder">' +
                                    '评论区尚未启用：先在仓库里开启 <strong>Discussions</strong>，' +
                                    '再到 <a href="https://giscus.app" target="_blank" rel="noopener">giscus.app</a> ' +
                                    '拿到 <code>repoId</code> 与 <code>categoryId</code>，' +
                                    '填入 <code>docs/config/services.config.js</code> 的 <code>giscus</code> 段，' +
                                    '并在 <code>docs/config/features.config.js</code> 里把 ' +
                                    '<code>comments</code> 设为 <code>true</code>。' +
                                    '详细步骤见 <a href="' + guide + '">评论配置指南</a>。' +
                                    '</div></div>';
                            }
                            return '' +
                                '<div class="giscus-wrap">' +
                                '<div class="giscus-title">💬 Comments</div>' +
                                '<div class="giscus-placeholder">' +
                                'Comments are not enabled. Turn on <strong>Discussions</strong> in the ' +
                                'repository, get <code>repoId</code> and <code>categoryId</code> from ' +
                                '<a href="https://giscus.app" target="_blank" rel="noopener">giscus.app</a>, ' +
                                'put them in the <code>giscus</code> section of ' +
                                '<code>docs/config/services.config.js</code>, then set ' +
                                '<code>comments</code> to <code>true</code> in ' +
                                '<code>docs/config/features.config.js</code>. ' +
                                'Full steps: <a href="' + guide + '">comments guide</a>.' +
                                '</div></div>';
                        }

                        function mountGiscus(container, term) {
                            if (!GISCUS.enabled || !GISCUS.repoId || !GISCUS.categoryId) {
                                container.innerHTML = buildPlaceholder();
                                return;
                            }

                            container.innerHTML = '<div class="giscus-wrap">' +
                                '<div class="giscus-title">💬 评论与讨论</div>' +
                                '<div class="giscus"></div></div>';

                            var holder = container.querySelector('.giscus');
                            if (!holder) return;

                            // 注意：giscus 从 document.currentScript.dataset 读取配置，
                            // data-* 必须写在 <script> 上，写在容器 div 上不生效。
                            var script = document.createElement('script');
                            script.src = 'https://giscus.app/client.js';
                            script.async = true;
                            script.crossOrigin = 'anonymous';

                            var attrs = {
                                repo: GISCUS.repo,
                                'repo-id': GISCUS.repoId,
                                category: GISCUS.category,
                                'category-id': GISCUS.categoryId,
                                mapping: GISCUS.mapping,
                                term: term,
                                strict: GISCUS.strict,
                                'reactions-enabled': GISCUS.reactionsEnabled,
                                'emit-metadata': GISCUS.emitMetadata,
                                'input-position': GISCUS.inputPosition,
                                theme: GISCUS.theme,
                                lang: GISCUS.lang,
                                loading: GISCUS.loading
                            };
                            Object.keys(attrs).forEach(function(key) {
                                script.setAttribute('data-' + key, attrs[key]);
                            });

                            holder.appendChild(script);
                        }

                        // 记录已挂载的路由，避免同一页面重复注入脚本
                        var mountedFor = null;

                        hook.doneEach(function() {
                            try {
                                var section = document.querySelector('.markdown-section');
                                if (!section) return;

                                var path = routePath();

                                // 封面页与统计页不显示评论
                                if (path === '/' && document.querySelector('.cover')) return;
                                // 统计页不显示评论（双语：/stats/ 与 /zh/stats/）
                            if (/^\/(zh\/)?stats\//.test(path)) return;

                                var old = document.getElementById('page-comments');
                                if (old) old.parentNode.removeChild(old);

                                // 路由未变且容器仍在，无需重建
                                if (mountedFor === path && document.querySelector('.giscus')) return;

                                var box = document.createElement('div');
                                box.id = 'page-comments';
                                section.appendChild(box);
                                mountGiscus(box, path);
                                mountedFor = path;
                            } catch (e) {
                                // 评论加载失败不影响正文
                            }
                        });
                    });

})();
