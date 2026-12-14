#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""统计本仓库的文档与代码规模，生成统计页与统计数据。

用法::

    python code/analyze_docs.py            # 生成中英两份统计页与 data/stats.json
    python code/analyze_docs.py --check    # CI 校验模式：只检查能否正常统计
    python code/analyze_docs.py --stdout   # 只把 Markdown 打印到标准输出（默认英文）
    python code/analyze_docs.py --stdout --locale zh   # 打印中文版

英文站点写 docs/stats/README.md（locale='en'），中文镜像写
docs/zh/stats/README.md（locale='zh'），两份表格结构一致、只有文案不同。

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
OUT_MARKDOWN_ZH = DOCS_DIR / "zh" / "stats" / "README.md"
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
# 界面文案：中英文各一套，避免英文站点出现中文标题。
# 占位符统一走 str.format 的命名参数；两种语言下取到的数字与统计口径完全一致。
STRINGS = {
    "en": {
        "title": "# Statistics",
        "note": (
            "> Generated by `code/analyze_docs.py` at **{generated_at}** (UTC+8). "
            "Run `stats.bat` locally, or let GitHub Actions refresh it after each push."
        ),
        # 指标卡片
        "card_md": "Markdown files",
        "card_md_hint": "{words} words",
        "card_site": "Site content",
        "card_site_hint": "{pages} pages",
        "card_code": "Lines of code",
        "card_code_hint": "code / scripts / workflows",
        "card_image": "Images",
        "card_repo": "Repository size",
        "card_repo_hint": "{files} files",
        "card_commits": "Commits",
        "card_commits_hint": "latest {date}",
        # 文档规模
        "h_docs": "## Document size",
        "col_metric": "Metric",
        "col_value": "Value",
        "row_md_files": "Markdown files",
        "row_words": "Total words (CJK + Latin)",
        "row_lines": "Total lines",
        "row_headings": "Headings",
        "row_code_blocks": "Code blocks",
        "row_images": "Image references",
        "row_links": "Links",
        "row_bytes": "Document size",
        # 分区占比
        "h_sections": "## Section share",
        "col_section": "Section",
        "col_docs": "Documents",
        "col_words": "Words",
        "col_share": "Share",
        # 文件类型分布
        "h_suffixes": "## File type breakdown",
        "col_type": "Type",
        "col_files": "Files",
        "col_size": "Size",
        "no_extension": "no extension",
        # 篇幅最长的文档
        "h_top": "## Longest documents",
        "col_rank": "#",
        "col_doc": "Document",
        "col_lines": "Lines",
        "col_updated": "Updated",
        # 提交活跃度
        "h_activity": "## Commit activity",
        "col_month": "Month",
        "col_commits": "Commits",
        "h_contributors": "## Contributors",
        "col_contributor": "Contributor",
        "no_commits": "No commits recorded yet.",
        "h_recent": "## Recent commits",
        "col_commit": "Commit",
        "col_date": "Date",
        "col_subject": "Description",
        # 仓库状态
        "h_status": "## Repository status",
        "col_item": "Item",
        "row_branch": "Current branch",
        "row_head": "Latest commit",
        "row_first": "First commit",
        "row_branches": "Remote branches",
        "row_tags": "Tags",
        # 历史趋势
        "h_history": "## History",
        "history_single": (
            "> Only one snapshot so far. Every run of the stats script stores a "
            "snapshot; once two days or more are collected, the trend charts appear here."
        ),
        "history_summary": (
            "> {count} snapshots, from **{first}** to **{last}**. "
            "Words {sign}{word_delta}, documents {file_delta:+d}."
        ),
        "h_word_trend": "### Word count over time",
        "h_file_trend": "### Document count over time",
        "h_commit_trend": "### Commit count over time",
        "h_snapshots": "### Snapshot details",
        "col_snapshot_date": "Date",
        "col_snapshot_docs": "Docs",
        "col_snapshot_words": "Words",
        "col_snapshot_lines": "Lines",
        "col_snapshot_code": "Code lines",
        "col_snapshot_commits": "Commits",
        "unit_words": " words",
        "unit_docs": " docs",
        "unit_commits": " commits",
        "meta_words": "{date} · {value} words",
        "meta_docs": "{date} · {value} docs",
        "meta_commits": "{date} · {value} commits",
        "chart_aria": "Historical trend line chart",
        # 页脚说明
        "footer": (
            "> These numbers are computed by a script that skips `.git`, `.idea`, "
            "`node_modules`, `venv` and similar directories. Words are counted per CJK "
            "character and per Latin word, and code blocks are included."
        ),
        # 分区名只在渲染时翻译：payload 里始终存中文键，data/stats.json 不变。
        "sections": {
            "博客": "Blog",
            "作品集": "Showcase",
            "使用指南": "Guide",
            "统计面板": "Stats",
            "中文镜像": "Chinese mirror",
            "静态资源": "Assets",
            "站点首页": "Site home",
            "英文文档": "English docs",
            "自动化脚本": "Automation scripts",
            "数据与模型": "Data & models",
            "工作流配置": "Workflow config",
            "仓库根目录": "Repository root",
        },
    },
    "zh": {
        "title": "# 项目统计",
        "note": (
            "> 数据由 `code/analyze_docs.py` 自动生成于 **{generated_at}**（UTC+8）。"
            " 本地运行 `stats.bat` 或推送后由 GitHub Actions 自动刷新。"
        ),
        # 指标卡片
        "card_md": "Markdown 文档",
        "card_md_hint": "{words} 字",
        "card_site": "站点正文",
        "card_site_hint": "{pages} 篇页面",
        "card_code": "代码行数",
        "card_code_hint": "code / scripts / 工作流",
        "card_image": "图片资源",
        "card_repo": "仓库体积",
        "card_repo_hint": "{files} 个文件",
        "card_commits": "提交次数",
        "card_commits_hint": "最近 {date}",
        # 文档规模
        "h_docs": "## 文档规模",
        "col_metric": "指标",
        "col_value": "数值",
        "row_md_files": "Markdown 文件",
        "row_words": "总字数（中英文混合）",
        "row_lines": "总行数",
        "row_headings": "标题数量",
        "row_code_blocks": "代码块",
        "row_images": "图片引用",
        "row_links": "链接数量",
        "row_bytes": "文档体积",
        # 分区占比
        "h_sections": "## 分区占比",
        "col_section": "分区",
        "col_docs": "文档数",
        "col_words": "字数",
        "col_share": "占比",
        # 文件类型分布
        "h_suffixes": "## 文件类型分布",
        "col_type": "类型",
        "col_files": "文件数",
        "col_size": "体积",
        "no_extension": "无扩展名",
        # 篇幅最长的文档
        "h_top": "## 篇幅最长的文档",
        "col_rank": "#",
        "col_doc": "文档",
        "col_lines": "行数",
        "col_updated": "最近更新",
        # 提交活跃度
        "h_activity": "## 提交活跃度",
        "col_month": "月份",
        "col_commits": "提交数",
        "h_contributors": "## 贡献者",
        "col_contributor": "贡献者",
        "no_commits": "暂无提交记录。",
        "h_recent": "## 最近提交",
        "col_commit": "提交",
        "col_date": "日期",
        "col_subject": "说明",
        # 仓库状态
        "h_status": "## 仓库状态",
        "col_item": "项目",
        "row_branch": "当前分支",
        "row_head": "最新提交",
        "row_first": "首次提交",
        "row_branches": "远程分支",
        "row_tags": "标签",
        # 历史趋势
        "h_history": "## 历史趋势",
        "history_single": (
            "> 目前只有一次记录。每运行一次统计脚本就会存一条快照，"
            "积累两天以上这里就会出现趋势图。"
        ),
        "history_summary": (
            "> 共 {count} 条快照，从 **{first}** 到 **{last}**。"
            " 字数 {sign}{word_delta}，文档 {file_delta:+d} 篇。"
        ),
        "h_word_trend": "### 字数变化",
        "h_file_trend": "### 文档数量变化",
        "h_commit_trend": "### 提交次数变化",
        "h_snapshots": "### 快照明细",
        "col_snapshot_date": "日期",
        "col_snapshot_docs": "文档",
        "col_snapshot_words": "字数",
        "col_snapshot_lines": "行数",
        "col_snapshot_code": "代码行",
        "col_snapshot_commits": "提交",
        "unit_words": " 字",
        "unit_docs": " 篇",
        "unit_commits": " 次",
        "meta_words": "{date} · {value} 字",
        "meta_docs": "{date} · {value} 篇",
        "meta_commits": "{date} · {value} 次",
        "chart_aria": "历史趋势折线图",
        # 页脚说明
        "footer": (
            "> 这些数字由脚本自动算出，跳过 `.git`、`.idea`、`node_modules`、`venv` 等目录。"
            "字数的算法是中文按字、英文按词，代码块里的内容也算在内。"
        ),
        # 中文页无需翻译分区名，直接使用 payload 里的键
        "sections": {},
    },
}


