"""
Download technical Markdown docs from FastAPI repo
and copy them into data/raw/ as .md files for GraphRAG ingestion.

Usage (from project root):
    python scripts/download_markdown_corpus.py
"""

import os
import shutil
import subprocess
from pathlib import Path
from typing import List

# ---------------------------------------------------------------------
# CONFIG
# ---------------------------------------------------------------------

PROJECT_ROOT = Path(__file__).resolve().parent.parent
SOURCES_DIR = PROJECT_ROOT / "data" / "sources"
RAW_DIR = PROJECT_ROOT / "data" / "raw"

REPOS = [
    {
        "name": "fastapi",
        "git_url": "https://github.com/fastapi/fastapi.git",
        # docs folder has lots of .md files
        "doc_dirs": [Path("docs"), Path(".")],  # docs/ + root README.md etc.
    },
]

MAX_FILES_PER_REPO = 250   # safety cap to stay well under 2 GB overall


# ---------------------------------------------------------------------
# HELPERS
# ---------------------------------------------------------------------

def run(cmd: List[str], cwd: Path) -> None:
    """Run a shell command and print output."""
    print(f"\n>> Running: {' '.join(cmd)} (cwd={cwd})")
    result = subprocess.run(cmd, cwd=str(cwd), capture_output=True, text=True)
    if result.stdout:
        print(result.stdout)
    if result.stderr:
        print(result.stderr)
    if result.returncode != 0:
        raise RuntimeError(f"Command failed: {' '.join(cmd)}")


def clone_or_update_repo(name: str, git_url: str) -> Path:
    """
    Clone the repo into data/sources/<name> if not present,
    otherwise run `git pull`.
    """
    repo_path = SOURCES_DIR / name
    SOURCES_DIR.mkdir(parents=True, exist_ok=True)

    if not repo_path.exists():
        print(f"\n=== Cloning {name} ===")
        run(["git", "clone", git_url, str(repo_path)], cwd=SOURCES_DIR)
    else:
        print(f"\n=== Updating {name} (git pull) ===")
        run(["git", "pull"], cwd=repo_path)

    return repo_path


def copy_markdown_files(repo_path: Path, doc_dirs: List[Path]) -> int:
    """
    Copy .md files from the given repo and doc dirs into data/raw.
    Renames files to avoid collisions: <repo>__<relative_path>.md
    """
    copied = 0
    for rel_dir in doc_dirs:
        src_dir = repo_path / rel_dir
        if not src_dir.exists():
            print(f"  [WARN] docs folder not found: {src_dir}")
            continue

        for md_path in src_dir.rglob("*.md"):
            if copied >= MAX_FILES_PER_REPO:
                print(f"  [INFO] Reached MAX_FILES_PER_REPO={MAX_FILES_PER_REPO} for {repo_path.name}")
                return copied

            relative = md_path.relative_to(repo_path)
            # Build a safe filename: fastapi__docs__index.md etc.
            safe_name = f"{repo_path.name}__{str(relative).replace(os.sep, '__')}"
            dst_path = RAW_DIR / safe_name

            dst_path.parent.mkdir(parents=True, exist_ok=True)
            shutil.copy2(md_path, dst_path)
            copied += 1

            if copied % 25 == 0:
                print(f"  Copied {copied} .md files from {repo_path.name}...")

    return copied


# ---------------------------------------------------------------------
# MAIN
# ---------------------------------------------------------------------

def main():
    print("=== GraphRAG Markdown Corpus Downloader (FastAPI docs) ===")

    SOURCES_DIR.mkdir(parents=True, exist_ok=True)
    RAW_DIR.mkdir(parents=True, exist_ok=True)

    total_copied = 0

    for repo_cfg in REPOS:
        name = repo_cfg["name"]
        git_url = repo_cfg["git_url"]
        doc_dirs = repo_cfg["doc_dirs"]

        print(f"\n>>> Processing repo: {name}")
        repo_path = clone_or_update_repo(name, git_url)
        copied = copy_markdown_files(repo_path, doc_dirs)
        total_copied += copied
        print(f"=== {name}: copied {copied} Markdown files ===")

    print(f"\n=== DONE ===")
    print(f"Total Markdown files copied into {RAW_DIR}: {total_copied}")
    if total_copied >= 50:
        print("You now have plenty of .md files ready for GraphRAG ingestion ✅")
    else:
        print("Fewer files copied – still okay for MVP. You can add more repos later.")


if __name__ == "__main__":
    main()
