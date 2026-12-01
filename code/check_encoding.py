#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""检查文档文件编码：docs 下的文本文件必须是 UTF-8 且不含 BOM。

Windows 上常见的 GBK 保存会在这里被拦下，避免线上出现乱码。

用法::

    python code/check_encoding.py            # 检查 docs/ 与仓库根目录的 md
    python code/check_encoding.py --quiet    # 只在出错时输出

退出码：0 通过；1 存在非 UTF-8 文件。
"""

from __future__ import annotations

import argparse
import sys
from pathlib import Path

REPO_ROOT = Path(__file__).resolve().parent.parent
DOCS_DIR = REPO_ROOT / "docs"
TEXT_SUFFIXES = {".md", ".html", ".css", ".js", ".json", ".yml", ".yaml", ".txt", ".svg"}
SKIP_PARTS = {".git", "node_modules", "__pycache__", ".idea", ".tmp_tools"}

UTF8_BOM = b"\xef\xbb\xbf"


def iter_text_files() -> list[Path]:
    """收集需要检查的文本文件。"""
    files: list[Path] = []
    for path in DOCS_DIR.rglob("*"):
        if path.is_file() and path.suffix.lower() in TEXT_SUFFIXES:
            if not SKIP_PARTS.intersection(path.parts):
                files.append(path)
    for path in REPO_ROOT.glob("*.md"):
        if path.is_file():
            files.append(path)
    return sorted(files)


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(description="检查文本文件是否为 UTF-8")
    parser.add_argument("--quiet", action="store_true", help="只在出错时输出")
    args = parser.parse_args(argv)

    problems: list[tuple[Path, str]] = []
    for path in iter_text_files():
        try:
            raw = path.read_bytes()
        except OSError as exc:
            problems.append((path, f"无法读取：{exc}"))
            continue
        if raw.startswith(UTF8_BOM):
            problems.append((path, "含 UTF-8 BOM，建议去掉"))
            continue
        try:
            raw.decode("utf-8")
        except UnicodeDecodeError as exc:
            problems.append((path, f"不是 UTF-8（{exc.reason}，位置 {exc.start}）"))

    if problems:
        print(f"发现 {len(problems)} 个编码问题：")
        for path, reason in problems:
            relative = path.relative_to(REPO_ROOT).as_posix()
            print(f"::error file={relative}::{reason}")
            print(f"  {relative}  ->  {reason}")
        return 1

    if not args.quiet:
        print(f"编码检查通过：{len(iter_text_files())} 个文本文件均为 UTF-8。")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