def get_strings(locale: str = "zh") -> dict:
    """取指定语言的文案表，未知 locale 回落到中文。"""
    return STRINGS.get(locale, STRINGS["zh"])


def section_label(name: str, strings: dict) -> str:
    """渲染分区名：payload 里始终是中文键，英文页在渲染时查表翻译。"""
    return strings["sections"].get(name, name)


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


def fmt_tick(value: float, locale: str = "zh") -> str:
    """刻度标签：大数字用「1.2k / 3.4万」这种短写法，英文页用 34k 而不是「万」。"""
    if value >= 10000:
        if locale == "en":
            return f"{value / 1000:.0f}k"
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
    locale: str = "zh",
) -> str:
    """画一张带坐标轴、网格线、刻度标签的折线图（纯内联 SVG，零依赖）。

    points: [(日期标签, 数值), ...]
    """
    if len(points) < 2:
        return ""

    strings = get_strings(locale)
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
        f'role="img" aria-label="{strings["chart_aria"]}">'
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
            f'text-anchor="end">{fmt_tick(tick, locale)}</text>'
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
        f'text-anchor="end">{fmt_tick(values[-1], locale)}{unit}</text>'
    )

    parts.append("</svg>")
    return "".join(parts)


def render_history(history: list[dict], locale: str = "zh") -> list[str]:
    """渲染「历史趋势」小节。"""
    t = get_strings(locale)
    lines: list[str] = []
    add = lines.append

    add(t["h_history"])
    add("")

    if len(history) < 2:
        add(t["history_single"])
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
        t["history_summary"].format(
            count=len(history),
            first=first["date"],
            last=last["date"],
            sign=sign,
            word_delta=human_number(word_delta),
            file_delta=file_delta,
        )
    )
    add("")

    add(t["h_word_trend"])
    add("")
    add(
        chart_svg(
            list(zip(dates, words)),
            color="#42b883",
            unit=t["unit_words"],
            locale=locale,
        )
    )
    add("")
    add(
        '<p class="chart-meta">'
        + t["meta_words"].format(date=dates[0], value=human_number(int(words[0])))
        + " → "
        + t["meta_words"].format(date=dates[-1], value=human_number(int(words[-1])))
        + "</p>"
    )
    add("")

    add(t["h_file_trend"])
    add("")
    add(
        chart_svg(
            list(zip(dates, files)),
            color="#6c8ebf",
            unit=t["unit_docs"],
            locale=locale,
        )
    )
    add("")
    add(
        '<p class="chart-meta">'
        + t["meta_docs"].format(date=dates[0], value=int(files[0]))
        + " → "
        + t["meta_docs"].format(date=dates[-1], value=int(files[-1]))
        + "</p>"
    )
    add("")

    if any(commits):
        add(t["h_commit_trend"])
        add("")
        add(
            chart_svg(
                list(zip(dates, commits)),
                color="#e6a23c",
                unit=t["unit_commits"],
                locale=locale,
            )
        )
        add("")
        add(
            '<p class="chart-meta">'
            + t["meta_commits"].format(date=dates[0], value=int(commits[0]))
            + " → "
            + t["meta_commits"].format(date=dates[-1], value=int(commits[-1]))
            + "</p>"
        )
        add("")

    add(t["h_snapshots"])
    add("")
    add('<div class="center-table">')
    add("")
    add(
        f'| {t["col_snapshot_date"]} | {t["col_snapshot_docs"]} | '
        f'{t["col_snapshot_words"]} | {t["col_snapshot_lines"]} | '
        f'{t["col_snapshot_code"]} | {t["col_snapshot_commits"]} |'
    )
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


