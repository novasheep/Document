#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""一次性迁移脚本：把 index.html 里的内联 CSS / JS 拆到独立文件。

只在本次重构中使用，跑完即可删除。它按已知的分节标记切片，
输出到 docs/assets/css/ 与 docs/assets/js/plugins/。

用法：
    python tools/split_index.py --dry     # 只打印切片计划
    python tools/split_index.py           # 实际写文件
"""

from __future__ import annotations

import argparse
import re
from pathlib import Path

REPO_ROOT = Path(__file__).resolve().parent.parent
INDEX = REPO_ROOT / "docs" / "index.html"
CSS_DIR = REPO_ROOT / "docs" / "assets" / "css"
JS_DIR = REPO_ROOT / "docs" / "assets" / "js" / "plugins"


def read_lines() -> list[str]:
    return INDEX.read_text(encoding="utf-8").splitlines(keepends=True)


def find_block(lines: list[str], start_tag: str, end_tag: str) -> tuple[int, int]:
    """返回 (开标签行号, 闭标签行号)，0 基。"""
    start = end = -1
    for i, line in enumerate(lines):
        if start < 0 and start_tag in line:
            start = i
            continue
        if start >= 0 and end_tag in line:
            end = i
            break
    if start < 0 or end < 0:
        raise SystemExit(f"找不到 {start_tag} / {end_tag}")
    return start, end


# CSS 分节：键是文件名，值是该节起始的注释文本（用于定位）
CSS_SECTIONS = [
    ("00-base.css", "全局明暗模式"),
    ("10-layout.css", "统计页卡片与进度条"),
    ("20-tables.css", "表格：细边框"),
    ("30-code.css", "代码块：浅色透明背景"),
    ("40-sidebar.css", "侧边栏（图3 风格"),
    ("50-cover.css", "封面页（首页）"),
    ("60-editor.css", "编辑按钮 ----------"),
    ("70-music.css", "音乐播放器（APlayer）"),
    ("90-overrides.css", "深色模式图标统一提亮"),
]


def main() -> int:
    parser = argparse.ArgumentParser()
    parser.add_argument("--dry", action="store_true")
    args = parser.parse_args()

    lines = read_lines()
    style_start, style_end = find_block(lines, "<style>", "</style>")
    css_body = lines[style_start + 1: style_end]
    print(f"CSS 片段：第 {style_start+2} ~ {style_end} 行，共 {len(css_body)} 行")

    # 按注释锚点找分界（多行注释块的标记文字不一定和 /* 同行）
    anchors: list[tuple[str, int]] = []
    for name, marker in CSS_SECTIONS:
        for i, line in enumerate(css_body):
            if marker in line:
                anchors.append((name, i))
                break
    anchors.sort(key=lambda x: x[1])
    print("CSS 分界：", [(n, i) for n, i in anchors])

    # 记录各段范围
    bounds: list[tuple[str, int, int]] = []
    for idx, (name, begin) in enumerate(anchors):
        end = anchors[idx + 1][1] if idx + 1 < len(anchors) else len(css_body)
        bounds.append((name, begin, end))

    if args.dry:
        for name, b, e in bounds:
            print(f"  {name}: {e-b} 行")
        return 0

    CSS_DIR.mkdir(parents=True, exist_ok=True)
    for name, b, e in bounds:
        text = "".join(css_body[b:e])
        with (CSS_DIR / name).open("w", encoding="utf-8", newline="\n") as handle:
            handle.write(text.strip() + "\n")
        print(f"写入 {name}（{e-b} 行）")

    return 0


if __name__ == "__main__":
    raise SystemExit(main())
