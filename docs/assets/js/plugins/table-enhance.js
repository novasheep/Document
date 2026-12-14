/* ============================================================
 *  Document · 插件：table-enhance
 * ============================================================
 *  功能开关：features.config.js 里的 `tableEnhance`
 *  由 core/bootstrap.js 统一注册，关闭时本文件不会被加载。
 * ============================================================ */

(function () {
    'use strict';

    if (!window.Document) {
        console.warn('[Document] bootstrap.js 未加载，跳过插件：table-enhance');
        return;
    }

    Document.register('table-enhance', 'tableEnhance',                     function(hook) {
                        var NUMERIC = /^[-+]?[\d,]+(\.\d+)?%?$/;

                        function enhanceTable(table) {
                            if (!table) return false;
                            var rows = Array.prototype.slice.call(table.querySelectorAll('tr'));
                            var grid = [];
                            var touched = false;

                            rows.forEach(function(tr) {
                                var cells = Array.prototype.slice.call(tr.children);
                                var line = [];
                                var merges = [];

                                cells.forEach(function(cell) {
                                    if (cell.dataset.mergedAway === '1') { line.push(null); return; }

                                    var raw = (cell.textContent || '').trim();

                                    // ^ 表示与上一行的同一列合并（先记下来，循环结束后统一处理，
                                    // 避免边遍历边删节点导致索引错乱）
                                    if (raw === '^') {
                                        merges.push({ cell: cell, col: line.length });
                                        line.push(cell);
                                        return;
                                    }

                                    // 纯数字自动右对齐。
                                    // docsify 会给每个 td 写 align="left"，所以只有显式
                                    // 居中/右对齐才跳过；表头 th 不参与。
                                    var alignAttr = cell.getAttribute('align');
                                    var explicitAlign = alignAttr === 'center' || alignAttr === 'right';
                                    if (cell.tagName === 'TD' && !explicitAlign &&
                                        NUMERIC.test(raw) && !cell.classList.contains('num')) {
                                        cell.classList.add('num');
                                        touched = true;
                                    }
                                    line.push(cell);
                                });

                                // 统一执行本行的合并
                                merges.forEach(function(m) {
                                    for (var r = grid.length - 1; r >= 0; r--) {
                                        var up = grid[r][m.col];
                                        if (up && up.tagName === m.cell.tagName && !up.dataset.mergedAway) {
                                            up.rowSpan = (up.rowSpan || 1) + 1;
                                            m.cell.dataset.mergedAway = '1';
                                            m.cell.remove();
                                            var i = line.indexOf(m.cell);
                                            if (i >= 0) line[i] = null;
                                            touched = true;
                                            break;
                                        }
                                    }
                                });

                                grid.push(line);
                            });
                            return touched;
                        }

                        function runAll() {
                            var tables = document.querySelectorAll('.markdown-section table');
                            var changed = false;
                            Array.prototype.forEach.call(tables, function(t) {
                                if (enhanceTable(t)) changed = true;
                            });
                            return changed;
                        }

                        // docsify 渲染时机不固定，这里三重兜底：
                        // doneEach 后立刻 / 稍后各跑一次，再用 MutationObserver 监听正文变化。
                        hook.doneEach(function() {
                            setTimeout(runAll, 0);
                            setTimeout(runAll, 120);
                            setTimeout(runAll, 400);
                        });
                        hook.mounted(function() {
                            var section = document.querySelector('.markdown-section');
                            if (!section) return;
                            var pending = null;
                            new MutationObserver(function() {
                                if (pending) return;
                                pending = setTimeout(function() {
                                    pending = null;
                                    runAll();
                                }, 80);
                            }).observe(section, { childList: true, subtree: true });
                        });
                    });

})();
