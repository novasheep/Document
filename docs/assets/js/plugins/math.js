/* ============================================================
 *  Document · 插件：math
 * ============================================================
 *  功能开关：features.config.js 里的 `math`
 *  由 core/bootstrap.js 统一注册，关闭时本文件不会被加载。
 * ============================================================ */

(function () {
    'use strict';

    if (!window.Document) {
        console.warn('[Document] bootstrap.js 未加载，跳过插件：math');
        return;
    }

    Document.register('math', 'math',                     function(hook) {
                        function renderMath(text) {
                            if (typeof katex === 'undefined') return text;
                            // 先处理块级 $$...$$（多行），再处理行内 $...$
                            text = text.replace(/\$\$([\s\S]+?)\$\$/g, function(_, expr) {
                                try {
                                    return '<div class="katex-block">' +
                                        katex.renderToString(expr.trim(), { throwOnError: false, displayMode: true }) +
                                        '</div>';
                                } catch (e) {
                                    return '<div class="katex-block katex-error">' + escapeHtml(expr) + '</div>';
                                }
                            });
                            text = text.replace(/\$([^$\n]+?)\$/g, function(_, expr) {
                                // 跳过纯数字（如货币金额）与空内容
                                if (!expr.trim() || /^\d+(\.\d+)?$/.test(expr.trim())) return _;
                                try {
                                    return katex.renderToString(expr.trim(), { throwOnError: false, displayMode: false });
                                } catch (e) {
                                    return '<span class="katex-error">' + escapeHtml(expr) + '</span>';
                                }
                            });
                            return text;
                        }

                        function escapeHtml(s) {
                            return String(s).replace(/[&<>"]/g, function(c) {
                                return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c];
                            });
                        }

                        hook.beforeEach(function(markdown) {
                            try {
                                return renderMath(markdown);
                            } catch (e) {
                                return markdown;
                            }
                        });

                        // 块级公式独立成行，去掉多余段落间距
                        hook.doneEach(function() {
                            document.querySelectorAll('.katex-block').forEach(function(el) {
                                if (el.parentNode && el.parentNode.tagName === 'P') {
                                    el.parentNode.style.margin = '18px 0';
                                }
                            });
                        });
                    });

})();
