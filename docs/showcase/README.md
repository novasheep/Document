# 作品集

这里收录独立运行的 HTML 作品，每个都是单文件页面，点开即用。

## 页面清单

<div class="showcase-grid">
  <a class="showcase-card" href="showcase/new-year-countdown.html" target="_blank" rel="noopener">
    <strong>2026 新年倒计时</strong>
    <span>翻牌时钟 + 彩带祝福动画，跨年夜的极简仪式感。</span>
    <em>打开页面 ↗</em>
  </a>
  <a class="showcase-card" href="showcase/new-year-2026.html" target="_blank" rel="noopener">
    <strong>2026 盛世繁花跨年倒计时</strong>
    <span>渐变流光祝福文字，倒计时结束触发祝福动画。</span>
    <em>打开页面 ↗</em>
  </a>
  <a class="showcase-card" href="showcase/nanjing-trip-2026.html" target="_blank" rel="noopener">
    <strong>南京浪漫之旅 2026</strong>
    <span>花期时间轴、行程安排与预算明细的可视化旅行手账。</span>
    <em>打开页面 ↗</em>
  </a>
  <a class="showcase-card" href="showcase/browser-routing-lab.html" target="_blank" rel="noopener">
    <strong>浏览器路由栈实验室</strong>
    <span>可视化演示浏览器前进 / 后退的栈结构变化。</span>
    <em>打开页面 ↗</em>
  </a>
</div>

## 详细信息

| 页面 | 文件 | 技术要点 |
| :--- | :--- | :--- |
| 2026 新年倒计时 | `new-year-countdown.html` | CSS 3D 翻转动画、Canvas 彩带 |
| 2026 盛世繁花 | `new-year-2026.html` | 渐变文字、时间驱动的状态切换 |
| 南京浪漫之旅 2026 | `nanjing-trip-2026.html` | 纯 CSS 图表、响应式卡片布局 |
| 浏览器路由栈实验室 | `browser-routing-lab.html` | DOM 状态机、栈可视化 |

## 新增一个作品

1. 把 HTML 文件放到 `docs/showcase/`，文件名用 `kebab-case`；
2. 在页面 `<head>` 里写好 `<title>` 与 `viewport`；
3. 在 `docs/_sidebar.md` 加一行，末尾带 `':ignore'`；
4. 在本文「页面清单」里补一张卡片。

> 作品页面是独立文档，不会被 docsify 解析，因此可以放心使用任意的 `<style>`、`<script>` 和外链资源。
