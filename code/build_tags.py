#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""按标签归类博客文章，生成 docs/blog/tags.md。

标签写在哪里（二选一，优先 front matter）：

1. Markdown front matter：

    ---
    tags: 站点改造, docsify
    ---

2. 正文里的引用行（脚本能认，页面上也好看）：

    > 标签：站点改造 / docsify

用法::

    python code/build_tags.py            # 生成标签页
    python code/build_tags.py --check    # CI 校验：只检查能否解析
"""

from __future__ import annotations

import argparse
import re
import sys
from pathlib import Path

REPO_ROOT = Path(__file__).resolve().parent.parent
DOCS_DIR = REPO_ROOT / "docs"
BLOG_DIR = DOCS_DIR / "blog"
OUT_MD = BLOG_DIR / "tags.md"

# 标签页里不参与归类的文件（索引本身）
SKIP_NAMES = {"tags.md", "README.md"}

FRONT_MATTER_RE = re.compile(r"\A---\s*\n(.*?)\n---\s*\n", re.S)
TAG_LINE_RE = re.compile(r"^\s*>\s*标签\s*[:：]\s*(.+?)\s*$", re.M)
DATE_LINE_RE = re.compile(r"^\s*>\s*(\d{4}-\d{2}-\d{2})\s*$", re.M)
TITLE_RE = re.compile(r"^#\s+(.+?)\s*$", re.M)
SPLIT_RE = re.compile(r"[,，、/|;；]+")


def read_text(path: Path) -> str:
    return path.read_text(encoding="utf-8")


def parse_tags(text: str) -> list[str]:
    """从 front matter 或「> 标签：」行里取出标签列表。"""
    tags: list[str] = []

    fm = FRONT_MATTER_RE.match(text)
    if fm:
        for line in fm.group(1).splitlines():
            m = re.match(r"\s*tags\s*[:：]\s*(.+)$", line, re.I)
            if m:
                tags = [t.strip() for t in SPLIT_RE.split(m.group(1)) if t.strip()]
                break

    if not tags:
        m = TAG_LINE_RE.search(text)
        if m:
            tags = [t.strip() for t in SPLIT_RE.split(m.group(1)) if t.strip()]

    # 去掉可能残留的 # 前缀，统一成干净标签
    cleaned: list[str] = []
    for tag in tags:
        tag = tag.strip().lstrip("#").strip()
        if tag and tag not in cleaned:
            cleaned.append(tag)
    return cleaned


def parse_date(text: str) -> str:
    m = DATE_LINE_RE.search(text)
    return m.group(1) if m else ""


def parse_title(text: str, fallback: str) -> str:
    m = TITLE_RE.search(text)
    return m.group(1).strip() if m else fallback


def collect_articles() -> list[dict]:
    articles: list[dict] = []
    for path in sorted(BLOG_DIR.rglob("*.md")):
        if path.name in SKIP_NAMES:
            continue
        text = read_text(path)
        rel = path.relative_to(DOCS_DIR).as_posix()
        articles.append(
            {
                "rel": rel,
                "title": parse_title(text, path.stem),
                "date": parse_date(text),
                "tags": parse_tags(text),
            }
        )
    return articles


def build_markdown(articles: list[dict]) -> str:
    # tag -> articles
    buckets: dict[str, list[dict]] = {}
    untagged: list[dict] = []
    for item in articles:
        if not item["tags"]:
            untagged.append(item)
            continue
        for tag in item["tags"]:
            buckets.setdefault(tag, []).append(item)

    lines: list[str] = []
    add = lines.append

    add("# 标签")
    add("")
    add("> 由 `code/build_tags.py` 自动生成。标签写在文章开头的 `> 标签：A / B` 那一行。")
    add("")

    if not buckets:
        add("还没有任何文章写过标签。")
        add("")
        return "\n".join(lines) + "\n"

    # 顶部标签云：按文章数倒序
    ordered = sorted(buckets.items(), key=lambda kv: (-len(kv[1]), kv[0]))
    add('<div class="tag-cloud">')
    for tag, items in ordered:
        anchor = "tag-" + re.sub(r"\s+", "-", tag)
        add(
            f'  <a class="tag-chip" href="#/blog/tags?id={anchor}">'
            f"{tag}<span class=\"tag-count\">{len(items)}</span></a>"
        )
    add("</div>")
    add("")

    add("## 全部标签")
    add("")
    add('<div class="center-table">')
    add("")
    add("| 标签 | 文章数 | 最近更新 |")
    add("| :--- | ---: | :--- |")
    for tag, items in ordered:
        latest = max((i["date"] for i in items if i["date"]), default="—")
        anchor = "tag-" + re.sub(r"\s+", "-", tag)
        add(f'| [{tag}](#/blog/tags?id={anchor}) | {len(items)} | {latest} |')
    add("")
    add("</div>")
    add("")

    for tag, items in ordered:
        add(f"## {tag}")
        add("")
        items_sorted = sorted(items, key=lambda i: (i["date"] or ""), reverse=True)
        for item in items_sorted:
            date = item["date"] or "—"
            add(f'- **[{item["title"]}](/{item["rel"]})** · {date}')
        add("")

    if untagged:
        add("## 未分类")
        add("")
        for item in sorted(untagged, key=lambda i: (i["date"] or ""), reverse=True):
            date = item["date"] or "—"
            add(f'- [{item["title"]}](/{item["rel"]}) · {date}')
        add("")

    return "\n".join(lines) + "\n"


def main() -> int:
    parser = argparse.ArgumentParser(description="按标签归类博客文章")
    parser.add_argument("--check", action="store_true", help="只校验，不写文件")
    args = parser.parse_args()

    if not BLOG_DIR.exists():
        print(f"没有找到博客目录：{BLOG_DIR}")
        return 1

    articles = collect_articles()
    markdown = build_markdown(articles)

    tag_count = len({t for a in articles for t in a["tags"]})
    if args.check:
        print(f"标签检查通过：{len(articles)} 篇文章、{tag_count} 个标签。")
        return 0

    # 用 LF 换行写入，保证 Windows 与 Linux（CI）输出一致，避免 git diff 误判
    with OUT_MD.open("w", encoding="utf-8", newline="\n") as handle:
        handle.write(markdown)
    print(f"已生成 {OUT_MD.relative_to(REPO_ROOT)}：{len(articles)} 篇文章、{tag_count} 个标签。")
    return 0


if __name__ == "__main__":
    sys.exit(main())
