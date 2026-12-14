# 作品集

这里放的是**必须整页独立运行**的东西：交互演示、小工具、可视化页面。每个都是一个自包含的 HTML 文件，点开就能用，不受 docsify 主题影响。

docsify 不会解析这些页面，所以 `<style>`、`<script>`、外链资源随便用，不用担心跟主题打架。

## 现有页面

<div class="showcase-grid">
  <a class="showcase-card" href="showcase/new-year-countdown.html" target="_blank" rel="noopener">
    <span class="showcase-thumb"><img data-thumb="new-year-countdown" alt="农历新年倒计时" loading="lazy"></span>
    <strong>农历新年倒计时</strong>
    <span>翻牌样式，倒计时到下一个春节。每年自动更新，不用改代码。</span>
    <em>打开 ↗</em>
  </a>
  <a class="showcase-card" href="showcase/browser-routing-lab.html" target="_blank" rel="noopener">
    <span class="showcase-thumb"><img data-thumb="browser-routing-lab" alt="浏览器路由栈实验室" loading="lazy"></span>
    <strong>浏览器路由栈实验室</strong>
    <span>点来点去，看前进后退到底是怎么存栈的。</span>
    <em>打开 ↗</em>
  </a>
</div>

## 这两个页面用了什么

| 页面 | 文件 | 主要技术 |
| :--- | :--- | :--- |
| 农历新年倒计时 | `new-year-countdown.html` | CSS 3D 翻转、Canvas 粒子、春节日期表 |
| 浏览器路由栈实验室 | `browser-routing-lab.html` | DOM 状态机、栈的可视化 |

## 加一个自己的作品

1. 把 HTML 文件放进 `docs/showcase/`，文件名用小写英文加短横线；
2. 文件里必须有 `<title>` 和 `<meta name="viewport" content="width=device-width, initial-scale=1">`；
3. 去 `docs/_sidebar.md` 加一行入口，末尾带上 `':ignore'`，避免 docsify 尝试解析它；
4. 在上面那排卡片里补一个。

```markdown
- [我的新演示](showcase/my-demo.html ':ignore')
```

## 缩略图

卡片上的预览图放在 `docs/showcase/thumbs/`，统一 1000×700、jpeg 质量 78。加新页面后想补图：

```bash
# 起一个本地静态服务
python -m http.server 3320 --directory docs

# 然后用无头浏览器打开 http://127.0.0.1:3320/showcase/<文件名>.html 截图
```

截图时注意：像倒计时那种一上来是黑屏、动画跑起来才有内容的页面，要等一两秒再截，否则只能截到空屏。

图片引用用的是 `data-thumb` 属性而不是 `src`，站点脚本会按约定拼出 `thumbs/<名字>.jpg`。这样换图不用改 HTML。
