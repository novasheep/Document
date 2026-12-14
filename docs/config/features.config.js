/* ============================================================
 *  Document · 功能开关
 * ============================================================
 *  每一项都是 true / false。
 *
 *  设计原则：需要外部服务、需要用户自己授权的功能默认关闭。
 *  关闭后不仅界面不显示，对应的脚本、CSS、第三方依赖都不会加载，
 *  也不会发出任何网络请求——这是 fork 后能直接上线的前提。
 *
 *  打开某一项之前，先看对应的配置指南：
 *    docs/guide/features/       （英文）
 *    docs/zh/guide/features/    （中文）
 * ============================================================ */

window.DOCUMENT_FEATURES = {
    // ========== 阅读核心：建议保持开启 ==========
    // 全文搜索（docsify-search，本地索引）
    search: true,
    // 多级侧边栏折叠
    sidebarFold: true,
    // 表格增强：数字列右对齐、单元格纵向合并
    tableEnhance: true,
    // 代码块：语言标题栏 + 复制按钮 + 折叠
    codeEnhance: true,
    // 数学公式（KaTeX + mhchem）
    math: true,
    // 流程图（Mermaid）
    mermaid: true,
    // 字数统计
    wordCount: true,
    // 图片放大（zoom-image）
    zoomImage: true,
    // 上下篇分页
    pagination: true,
    // 暗色模式切换按钮
    darkMode: true,
    // 多语言切换（英文在 docs/，中文镜像在 docs/zh/）
    i18n: true,

    // ========== 集成功能：见 integrations.config.js ==========
    // 评论（comments）、页内编辑（onlineEditor）、音乐（music）三项
    // 已移到独立的 integrations.config.js，默认开启。
    // 这里不再重复声明，改它们请去那个文件。

    // 项目统计页：需要 Python + git 历史
    // 配置见 guide/features/stats.md
    statistics: true,

    // 作品集入口：docs/showcase/ 有内容时开启
    portfolio: true,

    // 标签页 / 归档页（由脚本生成）
    tags: true,
    archive: true,

    // 页脚：默认关闭。想显示版权行，
    // 这里改 true，并在 site.config.js 的 footer 段填 enabled: true 与 text
    footer: false,

    // ========== 实验性 ==========
    // RSS 订阅（需要生成 feed.xml）
    rss: false,
    // Sitemap（需要生成 sitemap.xml）
    sitemap: false
};
