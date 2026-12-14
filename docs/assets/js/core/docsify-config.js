/* ============================================================
 *  Document · docsify 配置装配
 * ============================================================
 *  职责：把配置中心的值翻译成 docsify 的 window.$docsify 对象，
 *  并按功能开关决定：
 *    · 哪些第三方插件脚本需要加载（搜索 / 分页 / 复制 / 字数 / Mermaid …）
 *    · 哪些自定义插件进入 plugins 数组
 *
 *  加载顺序很关键：docsify.min.js 初始化时会读取 $docsify.plugins，
 *  所以自定义插件文件必须先执行完（它们会调用 Document.register），
 *  再组装 plugins 数组。这里用 document.write 同步注入，
 *  保证脚本按文档顺序执行——这是 docsify 插件加载的通行做法。
 * ============================================================ */

(function (window, document) {
    'use strict';

    var D = window.Document;
    if (!D) {
        console.error('[Document] bootstrap.js 必须先于 docsify-config.js 加载');
        return;
    }

    var cfg = D.config;
    var feat = D.features;
    var nav = cfg.navigation || {};

    // ---------- 第三方依赖声明表 ----------
    // 每项 { feature, css[], js[] }：开关打开才注入，关闭时零请求
    var DEPENDENCIES = [
        {
            feature: 'search',
            js: ['https://cdn.jsdelivr.net/npm/docsify@4/lib/plugins/search.min.js']
        },
        {
            feature: 'pagination',
            js: ['https://cdn.jsdelivr.net/npm/docsify-pagination@latest/dist/docsify-pagination.min.js']
        },
        {
            feature: 'codeEnhance',
            js: ['https://cdn.jsdelivr.net/npm/docsify-copy-code@3']
        },
        {
            feature: 'zoomImage',
            js: ['https://cdn.jsdelivr.net/npm/docsify@4/lib/plugins/zoom-image.min.js']
        },
        {
            feature: 'wordCount',
            js: ['https://unpkg.com/docsify-count/dist/countable.js']
        },
        {
            feature: 'mermaid',
            js: [
                'https://cdn.jsdelivr.net/npm/mermaid@11/dist/mermaid.min.js',
                'https://unpkg.com/docsify-mermaid@latest/dist/docsify-mermaid.js'
            ]
        },
        {
            feature: 'music',
            css: ['https://cdn.jsdelivr.net/npm/aplayer@1.10.1/dist/APlayer.min.css'],
            js: ['https://cdn.jsdelivr.net/npm/aplayer@1.10.1/dist/APlayer.min.js']
        },
        {
            feature: 'math',
            css: ['https://cdn.jsdelivr.net/npm/katex@0.16.11/dist/katex.min.css'],
            js: [
                'https://cdn.jsdelivr.net/npm/katex@0.16.11/dist/katex.min.js',
                'https://cdn.jsdelivr.net/npm/katex@0.16.11/dist/contrib/mhchem.min.js'
            ]
        }
    ];

    // ---------- 自定义插件文件 ----------
    // feature 为 null 表示常驻（内部自己判断细节开关）
    var PLUGIN_FILES = [
        { feature: null, file: 'image-path.js' },        // 相对路径修正，始终需要
        { feature: null, file: 'footnote.js' },          // 脚注增强
        { feature: null, file: 'feature-guards.js' },    // 落实 statistics/portfolio/tags/footer 等开关
        { feature: 'sidebarFold', file: 'sidebar-fold.js' },   // 内部还要看 navigation.collapsibleGroups
        { feature: 'darkMode', file: 'theme.js' },       // 深色模式切换按钮
        { feature: 'tableEnhance', file: 'table-enhance.js' },
        { feature: 'math', file: 'math.js' },
        { feature: 'codeEnhance', file: 'code-enhance.js' },
        { feature: 'i18n', file: 'language.js' },
        { feature: 'comments', file: 'comments.js' },
        { feature: 'onlineEditor', file: 'editor.js' },
        { feature: 'music', file: 'music.js' }
    ];

    // ---------- 同步注入工具 ----------
    // document.write 只在解析阶段有效；这里正是解析阶段。
    function writeScript(src) {
        document.write('<script src="' + src + '"><\/script>');
    }

    function writeCss(href) {
        document.write('<link rel="stylesheet" href="' + href + '">');
    }

    // ---------- 1. 注入第三方 CSS ----------
    DEPENDENCIES.forEach(function (dep) {
        if (!feat[dep.feature]) return;
        (dep.css || []).forEach(writeCss);
    });

    // ---------- 2. 注入第三方 JS ----------
    DEPENDENCIES.forEach(function (dep) {
        if (!feat[dep.feature]) return;
        (dep.js || []).forEach(writeScript);
    });

    // ---------- 3. 注入自定义插件（此时才注册） ----------
    PLUGIN_FILES.forEach(function (item) {
        if (item.feature !== null && feat[item.feature] !== true) return;
        writeScript('assets/js/plugins/' + item.file);
    });

    // ---------- 4. 代码复制按钮文案 ----------
    // 按当前语言给文案；页面实际用 code-enhance 的自绘按钮，
    // 这里保证即使某处落回 docsify-copy-code 的原生按钮也不出现错语言。
    if (feat.codeEnhance) {
        var isZh = D.lang && D.lang() === 'zh';
        window.$docsify = window.$docsify || {};
        window.$docsify.copyCode = isZh
            ? { buttonText: '复制', errorText: '复制失败', successText: '已复制' }
            : { buttonText: 'Copy', errorText: 'Copy failed', successText: 'Copied' };
    }

    // ---------- 5. 搜索路径 ----------
    // 双语：英文在根，中文在 /zh/
    var searchPaths = [
        '/', '/blog/', '/blog/demo/', '/showcase/',
        '/guide/', '/guide/features/',
        '/zh/', '/zh/blog/', '/zh/blog/demo/', '/zh/showcase/',
        '/zh/guide/', '/zh/guide/features/'
    ];

    // ---------- 6. 组装 $docsify ----------
    var docsifyConfig = {
        name: cfg.site.name,
        repo: D.repoFull || undefined,
        logo: cfg.site.logo,
        coverpage: true,
        onlyCover: true,
        loadSidebar: true,
        auto2top: nav.auto2top !== false,
        subMaxLevel: 0,
        relativePath: false,
        homepage: 'README.md',
        // 双语侧边栏
        // docsify 按「页面所在目录」逐级向上找 _sidebar.md。中文镜像在
        // docs/zh/ 下，所以 /zh/ 开头的路径必须落到 /zh/_sidebar.md。
        // 这里的 alias 只做兜底（覆盖深层子目录），不能把 /zh/ 映射到根：
        // 否则中文侧边栏里的相对链接会被当成英文路径，点了跳到英文页。
        alias: {
            '/zh/_sidebar.md': '/zh/_sidebar.md',
            '/zh/.*/_sidebar.md': '/zh/_sidebar.md',
            '/[^z].*/_sidebar.md': '/_sidebar.md'
        },
        // 此时插件已全部注册完毕（document.write 是同步执行的）
        plugins: D.activePlugins().map(function (item) { return item.factory; })
    };

    if (feat.pagination && nav.pagination !== false) {
        docsifyConfig.pagination = {
            previousText: { '/zh/': '上一章节', '/': 'Previous' },
            nextText: { '/zh/': '下一章节', '/': 'Next' }
        };
    }

    if (feat.search) {
        docsifyConfig.search = {
            maxAge: 86400000,
            paths: searchPaths,
            placeholder: { '/zh/': '搜索', '/': 'Search' },
            noData: { '/zh/': '找不到结果', '/': 'No Results' },
            depth: 6
        };
    }

    if (feat.wordCount) {
        docsifyConfig.count = {
            countable: true,
            fontsize: '0.9em',
            color: 'rgb(90,90,90)',
            language: 'chinese'
        };
    }

    window.$docsify = Object.assign(window.$docsify || {}, docsifyConfig);

    // Mermaid 需要在脚本加载后初始化（关闭时不执行）
    if (feat.mermaid) {
        document.write('<script>if(window.mermaid){mermaid.initialize({startOnLoad:false});}<\/script>');
    }

})(window, document);
