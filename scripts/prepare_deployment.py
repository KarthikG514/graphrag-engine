#!/usr/bin/env python3
"""
Prepare deployment: Check all files, validate configuration, create checklist.

Usage:
    python scripts/prepare_deployment.py
"""

import sys
import os
from pathlib import Path

PROJECT_ROOT = Path(__file__).resolve().parent.parent

def check_file_exists(path: Path, name: str) -> tuple[bool, str]:
    """Check if file exists."""
    if path.exists():
        return True, f"✓ {name}"
    return False, f"❌ {name} missing"

def check_git_setup() -> list[str]:
    """Check Git setup."""
    issues = []
    
    if not (PROJECT_ROOT / ".git").exists():
        issues.append("❌ Git not initialized. Run: git init")
        return issues
    
    # Check for .gitignore
    if not (PROJECT_ROOT / ".gitignore").exists():
        issues.append("⚠️  .gitignore missing (recommended)")
    
    # Check for uncommitted changes
    import subprocess
    try:
        result = subprocess.run(
            ["git", "status", "--porcelain"],
            cwd=PROJECT_ROOT,
            capture_output=True,
            text=True
        )
        if result.stdout.strip():
            issues.append("⚠️  You have uncommitted changes")
    except:
        pass
    
    return issues

def check_env_file() -> list[str]:
    """Check environment configuration."""
    issues = []
    
    if not (PROJECT_ROOT / ".env.example").exists():
        issues.append("⚠️  .env.example missing (create from template)")
    
    if (PROJECT_ROOT / ".env").exists():
        issues.append("⚠️  .env file exists (make sure it's in .gitignore!)")
    
    return issues

def main():
    print("🔍 GraphRAG Engine Deployment Checklist")
    print("=" * 50)
    
    # Check critical files
    print("\n📁 Critical Files:")
    critical_files = [
        (PROJECT_ROOT / "README.md", "README.md"),
        (PROJECT_ROOT / "docker-compose.yml", "docker-compose.yml"),
        (PROJECT_ROOT / "Dockerfile", "Dockerfile"),
        (PROJECT_ROOT / "requirements.txt", "requirements.txt"),
        (PROJECT_ROOT / ".github" / "workflows" / "ci.yml", "CI workflow"),
        (PROJECT_ROOT / "frontend" / "index.html", "Frontend demo"),
        (PROJECT_ROOT / "docs" / "architecture.md", "Architecture docs"),
    ]
    
    all_good = True
    for path, name in critical_files:
        exists, msg = check_file_exists(path, name)
        print(f"  {msg}")
        if not exists:
            all_good = False
    
    # Check Git setup
    print("\n🔧 Git Setup:")
    git_issues = check_git_setup()
    if git_issues:
        for issue in git_issues:
            print(f"  {issue}")
            all_good = False
    else:
        print("  ✓ Git initialized")
    
    # Check environment
    print("\n⚙️  Configuration:")
    env_issues = check_env_file()
    if env_issues:
        for issue in env_issues:
            print(f"  {issue}")
    else:
        print("  ✓ Environment files OK")
    
    # Check placeholder values in README
    print("\n📝 README Placeholders:")
    try:
        readme = (PROJECT_ROOT / "README.md").read_text(encoding="utf-8")
    except Exception as e:
        print(f"  ⚠️  Could not read README.md: {e}")
        readme = ""
    placeholders = {
        "yourusername": "GitHub username",
        "your-vercel-url.vercel.app": "Vercel deployment URL",
    }
    
    for placeholder, description in placeholders.items():
        if placeholder in readme:
            print(f"  ⚠️  {description} needs to be updated")
            all_good = False
        else:
            print(f"  ✓ {description} updated")
    
    # Summary
    print("\n" + "=" * 50)
    if all_good:
        print("✅ All checks passed! Ready for deployment.")
        print("\nNext steps:")
        print("1. Update README.md with your GitHub username and Vercel URL")
        print("2. Run: python scripts/deploy.sh (or git push manually)")
        print("3. Deploy frontend: cd frontend && vercel")
        print("4. Run benchmark and update numbers")
    else:
        print("⚠️  Some issues found. Please fix them before deploying.")
    
    print("\n📚 See docs/DEPLOYMENT.md for detailed deployment guide")

if __name__ == "__main__":
    main()

