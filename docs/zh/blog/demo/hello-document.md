# 你好，Document

> 2026-12-14
>
> 标签：示例 / 开始

这是一篇示例文章，用来演示这个模板怎么写字。你可以直接把它删掉，换成自己的内容。

## 一篇文章长什么样

文件放在 `docs/blog/` 下面，按年份或主题分子目录都行。开头必须是一级标题，统计脚本靠它取文章名。

标题下面这几行是可选的元信息：

```markdown
# 文章标题

> 2026-12-14
>
> 标签：示例 / 开始
```

- 日期行用来排序，格式是 `YYYY-MM-DD`
- 标签行用 `> 标签：A / B` 的写法，`code/build_tags.py` 会读它生成标签页

也可以改用 Markdown front matter，两种写法脚本都认：

```markdown
---
tags: 示例, 开始
---
```

## 代码块

带语言标识的代码块会有语言名、复制按钮和折叠功能：

```python
def hello(name: str) -> str:
    """一个没什么用的函数。"""
    return f"你好，{name}"


print(hello("Document"))
```

```bash
# 本地预览
python -m http.server 3000 --directory docs
```

## 表格

数字列会自动右对齐，不用手动写对齐符号：

| 功能 | 默认状态 | 需要配置吗 |
| :--- | :--- | :--- |
| 全文搜索 | 开启 | 否 |
| 深浅色主题 | 开启 | 否 |
| giscus 评论 | 关闭 | 是 |
| 音乐播放器 | 关闭 | 是 |
| 在线编辑 | 关闭 | 是 |

单元格写 `^` 表示和上一行同列合并：

| 分组 | 项目 | 说明 |
| :--- | :--- | :--- |
| 阅读 | 搜索 | 本地索引，不联网 |
| ^ | 主题 | 跟随系统或手动切换 |
| 可选 | 评论 | 基于 GitHub Discussions |
| ^ | 音乐 | 需要自己准备音源 |

## 数学公式

行内公式：质能方程 $E = mc^2$，还有 $a^2 + b^2 = c^2$。

块级公式：

$$
H(D_2) = -\left(\frac{2}{4}\log_2 \frac{2}{4} + \frac{2}{4}\log_2 \frac{2}{4}\right) = 1
$$

化学式也支持，靠 mhchem 扩展：

$$\ce{Hg^2+ ->[I-] HgI2 ->[I-] [Hg^{II}I4]^2-}$$

## 流程图

用 `mermaid` 代码块画图：

```mermaid
flowchart LR
    A[写 Markdown] --> B[git push]
    B --> C{GitHub Actions}
    C -->|成功| D[部署到 Pages]
    C -->|失败| E[看日志修代码]
```

时序图也行：

```mermaid
sequenceDiagram
    participant 你
    participant GitHub
    participant Actions
    你->>GitHub: push 到 main
    GitHub->>Actions: 触发 deploy.yml
    Actions->>GitHub: 上传 docs/ 产物
    GitHub-->>你: 站点更新完成
```

## 图片

图片放同级 `images/` 目录，用相对路径引用：

```markdown
![截图](./images/screenshot.png)
```

站点会自动做相对路径修正，所以子目录里的文章也能正确找到图片。点图片可以放大查看。

## 脚注

正文里写 `[^1]` 就能加脚注[^1]。

[^1]: 脚注内容写在这里，页面底部会自动生成跳转链接。

## 关于这篇示例

它的作用是让你一眼看到「这个站支持什么写法」。看完可以直接删掉：

```bash
rm -rf docs/blog/demo
```

然后记得把 `docs/_sidebar.md` 里对应那一行也去掉。