def render_markdown(payload: dict, locale: str = "zh") -> str:
    """把统计数据渲染成 docsify 页面。

    locale 决定文案语言（"zh" 中文 / "en" 英文），默认中文保持向后兼容。
    只影响文案，不影响任何数字与统计口径；payload 结构也不会被改动。
    """
    t = get_strings(locale)
    repo = payload["repo"]
    md = payload["markdown"]
    git = payload["git"]

    lines: list[str] = []
    add = lines.append

    add(t["title"])
    add("")
    add(t["note"].format(generated_at=payload["generated_at"]))
    add("")

    add('<div style="display:flex;flex-wrap:wrap;gap:12px;margin:18px 0;">')
    add(
        card(
            t["card_md"],
            human_number(md["files"]),
            t["card_md_hint"].format(words=human_number(md["words"])),
        )
    )
    add(
        card(
            t["card_site"],
            human_number(sum(i["words"] for i in payload["top_documents"])),
            t["card_site_hint"].format(pages=len(payload["top_documents"])),
        )
    )
    add(card(t["card_code"], human_number(repo["code_lines"]), t["card_code_hint"]))
    add(card(t["card_image"], human_number(repo["image_count"]), human_size(repo["image_bytes"]), "#e6a23c"))
    add(
        card(
            t["card_repo"],
            human_size(repo["total_bytes"]),
            t["card_repo_hint"].format(files=human_number(repo["total_files"])),
            "#6c8ebf",
        )
    )
    if git.get("available"):
        add(
            card(
                t["card_commits"],
                human_number(git["total_commits"]),
                t["card_commits_hint"].format(date=git["last_commit_date"]),
                "#b06cbf",
            )
        )
    add("</div>")
    add("")

    add(t["h_docs"])
    add("")
    add('<div class="center-table">')
    add("")
    add(f'| {t["col_metric"]} | {t["col_value"]} |')
    add("| :--- | ---: |")
    add(f'| {t["row_md_files"]} | {human_number(md["files"])} |')
    add(f'| {t["row_words"]} | {human_number(md["words"])} |')
    add(f'| {t["row_lines"]} | {human_number(md["lines"])} |')
    add(f'| {t["row_headings"]} | {human_number(md["headings"])} |')
    add(f'| {t["row_code_blocks"]} | {human_number(md["code_blocks"])} |')
    add(f'| {t["row_images"]} | {human_number(md["images"])} |')
    add(f'| {t["row_links"]} | {human_number(md["links"])} |')
    add(f'| {t["row_bytes"]} | {human_size(md["bytes"])} |')
    add("")
    add("</div>")
    add("")

    add(t["h_sections"])
    add("")
    sections = payload["markdown_by_section"]
    max_words = max((item["words"] for item in sections.values()), default=1)
    add('<div class="center-table">')
    add("")
    add(f'| {t["col_section"]} | {t["col_docs"]} | {t["col_words"]} | {t["col_share"]} |')
    add("| :--- | ---: | ---: | :--- |")
    for name, item in sections.items():
        add(
            f'| {section_label(name, t)} | {item["files"]} | '
            f'{human_number(item["words"])} | {bar(item["words"], max_words)} |'
        )
    add("")
    add("</div>")
    add("")

    add(t["h_suffixes"])
    add("")
    suffix_counts = repo["suffix_counts"]
    max_count = max(suffix_counts.values(), default=1)
    add('<div class="center-table">')
    add("")
    add(f'| {t["col_type"]} | {t["col_files"]} | {t["col_size"]} | {t["col_share"]} |')
    add("| :--- | ---: | ---: | :--- |")
    for suffix, count in list(suffix_counts.items())[:12]:
        size = repo["suffix_bytes"].get(suffix, 0)
        label = t["no_extension"] if suffix == "(无扩展名)" else f"`{suffix}`"
        add(f'| {label} | {count} | {human_size(size)} | {bar(count, max_count, "#6c8ebf")} |')
    add("")
    add("</div>")
    add("")

    add(t["h_top"])
    add("")
    add('<div class="center-table">')
    add("")
    add(
        f'| {t["col_rank"]} | {t["col_doc"]} | {t["col_words"]} | '
        f'{t["col_lines"]} | {t["col_updated"]} |'
    )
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
        add(t["h_activity"])
        add("")
        months = git["monthly_commits"]
        max_month = max(months.values(), default=1)
        add('<div class="center-table">')
        add("")
        add(f'| {t["col_month"]} | {t["col_commits"]} | {t["col_share"]} |')
        add("| :--- | ---: | :--- |")
        for month, count in months.items():
            add(f"| {month} | {count} | {bar(count, max_month, '#e6a23c')} |")
        add("")
        add("</div>")
        add("")

        add(t["h_contributors"])
        add("")
        if git["contributors"]:
            add('<div class="center-table">')
            add("")
            add(f'| {t["col_contributor"]} | {t["col_commits"]} |')
            add("| :--- | ---: |")
            for person in git["contributors"]:
                add(f'| {person["name"]} | {person["commits"]} |')
            add("")
            add("</div>")
        else:
            add(t["no_commits"])
        add("")

        add(t["h_recent"])
        add("")
        add(f'| {t["col_commit"]} | {t["col_date"]} | {t["col_subject"]} |')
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

        add(t["h_status"])
        add("")
        add('<div class="center-table">')
        add("")
        add(f'| {t["col_item"]} | {t["col_value"]} |')
        add("| :---: | :---: |")
        add(f'| {t["row_branch"]} | `{git["branch"]}` |')
        add(f'| {t["row_head"]} | `{git["head"]}` |')
        add(f'| {t["row_first"]} | {git["first_commit_date"] or "—"} |')
        add(f'| {t["row_branches"]} | {", ".join(f"`{b}`" for b in git["remote_branches"]) or "—"} |')
        add(f'| {t["row_tags"]} | {", ".join(f"`{tag}`" for tag in git["tags"]) or "—"} |')
        add("")
        add("</div>")
        add("")

    # 历史趋势（放在 git 区块之后、结尾说明之前）
    lines.extend(render_history(payload.get("history") or [], locale))

    add("---")
    add("")
    add(t["footer"])
    add("")

    return "\n".join(lines)


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(description="统计仓库文档规模并生成统计页")
    parser.add_argument("--check", action="store_true", help="CI 校验模式：只验证脚本可运行")
    parser.add_argument("--stdout", action="store_true", help="把 Markdown 输出到标准输出")
    parser.add_argument("--quiet", action="store_true", help="不打印摘要")
    parser.add_argument(
        "--locale",
        choices=sorted(STRINGS),
        default=None,
        help="只影响 --stdout 的输出语言，默认英文；写文件模式固定双语各写一份",
    )
    args = parser.parse_args(argv)

    payload = build_payload()
    # 历史趋势要参与渲染，所以先读出已有快照；
    # 只有真正写文件的模式才会追加今天这一条，--check / --stdout 不污染历史。
    payload["history"] = load_history()

    # --stdout 默认英文（英文站点是主站），可用 --locale zh 切换。
    stdout_locale = args.locale or "en"

    if args.stdout:
        sys.stdout.write(render_markdown(payload, stdout_locale))
        return 0

    if args.check:
        # 两种语言都要能正常渲染：英文页以 "# " 开头，中文页同样。
        for locale in ("en", "zh"):
            rendered = render_markdown(payload, locale)
            if not rendered.strip().startswith("# "):
                print(f"统计页渲染异常（{locale}）：未生成标题", file=sys.stderr)
                return 1
            if STRINGS[locale]["title"] not in rendered.splitlines()[0]:
                print(f"统计页渲染异常（{locale}）：首行标题不符", file=sys.stderr)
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

    OUT_MARKDOWN.parent.mkdir(parents=True, exist_ok=True)
    OUT_JSON.parent.mkdir(parents=True, exist_ok=True)

    # 双语站点：英文站点写 docs/stats/，中文镜像写 docs/zh/stats/。
    # 两份表格结构一致，只有文案不同；数字来自同一份 payload。
    write_utf8(OUT_MARKDOWN, render_markdown(payload, "en"))
    write_utf8(OUT_JSON, json.dumps(payload, ensure_ascii=False, indent=2) + "\n")

    # 中文侧边栏指向 /zh/stats/README.md，没有这份文件就是死链。
    zh_written = False
    if (DOCS_DIR / "zh").is_dir():
        OUT_MARKDOWN_ZH.parent.mkdir(parents=True, exist_ok=True)
        write_utf8(OUT_MARKDOWN_ZH, render_markdown(payload, "zh"))
        zh_written = True

    if not args.quiet:
        print(f"已写入 {OUT_MARKDOWN.relative_to(REPO_ROOT).as_posix()}（en）")
        print(f"已写入 {OUT_JSON.relative_to(REPO_ROOT).as_posix()}")
        if zh_written:
            print(f"已写入 {OUT_MARKDOWN_ZH.relative_to(REPO_ROOT).as_posix()}（zh）")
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
