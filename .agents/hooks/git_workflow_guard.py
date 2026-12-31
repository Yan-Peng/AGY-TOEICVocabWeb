#!/usr/bin/env python3
"""PreToolUse hook enforcing deterministic rules from git_workflow_guide.

Enforced checks:
1. Block direct file edits (write_to_file / replace_file_content) on `main`.
2. Block `git commit` on `main`.
3. Block `git push` targeting `main` (explicit or implicit while on `main`).
4. Enforce base branch when creating `feature/*`, `fix/*` (from `develop`) or
   `hotfix/*` (from `main`).
5. Validate `git commit -m "..."` against Conventional Commits (allowing `Revert`).
6. Validate `gh pr create` base/head branch rules (`feature/*`/`fix/*` -> `develop`;
   `main` only accepts `develop` or `hotfix/*`).
"""

from __future__ import annotations

import json
import os
import re
import shlex
import subprocess
import sys

CONVENTIONAL_COMMIT_RE = re.compile(
    r"^(?:(?:feat|fix|refactor|docs|chore|test)(?:\([^)]+\))?!?: .+|Revert .+)"
)


def allow() -> None:
    print(json.dumps({"decision": "allow"}))
    sys.exit(0)


def deny(reason: str) -> None:
    print(json.dumps({"decision": "deny", "reason": reason}, ensure_ascii=False))
    sys.exit(0)


def get_git_branch(directory: str | None) -> str | None:
    if not directory:
        return None
    check_dir = directory
    while not os.path.isdir(check_dir):
        parent = os.path.dirname(check_dir)
        if parent == check_dir:
            return None
        check_dir = parent
    try:
        res = subprocess.run(
            ["git", "rev-parse", "--abbrev-ref", "HEAD"],
            cwd=check_dir,
            capture_output=True,
            text=True,
            timeout=5,
        )
        if res.returncode == 0:
            return res.stdout.strip()
    except Exception:
        return None
    return None


def split_shell_commands(cmdline: str) -> list[str]:
    """Split a shell command line on &&, ||, ;, and newlines outside quotes."""
    parts: list[str] = []
    buf: list[str] = []
    quote: str | None = None
    i = 0
    n = len(cmdline)
    while i < n:
        ch = cmdline[i]
        if quote:
            buf.append(ch)
            if ch == "\\" and quote == '"' and i + 1 < n:
                buf.append(cmdline[i + 1])
                i += 2
                continue
            if ch == quote:
                quote = None
            i += 1
            continue
        if ch in ("'", '"'):
            quote = ch
            buf.append(ch)
            i += 1
            continue
        if ch in (";", "\n"):
            seg = "".join(buf).strip()
            if seg:
                parts.append(seg)
            buf = []
            i += 1
            continue
        if ch in ("&", "|") and i + 1 < n and cmdline[i + 1] == ch:
            seg = "".join(buf).strip()
            if seg:
                parts.append(seg)
            buf = []
            i += 2
            continue
        buf.append(ch)
        i += 1
    seg = "".join(buf).strip()
    if seg:
        parts.append(seg)
    return parts


def safe_split(segment: str) -> list[str]:
    try:
        return shlex.split(segment)
    except ValueError:
        return segment.split()


def normalize_branch(ref: str) -> str:
    ref = ref.strip()
    for prefix in ("refs/heads/", "origin/"):
        if ref.startswith(prefix):
            return ref[len(prefix) :]
    return ref


def check_file_edit(args: dict) -> None:
    target = args.get("TargetFile") or ""
    if not target:
        return
    branch = get_git_branch(os.path.dirname(target))
    if branch == "main":
        deny(
            "違反 git_workflow_guide：禁止直接在 `main` 分支上修改檔案。"
            "請先切換至 `develop` 並開立 `feature/*`、`fix/*`（或緊急修復時從 `main` 開立 `hotfix/*`）。"
        )


def check_git_commit(tokens: list[str], current_branch: str | None) -> None:
    if current_branch == "main":
        deny(
            "違反 git_workflow_guide：禁止直接在 `main` 分支上 commit。"
            "請先切換至 `develop` 並開立 `feature/*`、`fix/*`（或緊急修復時從 `main` 開立 `hotfix/*`）。"
        )

    # Extract -m / --message value(s)
    messages: list[str] = []
    i = 0
    while i < len(tokens):
        tok = tokens[i]
        if tok in ("-m", "--message") and i + 1 < len(tokens):
            messages.append(tokens[i + 1])
            i += 2
            continue
        if tok.startswith("--message="):
            messages.append(tok.split("=", 1)[1])
        elif tok.startswith("-m") and len(tok) > 2 and not tok.startswith("--"):
            messages.append(tok[2:])
        i += 1

    if messages:
        subject = messages[0].strip().splitlines()[0].strip()
        if subject and not CONVENTIONAL_COMMIT_RE.match(subject):
            deny(
                f"違反 git_workflow_guide：Commit 訊息 `{subject}` 不符合 Conventional Commits 格式。"
                "請使用 `<type>: <簡短描述>`（可用類型：feat, fix, refactor, docs, chore, test；可選 scope 如 `feat(api): ...`）。"
            )


