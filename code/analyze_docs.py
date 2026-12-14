#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""统计本仓库的文档与代码规模，生成统计页与统计数据。

用法::

    python code/analyze_docs.py            # 生成 docs/stats/README.md 与 data/stats.json
    python code/analyze_docs.py --check    # CI 校验模式：只检查能否正常统计
    python code/analyze_docs.py --stdout   # 只把 Markdown 打印到标准输出

脚本只依赖 Python 标准库，可在 GitHub Actions 与本地 Python 3.9+ 直接运行。
"""

from __future__ import annotations

import argparse
import json
import math
import os
import re
import subprocess
import sys
from collections import Counter
from datetime import datetime, timedelta, timezone
from pathlib import Path

REPO_ROOT = Path(__file__).resolve().parent.parent
DOCS_DIR = REPO_ROOT / "docs"
OUT_MARKDOWN = DOCS_DIR / "stats" / "README.md"
OUT_JSON = REPO_ROOT / "data" / "stats.json"
HISTORY_JSON = REPO_ROOT / "data" / "stats-history.json"
# 历史快照最多保留多少条（按天去重，一年足够看趋势）
HISTORY_LIMIT = 400

# 统计时跳过的目录（相对仓库根目录的任意层级）
SKIP_DIRS = {
    ".git",
    ".github/workflows",  # 工作流本身不算文档，仍会单独统计
    ".idea",
    ".vscode",
    ".venv",
    "venv",
    "node_modules",
    "__pycache__",
    ".tmp_tools",
    "logs",
}

# 站点分区（docs 下的一级目录），用于分类统计
SECTION_LABELS = {
    "blog": "博客",
    "showcase": "作品集",
    "guide": "使用指南",
    "stats": "统计面板",
    "zh": "中文镜像",
    "assets": "静态资源",
}

MARKDOWN_SUFFIXES = {".md", ".markdown"}
CODE_SUFFIXES = {
    ".py": "Python",
    ".js": "JavaScript",
    ".ts": "TypeScript",
    ".ps1": "PowerShell",
    ".bat": "Batch",
    ".sh": "Shell",
    ".yml": "YAML",
    ".yaml": "YAML",
    ".json": "JSON",
    ".html": "HTML",
    ".css": "CSS",
}
IMAGE_SUFFIXES = {".png", ".jpg", ".jpeg", ".gif", ".webp", ".svg", ".ico", ".bmp"}

CJK_RE = re.compile(r"[\u4e00-\u9fff\u3400-\u4dbf\uf900-\ufaff]")
WORD_RE = re.compile(r"[A-Za-z0-9_][A-Za-z0-9_'\-]*")
HEADING_RE = re.compile(r"^#{1,6}\s+\S", re.MULTILINE)
FENCE_RE = re.compile(r"^```", re.MULTILINE)
IMAGE_RE = re.compile(r"!\[[^\]]*\]\([^)]+\)|<img\s", re.IGNORECASE)
LINK_RE = re.compile(r"(?<!!)\[[^\]]*\]\([^)]+\)")


# --------------------------------------------------------------------------- #
# 工具函数
# --------------------------------------------------------------------------- #
def human_size(num_bytes: float) -> str:
    """把字节数格式化为便于阅读的字符串。"""
    units = ["B", "KB", "MB", "GB"]
    size = float(num_bytes)
    for unit in units:
        if size < 1024 or unit == units[-1]:
            return f"{size:.1f} {unit}" if unit != "B" else f"{int(size)} B"
        size /= 1024
    return f"{size:.1f} GB"


def human_number(value: int) -> str:
    """给大数字加千分位。"""
    return f"{value:,}"


def run_git(args: list[str], timeout: int = 20) -> str:
    """执行 git 命令，失败时返回空字符串而不是抛异常。"""
    try:
        proc = subprocess.run(
            ["git", *args],
            cwd=str(REPO_ROOT),
            stdout=subprocess.PIPE,
            stderr=subprocess.DEVNULL,
            timeout=timeout,
        )
        if proc.returncode != 0:
            return ""
        return proc.stdout.decode("utf-8", errors="replace").strip()
    except (OSError, subprocess.SubprocessError):
        return ""


def is_skipped(rel_path: Path) -> bool:
    """判断相对路径是否属于需要跳过的目录。"""
    parts = rel_path.parts
    for index in range(1, len(parts)):
        if "/".join(parts[:index]) in SKIP_DIRS or parts[index - 1] in SKIP_DIRS:
            return True
    return False


def iter_repo_files() -> list[Path]:
    """遍历仓库中的普通文件（跳过 .git 等目录）。"""
    files: list[Path] = []
    for path in REPO_ROOT.rglob("*"):
        if not path.is_file():
            continue
        rel = path.relative_to(REPO_ROOT)
        if is_skipped(rel):
            continue
        files.append(rel)
    return sorted(files)


def count_words(text: str) -> int:
    """中英文混合字数：中日韩字符逐字计数，拉丁文按词计数。"""
    cjk = len(CJK_RE.findall(text))
    latin = len(WORD_RE.findall(CJK_RE.sub(" ", text)))
    return cjk + latin


def write_utf8(path: Path, text: str) -> None:
    """以 UTF-8 + LF 写入文件，保证 Windows 与 Linux 输出一致。"""
    path.parent.mkdir(parents=True, exist_ok=True)
    with path.open("w", encoding="utf-8", newline="\n") as handle:
        handle.write(text)


def read_repo_slug() -> str:
    """从 docs/config/site.config.js 里取出 owner/name，用于生成提交链接。

    读不到时返回空串，调用方应自行降级（不生成外链）。
    这样 fork 之后统计页的提交链接会自动指向使用者的仓库。
    """
    config = DOCS_DIR / "config" / "site.config.js"
    try:
        text = config.read_text(encoding="utf-8")
    except OSError:
        return ""

    # 只在 repository: { ... } 段里找，避免误取 site.name
    block = re.search(r"repository\s*:\s*\{(.*?)\}", text, re.S)
    if not block:
        return ""
    body = block.group(1)

    def pick(key: str) -> str:
        m = re.search(rf"{key}\s*:\s*['\"]([^'\"]*)['\"]", body)
        return m.group(1).strip() if m else ""

    owner, name = pick("owner"), pick("name")
    return f"{owner}/{name}" if owner and name else ""


# --------------------------------------------------------------------------- #
# 统计逻辑
# --------------------------------------------------------------------------- #
def extract_title(text: str) -> str:
    """从 Markdown 正文中提取第一个一级标题。"""
    match = re.search(r"^#\s+(.+?)\s*$", text, re.MULTILINE)
    return match.group(1).strip() if match else ""


def analyze_markdown(rel_path: Path) -> dict:
    """统计单个 Markdown 文件的规模。"""
    absolute = REPO_ROOT / rel_path
    try:
        text = absolute.read_text(encoding="utf-8", errors="replace")
    except OSError:
        text = ""
    return {
        "path": rel_path.as_posix(),
        "title": extract_title(text) or rel_path.stem,
        "bytes": absolute.stat().st_size if absolute.exists() else 0,
        "lines": text.count("\n") + (1 if text and not text.endswith("\n") else 0),
        "words": count_words(text),
        "headings": len(HEADING_RE.findall(text)),
        "code_blocks": len(FENCE_RE.findall(text)) // 2,
        "images": len(IMAGE_RE.findall(text)),
        "links": len(LINK_RE.findall(text)),
    }


def section_of(rel_path: Path) -> str:
    """把文件归类到站点分区。"""
    parts = rel_path.parts
    if parts and parts[0] == "docs" and len(parts) > 1:
        head = parts[1]
        if head.endswith(".md") or head.endswith(".html") or head.startswith("_"):
            return "站点首页"
        if head == "en":
            return "英文文档"
        return SECTION_LABELS.get(head, head)
    if parts and parts[0] == "docs":
        return "站点首页"
    if parts and parts[0] in {"code", "scripts"}:
        return "自动化脚本"
    if parts and parts[0] in {"data", "models"}:
        return "数据与模型"
    if parts and parts[0] == ".github":
        return "工作流配置"
    return "仓库根目录"


def collect_file_stats(files: list[Path]) -> dict:
    """汇总文件类型、体积与目录分布。"""
    suffix_counter: Counter[str] = Counter()
    suffix_bytes: Counter[str] = Counter()
    section_bytes: Counter[str] = Counter()
    section_files: Counter[str] = Counter()
    total_bytes = 0
    image_count = 0
    image_bytes = 0
    code_lines = 0
    code_language_lines: Counter[str] = Counter()

    for rel in files:
        absolute = REPO_ROOT / rel
        try:
            size = absolute.stat().st_size
        except OSError:
            size = 0
        total_bytes += size
        suffix = rel.suffix.lower() or "(无扩展名)"
        suffix_counter[suffix] += 1
        suffix_bytes[suffix] += size
        section = section_of(rel)
        section_bytes[section] += size
        section_files[section] += 1

        if suffix in IMAGE_SUFFIXES:
            image_count += 1
            image_bytes += size

        if suffix in CODE_SUFFIXES:
            try:
                text = absolute.read_text(encoding="utf-8", errors="replace")
                lines = text.count("\n")
            except OSError:
                lines = 0
            code_lines += lines
            code_language_lines[CODE_SUFFIXES[suffix]] += lines

    return {
        "total_files": len(files),
        "total_bytes": total_bytes,
        "suffix_counts": dict(suffix_counter.most_common()),
        "suffix_bytes": dict(suffix_bytes.most_common()),
        "section_files": dict(section_files.most_common()),
        "section_bytes": dict(section_bytes.most_common()),
        "image_count": image_count,
        "image_bytes": image_bytes,
        "code_lines": code_lines,
        "code_language_lines": dict(code_language_lines.most_common()),
    }


def collect_git_stats() -> dict:
    """收集 git 历史相关信息，非 git 仓库时返回空结构。"""
    if not (REPO_ROOT / ".git").exists():
        return {"available": False}

    head = run_git(["rev-parse", "--short", "HEAD"])
    branch = run_git(["rev-parse", "--abbrev-ref", "HEAD"])
    total_commits = run_git(["rev-list", "--count", "HEAD"])
    first_commit = run_git(["log", "--reverse", "--date=short", "--format=%cs", "-1"])
    last_commit_date = run_git(["log", "-1", "--date=short", "--format=%cs"])
    last_commit_subject = run_git(["log", "-1", "--format=%s"])

    contributors_raw = run_git(["shortlog", "-sne", "HEAD"])
    # 同一个人的不同 git 身份合并展示（本地 commit 用 yangfanao，GitHub 上用 novasheep）
    IDENTITY_ALIASES = {
        "yangfanao": "novasheep",
        "2364917935@qq.com": "novasheep",
    }
    merged: dict[str, dict] = {}
    for line in contributors_raw.splitlines():
        line = line.strip()
        if not line:
            continue
        match = re.match(r"(\d+)\s+(.*?)\s*<(.+)>", line)
        if match:
            count = int(match.group(1))
            name = match.group(2)
            email = match.group(3)
            canonical = IDENTITY_ALIASES.get(name.lower(), IDENTITY_ALIASES.get(email.lower(), name))
            bucket = merged.setdefault(canonical, {"commits": 0, "name": canonical, "emails": set()})
            bucket["commits"] += count
            bucket["emails"].add(email)
    contributors = [
        {"commits": item["commits"], "name": item["name"], "email": sorted(item["emails"])[0]}
        for item in merged.values()
    ]
    contributors.sort(key=lambda item: item["commits"], reverse=True)

    months_raw = run_git(["log", "--date=format:%Y-%m", "--format=%ad"])
    month_counter = Counter(months_raw.split())

    recent_raw = run_git(["log", "-8", "--date=short", "--format=%h%x1f%cs%x1f%s"])
    recent = []
    for line in recent_raw.splitlines():
        parts = line.split("\x1f")
        if len(parts) == 3:
            recent.append({"hash": parts[0], "date": parts[1], "subject": parts[2]})

    tags_raw = run_git(["tag", "--sort=-creatordate"])
    branches_raw = run_git(["branch", "-r", "--format=%(refname:short)"])

    return {
        "available": True,
        "head": head,
        "branch": branch,
        "total_commits": int(total_commits) if total_commits.isdigit() else 0,
        "first_commit_date": first_commit,
        "last_commit_date": last_commit_date,
        "last_commit_subject": last_commit_subject,
        "contributors": contributors[:10],
        "contributor_count": len(contributors),
        "monthly_commits": dict(sorted(month_counter.items())[-12:]),
        "recent_commits": recent,
        "tags": [tag for tag in tags_raw.splitlines() if tag][:10],
        "remote_branches": [b for b in branches_raw.splitlines() if b and "HEAD" not in b],
    }


def load_history() -> list[dict]:
    """读取历史快照；文件不存在或损坏时返回空列表。"""
    if not HISTORY_JSON.exists():
        return []
    try:
        data = json.loads(HISTORY_JSON.read_text(encoding="utf-8"))
    except (json.JSONDecodeError, OSError):
        return []
    if not isinstance(data, list):
        return []
    return [item for item in data if isinstance(item, dict) and item.get("date")]


def append_history(payload: dict) -> list[dict]:
    """把本次统计追加到历史快照里，同一天只保留最后一条。"""
    history = load_history()
    record = {
        "date": payload["generated_at"][:10],
        "generated_at": payload["generated_at"],
        "md_files": payload["markdown"]["files"],
        "md_words": payload["markdown"]["words"],
        "md_lines": payload["markdown"]["lines"],
        "md_bytes": payload["markdown"]["bytes"],
        "code_lines": payload["repo"]["code_lines"],
        "total_bytes": payload["repo"]["total_bytes"],
        "total_files": payload["repo"]["total_files"],
        "commits": payload["git"].get("total_commits", 0) if payload["git"].get("available") else 0,
    }

    # 同一天覆盖，避免一天跑多次产生重复点
    history = [item for item in history if item.get("date") != record["date"]]
    history.append(record)
    history.sort(key=lambda item: item.get("date", ""))
    history = history[-HISTORY_LIMIT:]

    HISTORY_JSON.parent.mkdir(parents=True, exist_ok=True)
    HISTORY_JSON.write_text(
        json.dumps(history, ensure_ascii=False, indent=2) + "\n",
        encoding="utf-8",
    )
    return history


def build_payload() -> dict:
    """汇总所有统计数据。"""
    files = iter_repo_files()
    file_stats = collect_file_stats(files)

    md_files = [rel for rel in files if rel.suffix.lower() in MARKDOWN_SUFFIXES]
    md_details = [analyze_markdown(rel) for rel in md_files]
    md_details.sort(key=lambda item: item["words"], reverse=True)

    site_md = [
        item
        for item in md_details
        if item["path"].startswith("docs/") and not Path(item["path"]).name.startswith("_")
    ]

    for item in site_md[:15]:
        item["last_modified"] = run_git(["log", "-1", "--date=short", "--format=%cs", "--", item["path"]])

    markdown_summary = {
        "files": len(md_details),
        "words": sum(item["words"] for item in md_details),
        "lines": sum(item["lines"] for item in md_details),
        "headings": sum(item["headings"] for item in md_details),
        "code_blocks": sum(item["code_blocks"] for item in md_details),
        "images": sum(item["images"] for item in md_details),
        "links": sum(item["links"] for item in md_details),
        "bytes": sum(item["bytes"] for item in md_details),
    }

    section_md: dict[str, dict] = {}
    for item in md_details:
        section = section_of(Path(item["path"]))
        bucket = section_md.setdefault(section, {"files": 0, "words": 0, "lines": 0})
        bucket["files"] += 1
        bucket["words"] += item["words"]
        bucket["lines"] += item["lines"]

    generated_at = datetime.now(timezone(timedelta(hours=8)))

    return {
        "generated_at": generated_at.strftime("%Y-%m-%d %H:%M:%S"),
        "generated_at_iso": generated_at.isoformat(),
        "repo": {
            "name": REPO_ROOT.name,
            **file_stats,
        },
        "markdown": markdown_summary,
        "markdown_by_section": dict(
            sorted(section_md.items(), key=lambda kv: kv[1]["words"], reverse=True)
        ),
        "top_documents": site_md[:15],
        "git": collect_git_stats(),
    }


# --------------------------------------------------------------------------- #
# 渲染
# --------------------------------------------------------------------------- #
def bar(value: float, maximum: float, color: str = "#42b883", width: int = 100) -> str:
    """生成一条内联样式的进度条 HTML。"""
    ratio = 0 if maximum <= 0 else max(value / maximum, 0.02)
    percent = round(ratio * 100, 1)
    return (
        f'<span class="stat-bar" style="display:inline-block;width:{width}%;'
        f'border-radius:999px;overflow:hidden;height:10px;vertical-align:middle;">'
        f'<span style="display:block;height:10px;width:{percent}%;'
        f'background:{color};border-radius:999px;"></span></span>'
    )


def card(title: str, value: str, hint: str = "", color: str = "#42b883") -> str:
    """生成一个指标卡片 HTML。

    用 class 承载配色，深色模式由站点 CSS 覆盖；这里只保留强调色。
    """
    hint_html = (
        f'<div class="stat-card-hint">{hint}</div>' if hint else ""
    )
    return (
        f'<div class="stat-card">'
        f'<div class="stat-card-title">{title}</div>'
        f'<div class="stat-card-value" style="color:{color};">{value}</div>'
        f'{hint_html}</div>'
    )


def nice_ticks(vmin: float, vmax: float, count: int = 5) -> list[float]:
    """算出好看的刻度值（1/2/5 × 10^n 步长），像图表库那样。"""
    if vmax <= vmin:
        vmax = vmin + 1
    raw = (vmax - vmin) / max(1, count - 1)
    magnitude = 10 ** math.floor(math.log10(raw)) if raw > 0 else 1
    for mult in (1, 2, 2.5, 5, 10):
        step = magnitude * mult
        if step >= raw:
            break
    start = math.floor(vmin / step) * step
    end = math.ceil(vmax / step) * step
    ticks = []
    value = start
    # 防止浮点误差导致死循环
    for _ in range(64):
        if value > end + step * 0.5:
            break
        ticks.append(round(value, 6))
        value += step
    return ticks


def fmt_tick(value: float) -> str:
    """刻度标签：大数字用「1.2k / 3.4万」这种短写法。"""
    if value >= 10000:
        return f"{value / 10000:.1f}万".replace(".0万", "万")
    if value >= 1000:
        return f"{value / 1000:.1f}k".replace(".0k", "k")
    return str(int(value)) if float(value).is_integer() else f"{value:g}"


def chart_svg(
    points: list[tuple[str, float]],
    color: str = "#42b883",
    width: int = 760,
    height: int = 260,
    unit: str = "",
) -> str:
    """画一张带坐标轴、网格线、刻度标签的折线图（纯内联 SVG，零依赖）。

    points: [(日期标签, 数值), ...]
    """
    if len(points) < 2:
        return ""

    values = [v for _, v in points]
    labels = [d for d, _ in points]
    ticks = nice_ticks(min(values), max(values))
    if len(ticks) < 2:
        ticks = [min(values), max(values)]

    y_min, y_max = ticks[0], ticks[-1]
    y_span = (y_max - y_min) or 1

    # 左侧留给 Y 轴标签，底部留给 X 轴标签
    pad_left = 52
    pad_right = 16
    pad_top = 14
    pad_bottom = 34
    inner_w = width - pad_left - pad_right
    inner_h = height - pad_top - pad_bottom

    def px(i: int) -> float:
        return pad_left + inner_w * i / (len(points) - 1)

    def py(v: float) -> float:
        return pad_top + inner_h * (1 - (v - y_min) / y_span)

    coords = [(px(i), py(v)) for i, (_, v) in enumerate(points)]

    line_d = " ".join(
        f'{"M" if i == 0 else "L"}{x:.1f},{y:.1f}' for i, (x, y) in enumerate(coords)
    )
    base_y = pad_top + inner_h
    area_d = (
        f"M{coords[0][0]:.1f},{base_y:.1f} "
        + " ".join(f"L{x:.1f},{y:.1f}" for x, y in coords)
        + f" L{coords[-1][0]:.1f},{base_y:.1f} Z"
    )

    parts: list[str] = []
    parts.append(
        f'<svg class="chart" viewBox="0 0 {width} {height}" '
        f'role="img" aria-label="历史趋势折线图">'
    )
    parts.append(
        '<defs><linearGradient id="chartFill" x1="0" y1="0" x2="0" y2="1">'
        f'<stop offset="0%" stop-color="{color}" stop-opacity="0.22"/>'
        f'<stop offset="100%" stop-color="{color}" stop-opacity="0"/>'
        "</linearGradient></defs>"
    )

    # 横向网格线 + Y 轴刻度
    for tick in ticks:
        y = py(tick)
        parts.append(
            f'<line class="chart-grid" x1="{pad_left}" y1="{y:.1f}" '
            f'x2="{width - pad_right}" y2="{y:.1f}"/>'
        )
        parts.append(
            f'<text class="chart-axis" x="{pad_left - 10}" y="{y + 4:.1f}" '
            f'text-anchor="end">{fmt_tick(tick)}</text>'
        )

    # 面积 + 折线
    parts.append(f'<path d="{area_d}" fill="url(#chartFill)"/>')
    parts.append(
        f'<path d="{line_d}" fill="none" stroke="{color}" stroke-width="2.2" '
        f'stroke-linejoin="round" stroke-linecap="round"/>'
    )

    # 数据点
    for x, y in coords:
        parts.append(
            f'<circle cx="{x:.1f}" cy="{y:.1f}" r="3.5" fill="#fff" '
            f'stroke="{color}" stroke-width="2"/>'
        )

    # X 轴标签：点多时只标首、中、尾，避免挤成一团
    n = len(labels)
    if n <= 6:
        show = list(range(n))
    else:
        show = [0, n // 2, n - 1]
    for i in show:
        x = px(i)
        anchor = "start" if i == 0 else ("end" if i == n - 1 else "middle")
        parts.append(
            f'<text class="chart-axis" x="{x:.1f}" y="{base_y + 20:.1f}" '
            f'text-anchor="{anchor}">{labels[i]}</text>'
        )

    # 末端数值标注
    last_x, last_y = coords[-1]
    parts.append(
        f'<text class="chart-value" x="{last_x - 6:.1f}" y="{last_y - 10:.1f}" '
        f'text-anchor="end">{fmt_tick(values[-1])}{unit}</text>'
    )

    parts.append("</svg>")
    return "".join(parts)


def render_history(history: list[dict]) -> list[str]:
    """渲染「历史趋势」小节。"""
    lines: list[str] = []
    add = lines.append

    add("## 历史趋势")
    add("")

    if len(history) < 2:
        add(
            "> 目前只有一次记录。每运行一次统计脚本就会存一条快照，"
            "积累两天以上这里就会出现趋势图。"
        )
        add("")
        return lines

    dates = [item["date"] for item in history]
    words = [float(item.get("md_words", 0)) for item in history]
    files = [float(item.get("md_files", 0)) for item in history]
    commits = [float(item.get("commits", 0)) for item in history]

    first, last = history[0], history[-1]
    word_delta = last.get("md_words", 0) - first.get("md_words", 0)
    file_delta = last.get("md_files", 0) - first.get("md_files", 0)
    sign = "+" if word_delta >= 0 else ""

    add(
        f"> 共 {len(history)} 条快照，从 **{first['date']}** 到 **{last['date']}**。"
        f" 字数 {sign}{human_number(word_delta)}，文档 {file_delta:+d} 篇。"
    )
    add("")

    add("### 字数变化")
    add("")
    add(chart_svg(list(zip(dates, words)), color="#42b883", unit=" 字"))
    add("")
    add(
        f'<p class="chart-meta">{dates[0]} · {human_number(int(words[0]))} 字'
        f' → {dates[-1]} · {human_number(int(words[-1]))} 字</p>'
    )
    add("")

    add("### 文档数量变化")
    add("")
    add(chart_svg(list(zip(dates, files)), color="#6c8ebf", unit=" 篇"))
    add("")
    add(
        f'<p class="chart-meta">{dates[0]} · {int(files[0])} 篇'
        f' → {dates[-1]} · {int(files[-1])} 篇</p>'
    )
    add("")

    if any(commits):
        add("### 提交次数变化")
        add("")
        add(chart_svg(list(zip(dates, commits)), color="#e6a23c", unit=" 次"))
        add("")
        add(
            f'<p class="chart-meta">{dates[0]} · {int(commits[0])} 次'
            f' → {dates[-1]} · {int(commits[-1])} 次</p>'
        )
        add("")

    add("### 快照明细")
    add("")
    add('<div class="center-table">')
    add("")
    add("| 日期 | 文档 | 字数 | 行数 | 代码行 | 提交 |")
    add("| :--- | ---: | ---: | ---: | ---: | ---: |")
    for item in reversed(history[-12:]):
        add(
            f'| {item["date"]} | {item.get("md_files", 0)} | '
            f'{human_number(item.get("md_words", 0))} | '
            f'{human_number(item.get("md_lines", 0))} | '
            f'{human_number(item.get("code_lines", 0))} | '
            f'{item.get("commits", 0)} |'
        )
    add("")
    add("</div>")
    add("")

    return lines


def render_markdown(payload: dict) -> str:
    """把统计数据渲染成 docsify 页面。"""
    repo = payload["repo"]
    md = payload["markdown"]
    git = payload["git"]

    lines: list[str] = []
    add = lines.append

    add("# 项目统计")
    add("")
    add(
        f'> 数据由 `code/analyze_docs.py` 自动生成于 **{payload["generated_at"]}**（UTC+8）。'
        f' 本地运行 `stats.bat` 或推送后由 GitHub Actions 自动刷新。'
    )
    add("")

    add('<div style="display:flex;flex-wrap:wrap;gap:12px;margin:18px 0;">')
    add(card("Markdown 文档", human_number(md["files"]), f'{human_number(md["words"])} 字'))
    add(
        card(
            "站点正文",
            human_number(sum(i["words"] for i in payload["top_documents"])),
            f'{len(payload["top_documents"])} 篇页面',
        )
    )
    add(card("代码行数", human_number(repo["code_lines"]), "code / scripts / 工作流"))
    add(card("图片资源", human_number(repo["image_count"]), human_size(repo["image_bytes"]), "#e6a23c"))
    add(card("仓库体积", human_size(repo["total_bytes"]), f'{human_number(repo["total_files"])} 个文件', "#6c8ebf"))
    if git.get("available"):
        add(card("提交次数", human_number(git["total_commits"]), f'最近 {git["last_commit_date"]}', "#b06cbf"))
    add("</div>")
    add("")

    add("## 文档规模")
    add("")
    add('<div class="center-table">')
    add("")
    add("| 指标 | 数值 |")
    add("| :--- | ---: |")
    add(f'| Markdown 文件 | {human_number(md["files"])} |')
    add(f'| 总字数（中英文混合） | {human_number(md["words"])} |')
    add(f'| 总行数 | {human_number(md["lines"])} |')
    add(f'| 标题数量 | {human_number(md["headings"])} |')
    add(f'| 代码块 | {human_number(md["code_blocks"])} |')
    add(f'| 图片引用 | {human_number(md["images"])} |')
    add(f'| 链接数量 | {human_number(md["links"])} |')
    add(f'| 文档体积 | {human_size(md["bytes"])} |')
    add("")
    add("</div>")
    add("")

    add("## 分区占比")
    add("")
    sections = payload["markdown_by_section"]
    max_words = max((item["words"] for item in sections.values()), default=1)
    add('<div class="center-table">')
    add("")
    add("| 分区 | 文档数 | 字数 | 占比 |")
    add("| :--- | ---: | ---: | :--- |")
    for name, item in sections.items():
        add(f'| {name} | {item["files"]} | {human_number(item["words"])} | {bar(item["words"], max_words)} |')
    add("")
    add("</div>")
    add("")

    add("## 文件类型分布")
    add("")
    suffix_counts = repo["suffix_counts"]
    max_count = max(suffix_counts.values(), default=1)
    add('<div class="center-table">')
    add("")
    add("| 类型 | 文件数 | 体积 | 占比 |")
    add("| :--- | ---: | ---: | :--- |")
    for suffix, count in list(suffix_counts.items())[:12]:
        size = repo["suffix_bytes"].get(suffix, 0)
        label = "无扩展名" if suffix == "(无扩展名)" else f"`{suffix}`"
        add(f'| {label} | {count} | {human_size(size)} | {bar(count, max_count, "#6c8ebf")} |')
    add("")
    add("</div>")
    add("")

    add("## 篇幅最长的文档")
    add("")
    add('<div class="center-table">')
    add("")
    add("| # | 文档 | 字数 | 行数 | 最近更新 |")
    add("| ---: | :---: | ---: | ---: | :---: |")
    for index, item in enumerate(payload["top_documents"], start=1):
        modified = item.get("last_modified") or "—"
        link = item["path"].replace("docs/", "", 1)
        title = item["title"]
        add(
            f'| {index} | [{title}](/{link}) | {human_number(item["words"])} | '
            f'{human_number(item["lines"])} | {modified} |'
        )
    add("")
    add("</div>")
    add("")

    if git.get("available"):
        add("## 提交活跃度")
        add("")
        months = git["monthly_commits"]
        max_month = max(months.values(), default=1)
        add('<div class="center-table">')
        add("")
        add("| 月份 | 提交数 | 占比 |")
        add("| :--- | ---: | :--- |")
        for month, count in months.items():
            add(f"| {month} | {count} | {bar(count, max_month, '#e6a23c')} |")
        add("")
        add("</div>")
        add("")

        add("## 贡献者")
        add("")
        if git["contributors"]:
            add('<div class="center-table">')
            add("")
            add("| 贡献者 | 提交数 |")
            add("| :--- | ---: |")
            for person in git["contributors"]:
                add(f'| {person["name"]} | {person["commits"]} |')
            add("")
            add("</div>")
        else:
            add("暂无提交记录。")
        add("")

        add("## 最近提交")
        add("")
        add("| 提交 | 日期 | 说明 |")
        add("| :---: | :---: | :--- |")
        # 仓库标识从 config/site.config.js 读取，fork 后链接自动指向自己的仓库，
        # 不需要改脚本。
        repo_slug = read_repo_slug()
        for commit in git["recent_commits"]:
            subject = commit["subject"].replace("|", "\\|")
            sha = commit["hash"]
            # 有仓库标识时链接到 GitHub 的 commit 页；没有就只显示哈希，
            # 避免生成 https://github.com//commit/... 这种坏链接
            if repo_slug:
                link = f"[`{sha}`](https://github.com/{repo_slug}/commit/{sha})"
            else:
                link = f"`{sha}`"
            add(f'| {link} | {commit["date"]} | {subject} |')
        add("")

        add("## 仓库状态")
        add("")
        add('<div class="center-table">')
        add("")
        add("| 项目 | 值 |")
        add("| :---: | :---: |")
        add(f'| 当前分支 | `{git["branch"]}` |')
        add(f'| 最新提交 | `{git["head"]}` |')
        add(f'| 首次提交 | {git["first_commit_date"] or "—"} |')
        add(f'| 远程分支 | {", ".join(f"`{b}`" for b in git["remote_branches"]) or "—"} |')
        add(f'| 标签 | {", ".join(f"`{t}`" for t in git["tags"]) or "—"} |')
        add("")
        add("</div>")
        add("")

    # 历史趋势（放在 git 区块之后、结尾说明之前）
    lines.extend(render_history(payload.get("history") or []))

    add("---")
    add("")
    add(
        "> 这些数字由脚本自动算出，跳过 `.git`、`.idea`、`node_modules`、`venv` 等目录。"
        "字数的算法是中文按字、英文按词，代码块里的内容也算在内。"
    )
    add("")

    return "\n".join(lines)


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(description="统计仓库文档规模并生成统计页")
    parser.add_argument("--check", action="store_true", help="CI 校验模式：只验证脚本可运行")
    parser.add_argument("--stdout", action="store_true", help="把 Markdown 输出到标准输出")
    parser.add_argument("--quiet", action="store_true", help="不打印摘要")
    args = parser.parse_args(argv)

    payload = build_payload()
    # 历史趋势要参与渲染，所以先读出已有快照；
    # 只有真正写文件的模式才会追加今天这一条，--check / --stdout 不污染历史。
    payload["history"] = load_history()
    markdown = render_markdown(payload)

    if args.stdout:
        sys.stdout.write(markdown)
        return 0

    if args.check:
        if not markdown.strip().startswith("# "):
            print("统计页渲染异常：未生成标题", file=sys.stderr)
            return 1
        if not args.quiet:
            print(
                f"统计校验通过：{payload['repo']['total_files']} 个文件、"
                f"{payload['markdown']['files']} 篇 Markdown、"
                f"{payload['markdown']['words']} 字"
            )
        return 0

    # 追加历史快照，再用带新快照的数据重新渲染一次
    payload["history"] = append_history(payload)
    markdown = render_markdown(payload)

    OUT_MARKDOWN.parent.mkdir(parents=True, exist_ok=True)
    OUT_JSON.parent.mkdir(parents=True, exist_ok=True)
    write_utf8(OUT_MARKDOWN, markdown)
    write_utf8(OUT_JSON, json.dumps(payload, ensure_ascii=False, indent=2) + "\n")

    # 双语站点：统计页同时写一份到 docs/zh/stats/，供中文镜像使用。
    # 中文侧边栏指向 /zh/stats/README.md，没有这份文件就是死链。
    zh_markdown_path = DOCS_DIR / "zh" / "stats" / "README.md"
    if (DOCS_DIR / "zh").is_dir():
        zh_markdown_path.parent.mkdir(parents=True, exist_ok=True)
        write_utf8(zh_markdown_path, markdown)

    if not args.quiet:
        print(f"已写入 {OUT_MARKDOWN.relative_to(REPO_ROOT).as_posix()}")
        print(f"已写入 {OUT_JSON.relative_to(REPO_ROOT).as_posix()}")
        if zh_markdown_path.is_file():
            print(f"已写入 {zh_markdown_path.relative_to(REPO_ROOT).as_posix()}")
        print(
            f"共 {payload['repo']['total_files']} 个文件、"
            f"{payload['markdown']['files']} 篇 Markdown、"
            f"{payload['markdown']['words']} 字、"
            f"仓库体积 {human_size(payload['repo']['total_bytes'])}"
        )
        print(f"历史快照 {len(payload['history'])} 条")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
