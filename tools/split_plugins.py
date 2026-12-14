#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""一次性迁移脚本：把 index.html 里的内联插件拆到 docs/assets/js/plugins/。

按已确认的行号边界切片，每个插件包成一个独立的注册文件：

    (function () {
        'use strict';
        if (!window.Document) return;
        Document.register('<名字>', '<功能开关键>', function(hook) { ... 原代码 ... });
    })();

用法：
    python tools/split_plugins.py --dry
    python tools/split_plugins.py
"""

from __future__ import annotations

import argparse
from pathlib import Path

REPO_ROOT = Path(__file__).resolve().parent.parent
INDEX = REPO_ROOT / "docs" / "index.html"
OUT_DIR = REPO_ROOT / "docs" / "assets" / "js" / "plugins"

# (文件名, 注册名, 功能开关键, 起始行, 结束行) —— 1 基，含首含尾
# 结束行是插件函数闭合的 `},` 那一行（已逐行核对）
PLUGINS = [
    ("sidebar-fold.js", "sidebar-fold", "sidebarFold", 3522, 3723),
    ("table-enhance.js", "table-enhance", "tableEnhance", 3729, 3818),
    ("math.js", "math", "math", 3824, 3871),
    ("code-enhance.js", "code-enhance", "codeEnhance", 3875, 3985),
    ("footnote.js", "footnote", None, 3986, 4057),
    ("language.js", "language", "i18n", 4059, 4165),
    ("image-path.js", "image-path", None, 4167, 4202),
    ("comments.js", "comments", "comments", 4204, 4319),
    ("editor.js", "editor", "onlineEditor", 4326, 5403),
    ("music.js", "music", "music", 5405, 7662),
]

HEADER = """/* ============================================================
 *  Document · 插件：{title}
 * ============================================================
 *  功能开关：features.config.js 里的 `{feature}`
 *  由 core/bootstrap.js 统一注册，关闭时本文件不会被加载。
 * ============================================================ */

(function () {{
    'use strict';

    if (!window.Document) {{
        console.warn('[Document] bootstrap.js 未加载，跳过插件：{title}');
        return;
    }}

    Document.register('{name}', {feature_literal}, {body});

}})();
"""


def main() -> int:
    parser = argparse.ArgumentParser()
    parser.add_argument("--dry", action="store_true")
    args = parser.parse_args()

    lines = INDEX.read_text(encoding="utf-8").splitlines()

    OUT_DIR.mkdir(parents=True, exist_ok=True)
    total = 0

    for filename, name, feature, start, end in PLUGINS:
        body_lines = lines[start - 1: end]
        body = "\n".join(body_lines).rstrip()

        # 只剥掉 plugins 数组元素末尾那个分隔逗号：
        # 原代码形如 `function(hook){ ... },`，最后一行是单独的 `},`。
        # 不能笼统地 rstrip(",")，否则会误伤行内逗号与中文注释。
        tail = body.splitlines()
        for idx in range(len(tail) - 1, -1, -1):
            if not tail[idx].strip():
                continue
            stripped = tail[idx].strip()
            if stripped in ("},", "},"):
                tail[idx] = tail[idx].rstrip().rstrip(",")
            break
        body = "\n".join(tail)

        # 缩进 4 空格，嵌进 IIFE 里
        body = "\n".join("    " + ln if ln.strip() else ln for ln in body.splitlines())

        feature_literal = "'%s'" % feature if feature else "null"
        text = HEADER.format(
            title=name,
            name=name,
            feature=feature or "常驻",
            feature_literal=feature_literal,
            body=body,
        )

        count = end - start + 1
        total += count
        if args.dry:
            print(f"{filename:24} 行 {start}-{end}（{count} 行）")
        else:
            with (OUT_DIR / filename).open("w", encoding="utf-8", newline="\n") as handle:
                handle.write(text)
            print(f"写入 {filename}（{count} 行）")

    print(f"合计 {total} 行")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
