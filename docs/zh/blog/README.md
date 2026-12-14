# 博客

这里放所有能写成 Markdown 的内容：技术笔记、读书摘要、折腾记录、年度总结。

## 目录约定

```text
docs/blog/
├─ README.md          这个索引页
├─ tags.md            标签页（脚本生成，不用手改）
└─ demo/              示例目录，可以直接删
   └─ hello-document.md
```

按年份归档时，建 `docs/blog/2026/` 这样的目录；按主题归档也行，只要目录名一眼能看懂。

## 写一篇新文章

1. 在 `docs/blog/` 下建文件，建议用小写短横线命名：

```bash
mkdir -p docs/blog/2026
echo "# 我的第一篇文章" > docs/blog/2026/my-first-post.md
```

2. 在标题下面补上日期和标签：

```markdown
# 我的第一篇文章

> 2026-12-14
>
> 标签：笔记 / 折腾
```

3. 去 `docs/_sidebar.md` 的「博客」下面加一行入口（也可以让脚本自动生成，见下文）。

4. 双击 `sync.bat`，等 CI 跑完就上线了。

## 写作约定

这些小规矩是为了让脚本能正常工作，也为了让别人读起来不费劲：

| 约定 | 原因 |
| :--- | :--- |
| 首行必须是 `# 一级标题` | 统计脚本与标签页靠它取文章名 |
| 文件名用小写短横线 | URL 好看，跨平台不出问题 |
| 图片放同级 `images/` 目录 | 相对路径引用不会断 |
| 标签写成 `> 标签：A / B` | `build_tags.py` 才能解析 |
| 单文件不超过 5MB | 仓库会变慢，图片先压缩 |

## 自动生成索引与导航

有两件事是脚本做的，不用手工维护：

- **标签页**：`python code/build_tags.py` 读取所有文章的标签，生成 [标签](tags.md)
- **统计页**：`python code/analyze_docs.py` 统计字数与提交活跃度

CI 会检查标签页是否过期。如果你手改了文章的标签却没重新生成，构建会失败并提示你运行脚本。

```bash
# 本地重新生成
python code/build_tags.py
python code/analyze_docs.py
```

## 删除示例文章

示例文章没什么用就删掉：

```bash
rm -rf docs/blog/demo
```

同时去 `docs/_sidebar.md` 删掉对应那一行。
