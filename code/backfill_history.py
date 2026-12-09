#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""从 git 历史回填 data/stats-history.json。

思路：对每个有提交的日期，取当天最后一次提交，
在临时 worktree 里把 docs/ 下的 Markdown 统计一遍，得到「那天」的真实规模。

用法::

    python code/backfill_history.py          # 回填（已存在的日期会覆盖）
    python code/backfill_history.py --dry    # 只打印，不写文件
"""

from __future__ import annotations

import argparse
import json
import re
import shutil
import subprocess
import sys
import tempfile
from pathlib import Path

REPO_ROOT = Path(__file__).resolve().parent.parent
HISTORY_JSON = REPO_ROOT / "data" / "stats-history.json"

MD_SUFFIXES = {".md", ".markdown"}
SKIP_DIRS = {".git", ".github/workflows", ".idea", ".vscode", ".venv", "venv",
             "node_modules", "__pycache__", ".tmp_tools", "logs"}

CJK_RE = re.compile(r"[\u4e00-\u9fff\u3400-\u4dbf]")
WORD_RE = re.compile(r"[A-Za-z0-9]+")


def git(*args: str) -> str:
    result = subprocess.run(
        ["git", *args],
        cwd=REPO_ROOT,
        capture_output=True,
        text=True,
        encoding="utf-8",
        errors="replace",
    )
    return result.stdout.strip()


def run_quiet(cmd: list[str]) -> None:
    """跑一条不需要输出的命令，避免 Windows 控制台用 GBK 解码 stderr 时报错。"""
    subprocess.run(cmd, cwd=REPO_ROOT, capture_output=True)


def count_words(text: str) -> int:
    """中文按字、英文按词。"""
    return len(CJK_RE.findall(text)) + len(WORD_RE.findall(text))


def commit_dates() -> list[str]:
    raw = git("log", "--date=short", "--format=%cs")
    return sorted({line for line in raw.splitlines() if line})


def last_commit_of(date: str) -> str:
    return git("log", "--until", f"{date} 23:59:59", "-1", "--format=%H")


def stats_at(commit: str) -> dict:
    """在临时 worktree 里统计指定提交的 docs/ Markdown 规模。"""
    tmp = Path(tempfile.mkdtemp(prefix="hist-"))
    try:
        run_quiet(["git", "worktree", "add", "--detach", "--force", str(tmp), commit])
        docs = tmp / "docs"
        words = lines = files = 0
        if docs.exists():
            for path in docs.rglob("*"):
                if not path.is_file() or path.suffix.lower() not in MD_SUFFIXES:
                    continue
                rel = path.relative_to(tmp).as_posix()
                if any(part in SKIP_DIRS for part in rel.split("/")):
                    continue
                try:
                    text = path.read_text(encoding="utf-8", errors="replace")
                except OSError:
                    continue
                files += 1
                words += count_words(text)
                lines += text.count("\n") + 1
        return {"md_files": files, "md_words": words, "md_lines": lines}
    finally:
        run_quiet(["git", "worktree", "remove", "--force", str(tmp)])
        shutil.rmtree(tmp, ignore_errors=True)


def main() -> int:
    parser = argparse.ArgumentParser(description="从 git 历史回填统计快照")
    parser.add_argument("--dry", action="store_true", help="只打印，不写文件")
    args = parser.parse_args()

    existing: dict[str, dict] = {}
    if HISTORY_JSON.exists():
        try:
            for item in json.loads(HISTORY_JSON.read_text(encoding="utf-8")):
                if isinstance(item, dict) and item.get("date"):
                    existing[item["date"]] = item
        except (json.JSONDecodeError, OSError):
            pass

    records: list[dict] = []
    for date in commit_dates():
        commit = last_commit_of(date)
        if not commit:
            continue
        stat = stats_at(commit)
        base = dict(existing.get(date) or {})
        base.update(stat)
        base["date"] = date
        base["generated_at"] = f"{date} 23:59:59"
        # 提交数按当天累计
        base["commits"] = int(git("rev-list", "--count", f"--until={date} 23:59:59", "HEAD") or 0)
        base.setdefault("code_lines", 0)
        base.setdefault("total_bytes", 0)
        base.setdefault("total_files", 0)
        base.setdefault("md_bytes", 0)
        records.append(base)
        print(f'{date}  {stat["md_files"]:>3} 篇  {stat["md_words"]:>6} 字  {base["commits"]:>3} 提交')

    records.sort(key=lambda r: r["date"])

    if args.dry:
        return 0

    HISTORY_JSON.parent.mkdir(parents=True, exist_ok=True)
    HISTORY_JSON.write_text(
        json.dumps(records, ensure_ascii=False, indent=2) + "\n",
        encoding="utf-8",
    )
    print(f"\n已写入 {HISTORY_JSON.relative_to(REPO_ROOT).as_posix()}：{len(records)} 条")
    return 0


if __name__ == "__main__":
    sys.exit(main())
