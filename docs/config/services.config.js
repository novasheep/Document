/* ============================================================
 *  Document · 外部服务配置
 * ============================================================
 *  这里放的是「需要你自己去申请」的凭据。
 *
 *  安全提醒：
 *   1. 这些值都在前端明文可见，凡是能填 client_secret 的地方都不要填。
 *   2. 下面留空 = 该服务未配置，对应功能即使开关打开也会自动降级/停用。
 *   3. OAuth 的 access token 不要写进这个文件，它由用户在浏览器里授权后
 *      存在 sessionStorage，只对当前标签页有效。
 * ============================================================ */

window.DOCUMENT_SERVICES = {
    // ---------- giscus 评论 ----------
    // 生成步骤：https://giscus.app/zh-CN
    // 详见 guide/features/comment.md
    giscus: {
        // 评论数据所在的仓库，一般就是你的站点仓库
        repo: '',            // '你的用户名/仓库名'
        repoId: '',          // data-repo-id，形如 R_kgDOxxxxxx
        category: 'Announcements',
        categoryId: '',      // data-category-id，形如 DIC_kwDOxxxxxx
        // 映射方式：docsify 是 hash 路由，必须用 specific
        mapping: 'specific',
        // 是否启用严格匹配
        strict: '0',
        inputPosition: 'top',
        theme: 'preferred_color_scheme',
        lang: 'zh-CN'
    },

    // ---------- GitHub OAuth（页内编辑的推荐方式） ----------
    // 注册：https://github.com/settings/developers
    // 回调地址必须与站点根地址完全一致
    // 详见 guide/features/oauth.md
    oauth: {
        clientId: '',
        // 令牌交换服务地址。GitHub 的 token 端点不返回 CORS 头，
        // 必须有一个小服务端代换。自建见 oauth/README.md
        exchangeUrl: '',
        // 没自建服务时，是否允许使用公共 CORS 代理（默认关闭）
        // 注意：公共代理由第三方提供，随时可能失效或记录请求
        allowPublicProxy: false,
        // 申请的权限范围，public_repo 即可写公开仓库
        scope: 'public_repo'
    },

    // ---------- 音乐播放器 ----------
    // 详见 guide/features/music.md
    music: {
        // 网易云 API 基地址。留空则只播放本地歌单
        api: '',
        // 本地歌单文件，相对 docs/ 的路径
        localPlaylist: './assets/music/local.json',
        // 是否允许搜索在线音乐
        onlineSearch: false,
        // 是否支持账号登录（扫码 / Cookie）
        account: false
    },

    // ---------- 统计 ----------
    statistics: {
        // 统计页路径
        page: 'stats/README.md',
        // 是否在首页显示统计卡片
        showOnHome: true
    }
};
