/* ============================================================
 *  Document · OAuth 回调处理
 * ============================================================
 *  GitHub 授权完会带 ?code=&state= 跳回本站。
 *
 *  为什么必须在页面最早期执行：
 *   「编辑」按钮在新标签页打开授权页，授权后 GitHub 会带着 query 跳回本站。
 *   这段脚本负责把授权码存起来、清掉地址栏里的 query、再跳回原来的
 *   hash 路由，之后由 editor 插件读取授权码换 token。
 *
 *   如果等 docsify 渲染完再处理，地址栏里的 ?code= 会留很久，
 *   刷新还会重复授权，体验很差。
 *
 *  这个文件与 onlineEditor 开关无关：它是被动接收回调，
 *  没配 OAuth 时永远不会触发（没有 code 参数就直接返回）。
 * ============================================================ */

(function (window) {
    'use strict';

    try {
        var q = new URLSearchParams(window.location.search);
        var code = q.get('code');
        var state = q.get('state');
        var err = q.get('error');

        // 没有授权码也没有错误 → 不是 OAuth 回调，什么都不做
        if (!code && !err) return;

        // 存授权码（含错误信息），随后清掉 query。
        // 用 localStorage：新标签页与主页面共享同一份存储，
        // 主页面（或刷新后的本页）都能读到。
        try {
            localStorage.setItem('docsify-edit-code', JSON.stringify({
                code: code || '',
                state: state || '',
                error: err || '',
                errorDescription: q.get('error_description') || ''
            }));
        } catch (e) { }

        // 取出授权前记下的返回地址（hash 路由）
        var back = '';
        try {
            back = localStorage.getItem('docsify-oauth-return') ||
                sessionStorage.getItem('docsify-oauth-return') || '';
        } catch (e) { }

        var target = window.location.origin + window.location.pathname +
            (back && back.charAt(0) === '#' ? back : '');

        // 有 opener（弹窗流程）就通知一声，免得那边一直等
        if (window.opener) {
            try {
                window.opener.postMessage({
                    source: 'docsify-github-oauth',
                    code: code || '',
                    state: state || '',
                    error: err || '',
                    errorDescription: q.get('error_description') || ''
                }, window.location.origin);
            } catch (e) { }
        }

        // 若是被 window.open 打开的新标签页，授权完直接关掉，
        // 让用户回到原页面（原页面通过 storage 事件接手）
        if (window.opener && !err) {
            setTimeout(function () { try { window.close(); } catch (e) { } }, 100);
        }

        // 清掉 query 并回到原来的路由
        window.location.replace(target);
    } catch (e) { }

})(window);
