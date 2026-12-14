#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""检查文档站内部的 Markdown 链接是否指向真实存在的文件。

用法::

    python code/check_links.py           # 检查 docs/ 下的内部链接
    python code/check_links.py --all     # 同时检查仓库根目录的 README

规则：
* 只检查站内相对链接与以 ``/`` 开头的站内绝对链接；
* 跳过 ``http(s)://``、``mailto:``、``tel:`` 与纯锚点 ``#xxx``；
* docsify 的根路径 ``/`` 等价于 ``docs/README.md``；
* 允许指向目录（docsify 会自动找该目录下的 README.md）。

退出码：0 全部通过；1 存在失效链接。
"""

from __future__ import annotations

import argparse
import re
import sys
from pathlib import Path
from urllib.parse import unquote, urlsplit

REPO_ROOT = Path(__file__).resolve().parent.parent
DOCS_DIR = REPO_ROOT / "docs"

LINK_RE = re.compile(r"(?<!!)\[[^\]]*\]\(\s*<?([^)\s>]+)>?(?:\s+[\"'][^\"']*[\"'])?\s*\)")
SKIP_PREFIXES = ("http://", "https://", "//", "mailto:", "tel:", "data:", "javascript:")
FENCE_RE = re.compile(r"^(\s*)(`{3,}|~{3,})")
INLINE_CODE_RE = re.compile(r"`[^`\n]*`")

# 侧边栏由 docsify 从站点根目录解析，链接基准与正文不同
SIDEBAR_NAMES = {"_sidebar.md"}


def strip_code(text: str) -> str:
    """把代码块与行内代码替换成空白，避免把示例当成真实链接。"""
    output: list[str] = []
    fence: str | None = None
    for line in text.splitlines():
        match = FENCE_RE.match(line)
        if match:
            marker = match.group(2)[0]
            if fence is None:
                fence = marker
            elif fence == marker:
                fence = None
            output.append("")
            continue
        if fence is not None:
            output.append("")
            continue
        output.append(INLINE_CODE_RE.sub(lambda m: " " * len(m.group(0)), line))
    return "\n".join(output)


def normalize_target(raw: str) -> str:
    """去掉标题锚点与查询串，返回可判定的路径部分。"""
    target = raw.strip()
    if target.startswith("#"):
        return ""
    target = target.split("#", 1)[0].split("?", 1)[0]
    return target


def resolve(source: Path, target: str) -> Path | None:
    """把链接解析成磁盘路径，无法判定时返回 None。"""
    if not target:
        return None
    target = unquote(target)
    if target.startswith("/"):
        return (DOCS_DIR / target.lstrip("/")).resolve()
    if source.name in SIDEBAR_NAMES:
        # 侧边栏的链接相对于「它自己所在的语言目录」解析。
        # docs/_sidebar.md       → docs/
        # docs/zh/_sidebar.md    → docs/zh/      （双语站点的中文镜像）
        return (source.parent / target).resolve()
    return (source.parent / target).resolve()


def exists_on_site(path: Path) -> bool:
    """判断路径是否对应站点上的真实内容。"""
    if path.is_file():
        return True
    if path.is_dir():
        return (path / "README.md").is_file() or (path / "index.html").is_file()
    # docsify 允许省略 .md 后缀
    if not path.suffix and path.with_suffix(".md").is_file():
        return True
    return False


def iter_markdown(include_root: bool) -> list[Path]:
    """收集需要检查的 Markdown 文件。"""
    files = sorted(DOCS_DIR.rglob("*.md"))
    if include_root:
        files.extend(sorted(REPO_ROOT.glob("*.md")))
    return [path for path in files if ".git" not in path.parts]


def check_file(path: Path) -> list[tuple[int, str, str]]:
    """检查单个文件，返回 (行号, 链接, 原因) 列表。"""
    problems: list[tuple[int, str, str]] = []
    try:
        raw_text = path.read_text(encoding="utf-8", errors="replace")
    except OSError as exc:
        return [(0, "-", f"无法读取文件：{exc}")]

    text = strip_code(raw_text)
    for line_no, line in enumerate(text.splitlines(), start=1):
        for match in LINK_RE.finditer(line):
            raw = match.group(1)
            if raw.lower().startswith(SKIP_PREFIXES):
                continue
            target = normalize_target(raw)
            if not target:
                continue
            # 站内绝对路径之外，不允许跳出 docs 目录
            resolved = resolve(path, target)
            if resolved is None:
                continue
            if exists_on_site(resolved):
                continue
            problems.append((line_no, raw, "目标不存在"))
    return problems


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(description="检查站内 Markdown 链接")
    parser.add_argument("--all", action="store_true", help="同时检查仓库根目录的 README")
    args = parser.parse_args(argv)

    if not DOCS_DIR.is_dir():
        print(f"找不到 docs 目录：{DOCS_DIR}", file=sys.stderr)
        return 1

    files = iter_markdown(args.all)
    total_links = 0
    broken: list[tuple[Path, int, str, str]] = []

    for path in files:
        try:
            raw_text = path.read_text(encoding="utf-8", errors="replace")
        except OSError:
            continue
        text = strip_code(raw_text)
        total_links += sum(
            1
            for line in text.splitlines()
            for m in LINK_RE.finditer(line)
            if not m.group(1).lower().startswith(SKIP_PREFIXES) and normalize_target(m.group(1))
        )
        for line_no, link, reason in check_file(path):
            broken.append((path, line_no, link, reason))

    if broken:
        print(f"发现 {len(broken)} 个失效链接：")
        for path, line_no, link, reason in broken:
            relative = path.relative_to(REPO_ROOT).as_posix()
            print(f"  {relative}:{line_no}  ->  {link}  ({reason})")
        return 1

    print(f"链接检查通过：{len(files)} 个文件、{total_links} 条站内链接。")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
