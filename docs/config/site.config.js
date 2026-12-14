/* ============================================================
 *  Document · 站点配置
 * ============================================================
 *  这是 fork 之后唯一必须改的文件。改完这里，站点名称、仓库链接、
 *  作者信息、主题色、部署路径就都对了。
 *
 *  功能开关在 features.config.js，评论和音乐等外部服务的密钥在
 *  services.config.js。三个文件加起来就是全部配置。
 *
 *  注意：改完记得刷新浏览器（Ctrl+F5），配置走的是 CDN 之外的
 *  本地文件，但浏览器可能缓存旧的。
 * ============================================================ */

window.DOCUMENT_CONFIG = {
    // ---------- 站点基本信息 ----------
    site: {
        // 站点名：左上角标题、封面、浏览器标签页
        name: 'Document',
        // 一句话简介：写进 <meta name="description">，也用于 SEO
        // 双语站点建议用 localized 分别给两种语言，见下方 localized 说明
        description: 'A zero-build blog template: write Markdown, publish on push.',
        // 副标题 / 标语：显示在封面页
        tagline: 'Write in Markdown, publish on push',
        // 语言：站点默认语言（英文为默认，中文镜像在 docs/zh/）
        language: 'en',
        // 站点图标，相对 docs/ 的路径
        logo: './logo.svg'
    },

    // 按语言覆盖的文案。浏览器标题、meta description、页脚等会按当前语言取这里
    // 的值；没写的语言回退到上面 site 的对应字段。
    localized: {
        en: {
            description: 'A zero-build blog template: write Markdown, publish on push.',
            tagline: 'Write in Markdown, publish on push'
        },
        zh: {
            description: '一个用 Markdown 写作、推送即发布的博客模板。',
            tagline: 'Markdown 写作 · 推送即发布'
        }
    },

    // ---------- 国际化 ----------
    // 目录约定：英文在 docs/（访问路径 /），中文在 docs/zh/（访问路径 /zh/）
    i18n: {
        // 默认语言。没有检测到中文环境、用户也没有手动选过时，用这个
        defaultLanguage: 'en',
        // 是否启用「按用户环境自动切换语言」
        // 判断依据只有浏览器语言和时区，不请求任何外部服务，不上报 IP
        autoDetect: true,
        // 自动检测时，只要命中以下任一条件就认为用户偏好中文
        detect: {
            // 浏览器语言偏好以这些前缀开头
            chineseLanguages: ['zh', 'zh-cn', 'zh-tw', 'zh-hk', 'zh-sg'],
            // 时区属于中文使用区
            chineseTimezones: [
                'Asia/Shanghai',
                'Asia/Chongqing',
                'Asia/Harbin',
                'Asia/Urumqi',
                'Asia/Hong_Kong',
                'Asia/Macau',
                'Asia/Taipei',
                'Asia/Singapore'
            ]
        },
        // 语言前缀
        localePrefixes: {
            zh: 'zh'
        },
        // 切换器上显示的语言名
        labels: {
            en: 'English',
            zh: '中文'
        },
        // 用户手动切过语言后，是否记住选择（存 localStorage）
        rememberChoice: true
    },

    // ---------- 作者信息 ----------
    // 这些内容用在封面、侧边栏底部与文章页脚；留空则不显示
    author: {
        name: '',
        bio: '',
        avatar: '',
        github: '',
        email: ''
    },

    // ---------- 仓库信息 ----------
    // GitHub Pages 部署时，这决定了「编辑此页」的跳转地址与评论仓库
    repository: {
        // GitHub 用户名或组织名
        owner: 'novasheep',
        // 仓库名
        name: 'Document',
        // 页内编辑提交到哪个分支
        branch: 'main'
    },

    // ---------- 主题 ----------
    theme: {
        // 初始模式：auto（跟随系统）/ light / dark
        mode: 'auto',
        // 主题色，会注入成 CSS 变量 --theme-color
        primaryColor: '#42b883',
        // 是否启用深色模式切换按钮
        darkModeToggle: true,
        // 侧边栏宽度
        sidebarWidth: '300px'
    },

    // ---------- 部署 ----------
    deploy: {
        // 站点根地址，结尾必须带 /
        // GitHub Pages 项目站形如 https://<owner>.github.io/<name>/
        // 用户站 / 自定义域名形如 https://example.com/
        // 留空则按当前访问地址自动推断（推荐，换域名不用改）
        baseUrl: '',
        // 仓库根路径是否带子目录（GitHub Pages 项目站会自动推断，一般不用改）
        subPath: ''
    },

    // ---------- 导航 ----------
    // 侧边栏、封面、页脚的行为
    navigation: {
        // 是否显示「上一章 / 下一章」
        pagination: true,
        // 是否自动展开当前页所在目录
        expandActive: true,
        // 侧边栏是否可折叠分组
        collapsibleGroups: true,
        // 回到顶部
        auto2top: true
    },

    // ---------- 页脚 ----------
    // 默认不显示页脚。想加自己的版权行就把 enabled 设为 true 并填 text，
    // 支持 {year} {name} {owner} 占位符，例如：
    //   enabled: true,
    //   text: '© {year} {name}',
    footer: {
        enabled: false,
        text: '',
        // 页脚附加链接：{ label, url }
        links: []
    }
};
