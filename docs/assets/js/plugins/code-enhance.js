/* ============================================================
 *  Document · 插件：code-enhance
 * ============================================================
 *  功能开关：features.config.js 里的 `codeEnhance`
 *  由 core/bootstrap.js 统一注册，关闭时本文件不会被加载。
 * ============================================================ */

(function () {
    'use strict';

    if (!window.Document) {
        console.warn('[Document] bootstrap.js 未加载，跳过插件：code-enhance');
        return;
    }

    Document.register('code-enhance', 'codeEnhance',                     function(hook) {
                        var CHEVRON = '<svg viewBox="0 0 12 12"><polyline points="2.5,4.5 6,8 9.5,4.5"/></svg>';
                        var LANG_MAP = {
                            js: 'JavaScript', javascript: 'JavaScript', ts: 'TypeScript',
                            py: 'Python', python: 'Python', bash: 'Bash', sh: 'Shell',
                            shell: 'Shell', yml: 'YAML', yaml: 'YAML', json: 'JSON',
                            html: 'HTML', css: 'CSS', md: 'Markdown', markdown: 'Markdown',
                            text: '文本', txt: '文本'
                        };

                        function enhance(pre) {
                            if (pre.dataset.codeHead === '1') return;
                            pre.dataset.codeHead = '1';

                            // 语言名：docsify 给 code 加 lang-xxx，Prism 加 language-xxx
                            var code = pre.querySelector('code');
                            var lang = '';
                            if (code) {
                                var m = (code.className || '').match(/(?:language|lang)-([\w-]+)/);
                                if (m) lang = m[1].toLowerCase();
                            }
                            // 界面文案按当前语言取，英文站点不再出现中文按钮
                            var zh = Document.lang && Document.lang() === 'zh';
                            var T = zh ? {
                                code: '代码',
                                collapse: '折叠 / 展开代码',
                                copy: '复制',
                                copyAria: '复制代码',
                                copied: '已复制',
                                copyFail: '复制失败'
                            } : {
                                code: 'Code',
                                collapse: 'Collapse / expand code',
                                copy: 'Copy',
                                copyAria: 'Copy code',
                                copied: 'Copied',
                                copyFail: 'Copy failed'
                            };

                            var label = LANG_MAP[lang] || lang.toUpperCase() || T.code;

                            var head = document.createElement('div');
                            head.className = 'code-head';

                            var langSpan = document.createElement('span');
                            langSpan.className = 'code-lang';
                            langSpan.textContent = label;

                            var btn = document.createElement('button');
                            btn.className = 'code-collapse';
                            btn.type = 'button';
                            btn.setAttribute('aria-label', T.collapse);
                            btn.innerHTML = CHEVRON;

                            head.appendChild(langSpan);
                            head.appendChild(btn);
                            pre.insertBefore(head, pre.firstChild);

                            function toggle() {
                                pre.classList.toggle('collapsed');
                            }
                            head.addEventListener('click', toggle);

                            // 自己创建一个纯文字「复制」按钮，插到语言名和箭头之间。
                            // 不用 docsify-copy-code 生成的按钮：它用 class 匹配 + 父节点查找 code，
                            // 移进标题栏后会失效；自己实现可以明确对应到当前 pre 的 code 内容。
                            var copyBtn = document.createElement('button');
                            copyBtn.className = 'code-copy';
                            copyBtn.type = 'button';
                            copyBtn.textContent = T.copy;
                            copyBtn.setAttribute('aria-label', T.copyAria);
                            copyBtn.addEventListener('click', function(e) {
                                e.stopPropagation();
                                var text = code ? code.textContent : '';
                                copyText(text).then(function(ok) {
                                    copyBtn.textContent = ok ? T.copied : T.copyFail;
                                    setTimeout(function() { copyBtn.textContent = T.copy; }, 1800);
                                });
                            });
                            head.insertBefore(copyBtn, btn);

                            // 隐藏 docsify-copy-code 生成的原按钮，避免重复
                            var tries = 0;
                            var timer = setInterval(function() {
                                var raw = pre.querySelector(':scope > .docsify-copy-code-button');
                                if (raw) {
                                    clearInterval(timer);
                                    raw.style.display = 'none';
                                } else if (++tries > 20) {
                                    clearInterval(timer);
                                }
                            }, 150);
                        }

                        // 复制文本：优先 Clipboard API，失败时回退到 execCommand
                        function copyText(text) {
                            return new Promise(function(resolve) {
                                if (navigator.clipboard && navigator.clipboard.writeText) {
                                    navigator.clipboard.writeText(text).then(function() {
                                        resolve(true);
                                    }).catch(function() {
                                        resolve(fallbackCopy(text));
                                    });
                                } else {
                                    resolve(fallbackCopy(text));
                                }
                            });
                        }

                        function fallbackCopy(text) {
                            try {
                                var ta = document.createElement('textarea');
                                ta.value = text;
                                ta.style.position = 'fixed';
                                ta.style.opacity = '0';
                                document.body.appendChild(ta);
                                ta.select();
                                var ok = document.execCommand('copy');
                                document.body.removeChild(ta);
                                return ok;
                            } catch (e) {
                                return false;
                            }
                        }

                        hook.doneEach(function() {
                            document.querySelectorAll('.markdown-section pre').forEach(enhance);
                        });
                    });

})();
