/* ============================================================
 *  Document · 集成功能开关
 * ============================================================
 *  评论、页内编辑、音乐播放器这三项，因为都依赖外部服务或用户
 *  自己的凭据/内容，单独放在这个文件里，默认全部开启。
 *
 *  每一项只有 true / false 两个值：
 *    true   → 加载对应插件与第三方依赖，功能生效
 *    false  → 不加载脚本、不发请求，完全零开销
 *
 *  对应凭据在 services.config.js 里配：
 *    comments     → services.giscus
 *    onlineEditor → services.oauth
 *    music        → services.music
 *
 *  详细配置步骤见 docs/guide/features/ 下对应文档。
 * ============================================================ */

window.DOCUMENT_INTEGRATIONS = {
    // giscus 评论：把评论存进 GitHub Discussions。
    // 开启前在 services.config.js 填好 repo / repoId / categoryId，
    // 否则评论区显示占位提示，不会加载 giscus。
    comments: true,

    // 页内在线编辑：在浏览器里直接改 Markdown 并提交。
    // 开启前在 services.config.js 填好 oauth.clientId（推荐），
    // 或者用细粒度访问令牌；没配 OAuth 时自动退回令牌方式。
    onlineEditor: true,

    // 音乐播放器：右下角音波按钮，支持本地歌单与在线搜索。
    // 本地歌单来自 assets/music/local.json，在线搜索依赖 services.music.api。
    // 接口留空则只播放本地歌单。
    music: true
};
