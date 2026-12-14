/* ============================================================
 *  Document · 插件：footnote
 * ============================================================
 *  功能开关：features.config.js 里的 `常驻`
 *  由 core/bootstrap.js 统一注册，关闭时本文件不会被加载。
 * ============================================================ */

(function () {
    'use strict';

    if (!window.Document) {
        console.warn('[Document] bootstrap.js 未加载，跳过插件：footnote');
        return;
    }

    Document.register('footnote', null,                     function(hook, vm) {
                        hook.beforeEach(function (html) {
                            // 渲染前仅处理脚注“引用”，并避免匹配定义行 [^x]:
                            html = html.replace(/\[\^([^\]]+)\](?!:)/g, '<sup class="footnote-ref"><a href="#fn-$1" data-footnote-ref="$1" id="fnref-$1">$1</a></sup>');
                            return html;
                        });

                        // 渲染后处理脚注“定义”，保留 Markdown 已生成的外链等 HTML
                        hook.afterEach(function (html, next) {
                            try {
                                html = html.replace(/<p>\s*\[\^([^\]]+)\]:\s*([\s\S]*?)<\/p>/g, function(_, id, content) {
                                    return '<div class="footnote" id="fn-' + id + '"><p>' + content + ' <a href="#fnref-' + id + '">↩</a></p></div>';
                                });
                            } catch (e) { /* 忽略 */ }
                            next(html);
                        });

                        hook.doneEach(function () {
                            try {
                                // 作品集缩略图：docsify 会按当前路由重写相对路径，
                                // 这里用站点根拼绝对路径，避免拼成 showcase/showcase/...
                                var imgs = document.querySelectorAll('.markdown-section img[data-thumb]');
                                for (var ti = 0; ti < imgs.length; ti++) {
                                    var img = imgs[ti];
                                    if (img.getAttribute('src')) continue;
                                    var key = img.getAttribute('data-thumb');
                                    if (!key) continue;
                                    img.src = new URL(
                                        'showcase/thumbs/' + key + '.jpg',
                                        document.baseURI
                                    ).href;
                                    img.addEventListener('error', function () {
                                        this.style.visibility = 'hidden';
                                    });
                                }
                            } catch (e) {}
                        });

                        hook.doneEach(function () {
                            try {
                                // 重新绑定点击事件，拦截脚注链接，平滑滚动到同页目标
                                var prev = window.__footnoteContainer;
                                var prevHandler = window.__footnoteHandler;
                                if (prev && prevHandler) {
                                    prev.removeEventListener('click', prevHandler, true);
                                }

                                var container = document.querySelector('.markdown-section');
                                if (!container) return;

                                var handler = function (e) {
                                    var a = e.target && e.target.closest ? e.target.closest('a') : null;
                                    if (!a) return;
                                    var href = a.getAttribute('href') || '';
                                    if (!/^#(fn-|fnref-)/.test(href)) return;
                                    var targetId = href.slice(1);
                                    var el = document.getElementById(targetId);
                                    if (!el) return;
                                    e.preventDefault();
                                    e.stopPropagation();
                                    try { el.scrollIntoView({ behavior: 'smooth', block: 'start' }); }
                                    catch (_) { el.scrollIntoView(true); }
                                };

                                container.addEventListener('click', handler, true);
                                window.__footnoteContainer = container;
                                window.__footnoteHandler = handler;
                            } catch (e) {
                                // 忽略脚注绑定中的异常
                            }
                        });
                    });

})();
