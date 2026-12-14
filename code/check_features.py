#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""检查功能开关与其实际消费方是否一致。

这类问题很难靠肉眼发现：开关写在配置里，代码里却没读；或者代码读了一个
配置里不存在的键。两种都会让人以为功能坏了。

检查三件事：
  1. features.config.js 里声明的开关，是否在代码里被读取
  2. docsify-config.js 的 PLUGIN_FILES 里引用的开关，是否在配置里存在
  3. 插件文件是否都存在

用法::
    python code/check_features.py
    python code/check_features.py --quiet

退出码：0 通过；1 有问题。
"""

from __future__ import annotations

import argparse
import re
import sys
from pathlib import Path

REPO_ROOT = Path(__file__).resolve().parent.parent
CONFIG_DIR = REPO_ROOT / "docs" / "config"
JS_DIR = REPO_ROOT / "docs" / "assets" / "js"

FEATURES_FILE = CONFIG_DIR / "features.config.js"
INTEGRATIONS_FILE = CONFIG_DIR / "integrations.config.js"
DOCSIFY_CONFIG = JS_DIR / "core" / "docsify-config.js"
PLUGINS_DIR = JS_DIR / "plugins"

# 这些开关不控制「代码是否加载」，而是控制界面元素，
# 由 feature-guards.js 或导航配置处理，不走 Document.features 读取。
UI_ONLY = {
    "statistics",
    "portfolio",
    "tags",
    "archive",
    "footer",
    "rss",
    "sitemap",
}

# 在 docsify-config.js 的 DEPENDENCIES 里按开关控制第三方依赖，
# 这些也算「有消费方」。
DECLARED_IN_DEPENDENCIES = {"search", "pagination", "codeEnhance", "zoomImage",
                            "wordCount", "mermaid", "math", "music"}


def read(path: Path) -> str:
    return path.read_text(encoding="utf-8")


def parse_features() -> list[str]:
    """从 features.config.js 里取出所有开关名。"""
    text = read(FEATURES_FILE)
    # 匹配形如 `  search: true,` 的行，跳过注释
    keys: list[str] = []
    block = re.search(r"window\.DOCUMENT_FEATURES\s*=\s*\{(.*?)\n\};", text, re.S)
    body = block.group(1) if block else text
    for line in body.splitlines():
        line = line.split("//")[0].strip()
        m = re.match(r"([A-Za-z_$][\w$]*)\s*:\s*(true|false)\s*,?$", line)
        if m:
            keys.append(m.group(1))
    return keys


def parse_integrations() -> list[str]:
    """从 integrations.config.js 里取出集成开关名（comments/onlineEditor/music）。"""
    if not INTEGRATIONS_FILE.is_file():
        return []
    text = read(INTEGRATIONS_FILE)
    keys: list[str] = []
    block = re.search(r"window\.DOCUMENT_INTEGRATIONS\s*=\s*\{(.*?)\n\};", text, re.S)
    body = block.group(1) if block else text
    for line in body.splitlines():
        line = line.split("//")[0].strip()
        m = re.match(r"([A-Za-z_$][\w$]*)\s*:\s*(true|false)\s*,?$", line)
        if m:
            keys.append(m.group(1))
    return keys


def parse_plugin_files() -> list[tuple[str, str]]:
    """从 docsify-config.js 的 PLUGIN_FILES 里取出 (开关名, 文件名)。"""
    text = read(DOCSIFY_CONFIG)
    block = re.search(r"var PLUGIN_FILES\s*=\s*\[(.*?)\n\s*\];", text, re.S)
    if not block:
        return []
    result: list[tuple[str, str]] = []
    for m in re.finditer(
        r"\{\s*feature:\s*(null|'([\w$]+)'|\"([\w$]+)\")\s*,\s*file:\s*'([\w.\-]+)'",
        block.group(1),
    ):
        feature = m.group(2) or m.group(3) or ""
        result.append((feature, m.group(4)))
    return result


def all_js_text() -> str:
    """把 docs 下所有 js 与 index.html 拼起来，用于搜索引用。"""
    chunks: list[str] = []
    for path in JS_DIR.rglob("*.js"):
        chunks.append(read(path))
    index = REPO_ROOT / "docs" / "index.html"
    if index.is_file():
        chunks.append(read(index))
    return "\n".join(chunks)


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(description="检查功能开关一致性")
    parser.add_argument("--quiet", action="store_true")
    args = parser.parse_args(argv)

    problems: list[str] = []

    if not FEATURES_FILE.is_file():
        print(f"找不到 {FEATURES_FILE}", file=sys.stderr)
        return 1

    declared = parse_features()
    declared.extend(parse_integrations())
    if not declared:
        problems.append("features.config.js 里没有解析到任何开关")

    plugin_entries = parse_plugin_files()
    referenced_by_plugins = {f for f, _ in plugin_entries if f}
    js_text = all_js_text()

    # 1. 每个声明的开关是否有人读取
    for key in declared:
        if key in UI_ONLY or key in referenced_by_plugins:
            continue
        # 检查代码里有没有 features.<key> 或 features['<key>'] 的读取
        patterns = [
            rf"features\.{re.escape(key)}\b",
            rf"features\[['\"]{re.escape(key)}['\"]\]",
            rf"D\.features\.{re.escape(key)}\b",
        ]
        if not any(re.search(p, js_text) for p in patterns):
            if key in DECLARED_IN_DEPENDENCIES:
                continue
            problems.append(
                f"功能开关 `{key}` 在配置里声明了，但代码里没有任何地方读取它"
            )

    # 2. PLUGIN_FILES 引用的开关必须在配置里存在
    for feature, filename in plugin_entries:
        if feature and feature not in declared:
            problems.append(
                f"PLUGIN_FILES 引用了开关 `{feature}`，但 features.config.js 里没有这个键"
                f"（对应插件 {filename}）"
            )
        # 3. 插件文件必须存在
        if not (PLUGINS_DIR / filename).is_file():
            problems.append(f"PLUGIN_FILES 引用了不存在的插件文件：{filename}")

    # 4. 插件目录里的文件都应在 PLUGIN_FILES 里登记
    registered_files = {f for _, f in plugin_entries}
    for path in sorted(PLUGINS_DIR.glob("*.js")):
        if path.name not in registered_files:
            problems.append(
                f"插件 {path.name} 没有被 docsify-config.js 的 PLUGIN_FILES 登记，不会加载"
            )

    if problems:
        if not args.quiet:
            print(f"功能开关检查发现 {len(problems)} 个问题：")
            for item in problems:
                print(f"  - {item}")
        return 1

    if not args.quiet:
        print(
            f"功能开关检查通过：{len(declared)} 个开关、"
            f"{len(plugin_entries)} 个插件登记、"
            f"{len(registered_files)} 个插件文件。"
        )
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
