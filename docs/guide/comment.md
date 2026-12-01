# 评论是怎么配起来的

站里的评论用 [giscus](https://giscus.app)。它把评论存进仓库的 Discussions，不需要数据库，也不需要自己的服务器。访客用 GitHub 账号登录就能发言。

## 为什么选它

试过几个方案，最后留了 giscus：

| 方案 | 要不要后端 | 数据在哪 | 接起来麻烦吗 |
| :--- | :--- | :--- | :--- |
| giscus | 不要 | 自己的 Discussions | 填两个 ID |
| utterances | 不要 | 自己的 Issues | 填两个字段 |
| Disqus | 不要 | 第三方 | 有广告，隐私也不太好 |
| 自己写 | 要 | 自己 | 得维护服务器 |

选 giscus 主要是因为它把数据放在自己的仓库里，哪天不想用了，讨论串还在，不会跟着服务商一起消失。

## 现在用的配置

| 项 | 值 |
| :--- | :--- |
| 仓库 | `novasheep/Document` |
| `repo-id` | `R_kgDOQnof-w` |
| 分类 | `Announcements` |
| `category-id` | `DIC_kwDOQnof-84DMYQj` |
| 映射方式 | `specific` |

这些值写在 `docs/index.html` 的 `GISCUS` 对象里。

## 如果要重配一遍

下面这几步当初已经做过一遍了，留在这里备查。

**第一步，开 Discussions。** 仓库 → Settings → General → 勾上 Discussions。

**第二步，装 giscus App。** 打开 <https://github.com/apps/giscus>，选 `novasheep/Document`。这一步只是授权它能读写 Discussions。

想确认前两步成没成，可以访问这个地址：

```text
https://giscus.app/api/discussions/categories?repo=novasheep/Document
```

能返回 `repositoryId` 和分类列表就是好了。如果返回 `giscus is not installed`，说明 App 没装对。

**第三步，在 giscus.app 生成配置。** 打开 <https://giscus.app/zh-CN>，仓库填 `novasheep/Document`，分类选 `Announcements`，映射方式选 **specific**。

> 映射一定选 specific，别选 pathname。这个站是 hash 路由，`location.pathname` 永远是 `/Document/`，用 pathname 的话所有文章会挤进同一个讨论区。

生成出来的代码里有两个值，`data-repo-id` 和 `data-category-id`，填进 `index.html` 就行。

## 两个容易踩的坑

**坑一：`data-*` 写错了地方。**

giscus 是从 `document.currentScript.dataset` 读配置的，属性必须挂在 `<script>` 标签上。写在包着它的 `<div>` 上不报错，但也不生效——我一开始就是这么写的，排查了半天。

**坑二：`mapping` 用了 pathname。**

前面说过，hash 路由下这个值是固定的。表现是每篇文章底下的评论都长得一样，其实是同一个讨论串。

## 其他

**评论不显示？** 先看浏览器控制台。`Discussion not found` 只是提示还没人发过言，不是错误——第一条评论发出后讨论串才会建。

**想改配色？** `theme` 可以填 `light`、`dark`、`preferred_color_scheme`，或者自定义主题的 URL。

**评论存在哪？** 仓库的 Discussions 标签页，每篇文章一个讨论串。想删、想锁，跟普通讨论一样操作。