def check_git_push(tokens: list[str], current_branch: str | None) -> None:
    # Remove flags to find positional args: [remote, refspec...]
    positional: list[str] = []
    skip_next = False
    for tok in tokens:
        if skip_next:
            skip_next = False
            continue
        if tok in ("-o", "--push-option", "--repo", "--receive-pack", "--exec"):
            skip_next = True
            continue
        if tok.startswith("-"):
            continue
        positional.append(tok)

    refspecs = positional[1:] if len(positional) >= 2 else []
    if not refspecs:
        if current_branch == "main":
            deny(
                "違反 git_workflow_guide：嚴禁直接 push 至 `main` 分支。"
                "僅接收來自 `develop` 或 `hotfix/*` 的 Pull Request。"
            )
        return

    for spec in refspecs:
        if ":" in spec:
            src, dst = spec.split(":", 1)
            target = normalize_branch(dst)
        else:
            target = normalize_branch(spec)
            if target == "HEAD" and current_branch:
                target = current_branch
        if target == "main":
            deny(
                "違反 git_workflow_guide：嚴禁直接 push 至 `main` 分支。"
                "僅接收來自 `develop` 或 `hotfix/*` 的 Pull Request。"
            )


def check_branch_create(
    subcmd: str, tokens: list[str], current_branch: str | None
) -> str | None:
    """Validate `git checkout -b/-B` or `git switch -c/-C`. Returns new branch name."""
    flag_set = ("-b", "-B") if subcmd == "checkout" else ("-c", "-C")
    new_branch: str | None = None
    start_point: str | None = None

    i = 0
    while i < len(tokens):
        tok = tokens[i]
        if tok in flag_set and i + 1 < len(tokens):
            new_branch = tokens[i + 1]
            # Next non-flag token (if any) is the start-point
            for j in range(i + 2, len(tokens)):
                if not tokens[j].startswith("-"):
                    start_point = tokens[j]
                    break
            break
        i += 1

    if not new_branch:
        # Plain checkout/switch to an existing branch — update tracked branch
        positional = [t for t in tokens if not t.startswith("-")]
        if positional:
            return normalize_branch(positional[0])
        return current_branch

    base = normalize_branch(start_point) if start_point else current_branch

    if new_branch.startswith(("feature/", "fix/")):
        if base and base != "develop":
            deny(
                f"違反 git_workflow_guide：開立 `{new_branch}` 必須從最新的 `develop` 分支切出"
                f"（目前 base 為 `{base}`）。請先執行 `git checkout develop && git pull origin develop`。"
            )
    elif new_branch.startswith("hotfix/"):
        if base and base != "main":
            deny(
                f"違反 git_workflow_guide：緊急修復 `{new_branch}` 必須從 `main` 分支切出"
                f"（目前 base 為 `{base}`）。請先執行 `git checkout main && git pull origin main`。"
            )

    return new_branch


def check_gh_pr_create(tokens: list[str], current_branch: str | None) -> None:
    base: str | None = None
    head: str | None = None

    i = 0
    while i < len(tokens):
        tok = tokens[i]
        if tok in ("--base", "-B") and i + 1 < len(tokens):
            base = normalize_branch(tokens[i + 1])
            i += 2
            continue
        if tok.startswith("--base="):
            base = normalize_branch(tok.split("=", 1)[1])
        elif tok in ("--head", "-H") and i + 1 < len(tokens):
            head = normalize_branch(tokens[i + 1])
            i += 2
            continue
        elif tok.startswith("--head="):
            head = normalize_branch(tok.split("=", 1)[1])
        i += 1

    effective_head = head or current_branch
    if not base or not effective_head:
        return

    if effective_head.startswith(("feature/", "fix/")) and base != "develop":
        deny(
            f"違反 git_workflow_guide：`{effective_head}` 的 PR 合併目標必須是 `develop`"
            f"（目前指定為 `{base}`）。"
        )
    if base == "main" and effective_head != "develop" and not effective_head.startswith("hotfix/"):
        deny(
            f"違反 git_workflow_guide：`main` 的 PR 來源僅限 `develop` 或 `hotfix/*`"
            f"（目前來源為 `{effective_head}`）。"
        )


def check_run_command(args: dict, fallback_cwd: str | None) -> None:
    cmdline = args.get("CommandLine") or ""
    if not cmdline:
        return

    # Fast path: skip spawning git when command doesn't touch git or gh pr
    if "git" not in cmdline and "gh" not in cmdline:
        return

    cwd = args.get("Cwd") or fallback_cwd
    current_branch = get_git_branch(cwd)

    for seg in split_shell_commands(cmdline):
        tokens = safe_split(seg)
        if not tokens:
            continue

        cmd = tokens[0]
        if cmd == "git":
            # Skip global git flags like -C <dir>
            idx = 1
            while idx < len(tokens) and tokens[idx].startswith("-"):
                if tokens[idx] == "-C" and idx + 1 < len(tokens):
                    current_branch = get_git_branch(tokens[idx + 1])
                    idx += 2
                else:
                    idx += 1
            if idx >= len(tokens):
                continue
            subcmd = tokens[idx]
            subargs = tokens[idx + 1 :]
            if subcmd == "commit":
                check_git_commit(subargs, current_branch)
            elif subcmd == "push":
                check_git_push(subargs, current_branch)
            elif subcmd in ("checkout", "switch"):
                current_branch = check_branch_create(subcmd, subargs, current_branch)
        elif cmd == "gh" and len(tokens) >= 3 and tokens[1] == "pr" and tokens[2] == "create":
            check_gh_pr_create(tokens[3:], current_branch)


def main() -> None:
    try:
        raw = sys.stdin.read()
        if not raw.strip():
            allow()
        payload = json.loads(raw)
        tool_call = payload.get("toolCall") or {}
        tool_name = tool_call.get("name") or ""
        args = tool_call.get("args") or {}
        cwd = payload.get("cwd")

        if tool_name in ("write_to_file", "replace_file_content"):
            check_file_edit(args)
        elif tool_name == "run_command":
            check_run_command(args, cwd)
    except SystemExit:
        raise
    except Exception:
        # Fail open on unexpected errors so hooks never wedge the agent.
        allow()

    allow()


if __name__ == "__main__":
    main()
