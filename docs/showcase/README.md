# 作品集

这几个页面都是独立跑的，每个就一个 HTML 文件，点开就能用。

<div class="showcase-grid">
  <a class="showcase-card" href="showcase/new-year-countdown.html" target="_blank" rel="noopener">
    <span class="showcase-thumb"><img src="thumbs/new-year-countdown.jpg" alt="2026 新年倒计时" loading="lazy"></span>
    <strong>2026 新年倒计时</strong>
    <span>翻牌样式，数字一秒一秒往下走，末尾会飘彩带。</span>
    <em>打开 ↗</em>
  </a>
  <a class="showcase-card" href="showcase/new-year-2026.html" target="_blank" rel="noopener">
    <span class="showcase-thumb"><img src="thumbs/new-year-2026.jpg" alt="2026 盛世繁花" loading="lazy"></span>
    <strong>2026 盛世繁花</strong>
    <span>倒计时归零那一刻，屏幕上飘起一行祝福。</span>
    <em>打开 ↗</em>
  </a>
  <a class="showcase-card" href="showcase/nanjing-trip-2026.html" target="_blank" rel="noopener">
    <span class="showcase-thumb"><img src="thumbs/nanjing-trip-2026.jpg" alt="南京浪漫之旅 2026" loading="lazy"></span>
    <strong>南京浪漫之旅 2026</strong>
    <span>把一次旅行的花期、行程和预算摊在一页上看。</span>
    <em>打开 ↗</em>
  </a>
  <a class="showcase-card" href="showcase/browser-routing-lab.html" target="_blank" rel="noopener">
    <span class="showcase-thumb"><img src="thumbs/browser-routing-lab.jpg" alt="浏览器路由栈实验室" loading="lazy"></span>
    <strong>浏览器路由栈实验室</strong>
    <span>点来点去，看前进后退到底是怎么存栈的。</span>
    <em>打开 ↗</em>
  </a>
</div>

## 每个页面用了什么

| 页面 | 文件 | 主要技术 |
| :--- | :--- | :--- |
| 2026 新年倒计时 | `new-year-countdown.html` | CSS 3D 翻转、Canvas 粒子 |
| 2026 盛世繁花 | `new-year-2026.html` | 渐变文字、定时器驱动的状态切换 |
| 南京浪漫之旅 2026 | `nanjing-trip-2026.html` | 纯 CSS 图表、响应式卡片 |
| 浏览器路由栈实验室 | `browser-routing-lab.html` | DOM 状态机、栈的可视化 |

## 想加一个

1. 把 HTML 扔进 `docs/showcase/`，文件名用英文小写加短横线；
2. 页面 `<head>` 里记得写 `<title>` 和 `viewport`；
3. 去 `docs/_sidebar.md` 加一行，末尾带上 `':ignore'`；
4. 在上面那排卡片里补一个。

因为它们是独立文档，不会被 docsify 解析，所以 `<style>`、`<script>`、外链资源随便用，不用担心跟主题打架。

## 缩略图怎么来

四个页面的预览图是用无头 Chrome 批量截的，统一 1000×700、jpeg 质量 78，放在 `docs/showcase/thumbs/` 下，四张加起来不到 160KB。

加新页面后想补图，起一个本地静态服务再截就行：

```bash
python -m http.server 3320 --directory docs
# 然后用任意无头浏览器打开 http://127.0.0.1:3320/showcase/<文件名>.html 截图
```

截图时注意：像倒计时那种一上来是全黑、动画跑起来才有内容的页面，要等一两秒再截，否则只能截到空屏。
