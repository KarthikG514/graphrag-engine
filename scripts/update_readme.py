#!/usr/bin/env python3
"""
Update README.md with actual deployment URLs and benchmark numbers.

Usage:
    python scripts/update_readme.py --github-username YOUR_USERNAME --vercel-url YOUR_URL
"""

import sys
import re
import argparse
from pathlib import Path

PROJECT_ROOT = Path(__file__).resolve().parent.parent
README_PATH = PROJECT_ROOT / "README.md"


def update_github_username(readme_content: str, username: str) -> str:
    """Replace placeholder GitHub username."""
    # Replace in badges
    readme_content = readme_content.replace(
        "yourusername/graphrag-engine",
        f"{username}/graphrag-engine"
    )
    # Replace in git clone command
    readme_content = re.sub(
        r'git clone https://github.com/yourusername/graphrag-engine',
        f'git clone https://github.com/{username}/graphrag-engine',
        readme_content
    )
    # Replace in CI badge (if exists)
    readme_content = re.sub(
        r'github\.com/yourusername/graphrag-engine',
        f'github.com/{username}/graphrag-engine',
        readme_content
    )
    return readme_content


def update_vercel_url(readme_content: str, url: str) -> str:
    """Replace placeholder Vercel URL."""
    readme_content = readme_content.replace(
        "https://your-vercel-url.vercel.app",
        url
    )
    return readme_content


def update_benchmark_numbers(
    readme_content: str,
    vector_p50: float,
    vector_p95: float,
    vector_acc: float,
    graphrag_p50: float,
    graphrag_p95: float,
    graphrag_acc: float,
) -> str:
    """Update benchmark table with actual numbers."""
    # Find and replace the benchmark table
    pattern = r'\| \*\*Vector RAG\*\* \| \d+ms \| \d+ms \| \d+% \|'
    replacement = f'| **Vector RAG** | {vector_p50:.0f}ms | {vector_p95:.0f}ms | {vector_acc:.0f}% |'
    readme_content = re.sub(pattern, replacement, readme_content)
    
    pattern = r'\| \*\*GraphRAG\*\* \| \d+ms \| \d+ms \| \*\*\d+%\*\* \|'
    replacement = f'| **GraphRAG** | {graphrag_p50:.0f}ms | {graphrag_p95:.0f}ms | **{graphrag_acc:.0f}%** |'
    readme_content = re.sub(pattern, replacement, readme_content)
    
    # Calculate improvement
    improvement = ((graphrag_acc - vector_acc) / vector_acc) * 100 if vector_acc > 0 else 0
    pattern = r'\| \*\*Improvement\*\* \| \+\d+% \| \+\d+% \| \+\d+% \|'
    replacement = f'| **Improvement** | +{((graphrag_p50 - vector_p50) / vector_p50 * 100):.0f}% | +{((graphrag_p95 - vector_p95) / vector_p95 * 100):.0f}% | **+{improvement:.0f}%** |'
    readme_content = re.sub(pattern, replacement, readme_content)
    
    return readme_content


def main():
    parser = argparse.ArgumentParser(description="Update README.md with deployment info")
    parser.add_argument("--github-username", help="Your GitHub username")
    parser.add_argument("--vercel-url", help="Your Vercel deployment URL")
    parser.add_argument("--vector-p50", type=float, help="Vector RAG p50 latency (ms)")
    parser.add_argument("--vector-p95", type=float, help="Vector RAG p95 latency (ms)")
    parser.add_argument("--vector-acc", type=float, help="Vector RAG accuracy (%)")
    parser.add_argument("--graphrag-p50", type=float, help="GraphRAG p50 latency (ms)")
    parser.add_argument("--graphrag-p95", type=float, help="GraphRAG p95 latency (ms)")
    parser.add_argument("--graphrag-acc", type=float, help="GraphRAG accuracy (%)")
    
    args = parser.parse_args()
    
    if not README_PATH.exists():
        print(f"❌ README.md not found at {README_PATH}")
        sys.exit(1)
    
    readme_content = README_PATH.read_text(encoding="utf-8")
    original_content = readme_content
    
    # Update GitHub username
    if args.github_username:
        readme_content = update_github_username(readme_content, args.github_username)
        print(f"✓ Updated GitHub username to: {args.github_username}")
    
    # Update Vercel URL
    if args.vercel_url:
        readme_content = update_vercel_url(readme_content, args.vercel_url)
        print(f"✓ Updated Vercel URL to: {args.vercel_url}")
    
    # Update benchmark numbers
    if all([
        args.vector_p50, args.vector_p95, args.vector_acc,
        args.graphrag_p50, args.graphrag_p95, args.graphrag_acc
    ]):
        readme_content = update_benchmark_numbers(
            readme_content,
            args.vector_p50, args.vector_p95, args.vector_acc,
            args.graphrag_p50, args.graphrag_p95, args.graphrag_acc
        )
        print("✓ Updated benchmark numbers")
    
    # Write back if changed
    if readme_content != original_content:
        README_PATH.write_text(readme_content, encoding="utf-8")
        print(f"\n✅ README.md updated successfully!")
    else:
        print("\n⚠️  No changes made. Provide arguments to update README.md")


if __name__ == "__main__":
    main()

