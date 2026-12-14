/* ============================================================
 *  Document · 插件：sidebar-fold
 * ============================================================
 *  功能开关：features.config.js 里的 `sidebarFold`
 *  由 core/bootstrap.js 统一注册，关闭时本文件不会被加载。
 * ============================================================ */

(function () {
    'use strict';

    if (!window.Document) {
        console.warn('[Document] bootstrap.js 未加载，跳过插件：sidebar-fold');
        return;
    }

    Document.register('sidebar-fold', 'sidebarFold', function (hook) {
        // 双层控制：
        //   features.config.js 的 sidebarFold        —— 这个插件整体是否加载
        //   site.config.js 的 navigation.collapsibleGroups —— 加载后是否允许折叠
        var NAV_CFG = Document.config.navigation || {};
        if (NAV_CFG.collapsibleGroups === false) return;
        if (Document.enabled && !Document.enabled('sidebarFold')) return;

        var STORE_KEY = 'docsify-nav-fold-v2';
                        var watchedNav = null;
                        var observer = null;

                        function load() {
                            try { return JSON.parse(localStorage.getItem(STORE_KEY) || '{}'); }
                            catch (e) { return {}; }
                        }

                        function save(obj) {
                            try { localStorage.setItem(STORE_KEY, JSON.stringify(obj)); } catch (e) {}
                        }

                        function titleOf(li) {
                            var label = li.getAttribute('data-fold-label');
                            if (label) return label;
                            var t = li.querySelector(':scope > .fold-title');
                            var a = li.querySelector(':scope > a');
                            return String(t ? t.textContent : (a ? a.textContent : ''))
                                .replace(/[▸▾]/g, '').replace(/\s+/g, ' ').trim();
                        }

                        // 稳定键：从根到当前分组的标题路径，侧边栏重排也不会串状态
                        function keyOf(li) {
                            var parts = [];
                            var node = li;
                            while (node && node.tagName === 'LI') {
                                parts.unshift(titleOf(node));
                                var parent = node.parentElement;
                                node = parent ? parent.closest('li') : null;
                            }
                            return parts.join(' / ');
                        }

                        // 0 = 一级分组，1 = 二级，以此类推
                        function depthOf(li) {
                            var d = 0;
                            var node = li;
                            while (node) {
                                var parent = node.parentElement;
                                node = parent ? parent.closest('li') : null;
                                if (node) d++;
                            }
                            return d;
                        }

                        // 把一个“带子列表的 li”改造成可折叠分组（幂等）
                        function prepare(li) {
                            if (li.getAttribute('data-fold-prepared') === '1') return;
                            var sub = li.querySelector(':scope > ul');
                            if (!sub || sub.classList.contains('app-sub-sidebar')) return;

                            var anchor = li.querySelector(':scope > a');
                            var label = '';
                            var removable = [];
                            for (var i = 0; i < li.childNodes.length; i++) {
                                var n = li.childNodes[i];
                                if (n === sub) break;
                                if (n.nodeType === 3) {
                                    label += n.textContent;
                                    removable.push(n);
                                } else if (n.nodeType === 1) {
                                    label += n.textContent;
                                    if (n !== anchor) removable.push(n);
                                }
                            }
                            label = label.replace(/\s+/g, ' ').trim();
                            if (!label) return;

                            li.setAttribute('data-fold-prepared', '1');
                            li.setAttribute('data-fold-label', label);
                            li.classList.add('fold-group');

                            var title = document.createElement('div');
                            title.className = 'fold-title';

                            if (anchor) {
                                // 有链接的分组：标题本身就是链接，右侧箭头单独负责展开/收起
                                anchor.classList.add('fold-link');
                                title.appendChild(anchor);
                            } else {
                                var text = document.createElement('span');
                                text.className = 'fold-text';
                                text.textContent = label;
                                title.appendChild(text);
                            }

                            var arrow = document.createElement('span');
                            arrow.className = 'fold-arrow';
                            arrow.setAttribute('role', 'button');
                            arrow.setAttribute('tabindex', '0');
                            arrow.setAttribute('aria-label', '展开或收起分组');
                            // 细 chevron（图2 风格），方向由 CSS 的 rotate 控制
                            arrow.innerHTML = '<svg viewBox="0 0 12 12" aria-hidden="true"><polyline points="4.5,2 8.5,6 4.5,10"/></svg>';
                            title.appendChild(arrow);

                            removable.forEach(function(n) { li.removeChild(n); });
                            li.insertBefore(title, sub);
                        }

                        // 根据“记忆状态 / 默认值 / 当前页”决定展开还是收起。
                        // 默认策略（“多的自动隐藏”）：
                        //   · 根级分组不折叠（图2 效果），永远展开、不显示箭头；
                        //   · 当前页所在的分组一定展开；
                        //   · 更深层级默认收起，避免长目录把侧边栏撑爆。
                        function applyState(li) {
                            if (!li.classList.contains('fold-group')) return;
                            var key = keyOf(li);
                            var store = load();
                            var hasActive = !!li.querySelector(':scope > ul .active');
                            var depth = depthOf(li);

                            li.classList.toggle('contains-active', hasActive);

                            // 根级：扁平展示，不折叠
                            if (depth === 0) {
                                li.classList.add('flat-group');
                                li.classList.remove('collapsed');
                                return;
                            }

                            var open;
                            if (hasActive) open = true;
                            else if (Object.prototype.hasOwnProperty.call(store, key)) open = !!store[key];
                            else open = false;

                            li.classList.toggle('collapsed', !open);
                        }

                        function build(nav) {
                            var root = nav.querySelector(':scope > ul');
                            if (!root) return;

                            var lis = Array.prototype.slice.call(nav.querySelectorAll('li'));
                            // 由深到浅处理：内层先建好标题，外层取文字时就不会把内层标题算进去
                            lis.slice().reverse().forEach(prepare);
                            lis.forEach(applyState);
                        }

                        function onNavClick(e) {
                            var title = e.target.closest ? e.target.closest('.fold-title') : null;
                            if (!title) return;
                            var li = title.closest('li');
                            if (!li) return;

                            // 根级分组不可折叠（图2 效果）：没有箭头，点了也不收起
                            if (li.classList.contains('flat-group')) return;

                            var onArrow = !!(e.target.closest && e.target.closest('.fold-arrow'));
                            var hasLink = !!title.querySelector('a');
                            // 有链接的分组：点标题就是跳转（交给 docsify），只有点箭头才折叠
                            if (hasLink && !onArrow) return;

                            e.preventDefault();
                            e.stopPropagation();

                            var collapsed = li.classList.toggle('collapsed');
                            var store = load();
                            store[keyOf(li)] = collapsed ? 0 : 1;
                            save(store);
                        }

                        function onNavKey(e) {
                            if (e.key !== 'Enter' && e.key !== ' ') return;
                            if (!e.target.classList || !e.target.classList.contains('fold-arrow')) return;
                            e.preventDefault();
                            e.target.click();
                        }

                        function watch(nav) {
                            if (watchedNav === nav) return;
                            if (observer) observer.disconnect();
                            watchedNav = nav;
                            nav.addEventListener('click', onNavClick);
                            nav.addEventListener('keydown', onNavKey);
                            observer = new MutationObserver(function() {
                                // 只在“分组数量 > 已生成标题数量”时重建，避免自己改 DOM 造成死循环
                                var groups = nav.querySelectorAll('li > ul:not(.app-sub-sidebar)').length;
                                var titles = nav.querySelectorAll('.fold-title').length;
                                if (groups > titles) build(nav);
                            });
                            observer.observe(nav, { childList: true, subtree: true });
                        }

                        function refresh() {
                            var nav = document.querySelector('.sidebar-nav');
                            if (!nav) return;
                            build(nav);
                            watch(nav);
                        }

                        hook.doneEach(function() {
                            setTimeout(refresh, 0);
                            setTimeout(refresh, 80);
                            setTimeout(refresh, 300);
                        });
                        hook.mounted(function() {
                            setTimeout(refresh, 0);
                            setTimeout(refresh, 200);
                        });
                    });

})();
