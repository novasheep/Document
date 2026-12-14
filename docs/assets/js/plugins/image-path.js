/* ============================================================
 *  Document · 插件：image-path
 * ============================================================
 *  功能开关：features.config.js 里的 `常驻`
 *  由 core/bootstrap.js 统一注册，关闭时本文件不会被加载。
 * ============================================================ */

(function () {
    'use strict';

    if (!window.Document) {
        console.warn('[Document] bootstrap.js 未加载，跳过插件：image-path');
        return;
    }

    Document.register('image-path', null,                     function(hook, vm) {
                        function getRouteDir() {
                            var hash = decodeURIComponent(window.location.hash || '');
                            if (!hash || hash === '#/' || hash === '#') return '';
                            var path = hash.replace(/^#\//, '').replace(/(\?.*|#.*)/g, '');
                            if (path && !path.endsWith('/')) {
                                path = path.replace(/[^\/]*$/, '');
                            }
                            return path;
                        }

                        // 站点根目录：pathname 可能是 /Document/（Pages 子路径），
                        // 也可能是 /index.html（直接访问入口），必须统一成以 / 结尾的目录，
                        // 否则拼出来会变成 /index.htmlzh/... 这种坏路径。
                        function siteRoot() {
                            var path = window.location.pathname || '/';
                            if (!path.endsWith('/')) {
                                path = path.replace(/\/[^\/]*$/, '/');
                            }
                            return path;
                        }

                        hook.doneEach(function() {
                            try {
                                var routeDir = getRouteDir();
                                var base = window.location.origin + siteRoot() + routeDir;
                                var selector = '.markdown-section img:not([data-origin])';
                                var imgs = document.querySelectorAll(selector);
                                imgs.forEach(function(img) {
                                    var src = img.getAttribute('src');
                                    if (!src) return;
                                    // 跳过已是绝对路径或以 / 开头的路径
                                    if (/^(https?:)?\/\//i.test(src) || src.startsWith('/')) return;
                                    try {
                                        // 利用 URL 自动规范化 ./ 和 ../
                                        var abs = new URL(src, base).pathname;
                                        img.setAttribute('src', abs);
                                    } catch (e) {
                                        // 忽略单个元素的失败
                                    }
                                });
                            } catch (e) {
                                // 忽略整体处理失败，避免影响页面其他功能
                            }
                        });
                    });

})();
