from __future__ import annotations

import json
import os
import shutil
import subprocess
import sys

import refused_comments

SETTINGS = os.path.join(os.path.dirname(os.path.abspath(__file__)), "sgconfig.yml")
WRITTEN_BY_A_TOOL = (
    "**/plugins/*/dist/**",
    "**/plugins/*/packages/**",
    "**/dev/spot/file-routes.d.ts",
    "**/.claude/hooks/check-texts.sh",
)
SILENCES_A_FINDING = "ast-grep-ignore"
FOUND = 1
COULD_NOT_CHECK = 2


def files_read(paths: list[str]) -> list[str]:
    flags = []
    for kind_of_ignore in ("hidden", "dot", "exclude", "global"):
        flags += ["--no-ignore", kind_of_ignore]
    for pattern in WRITTEN_BY_A_TOOL:
        flags += ["--globs", f"!{pattern}"]
    return [*flags, "--", *paths]


def ast_grep(command: str, *arguments: str, capture: bool = False) -> subprocess.CompletedProcess:
    ran = subprocess.run(
        ["ast-grep", command, "--config", SETTINGS, *arguments],
        check=False,
        stdout=subprocess.PIPE if capture else None,
        text=True,
        encoding="utf-8",
    )
    if ran.returncode not in (0, FOUND):
        print(f"comments: ast-grep {command} failed, for the reason above", file=sys.stderr)
        sys.exit(COULD_NOT_CHECK)
    return ran


def refused_by_the_rules(paths: list[str]) -> bool:
    rules = refused_comments.as_ast_grep_reads_them()
    scan = ast_grep("scan", "--inline-rules", rules, "--report-style", "short", *files_read(paths))
    return scan.returncode == FOUND


def refused_as_silencing(paths: list[str]) -> bool:
    found = False
    for language in refused_comments.LANGUAGES:
        search = ast_grep(
            "run",
            "--kind",
            "comment",
            "--lang",
            language,
            "--json=stream",
            *files_read(paths),
            capture=True,
        )
        for line in search.stdout.splitlines():
            comment = json.loads(line)
            if SILENCES_A_FINDING in comment["text"]:
                number = comment["range"]["start"]["line"] + 1
                print(
                    f"{comment['file']}:{number}: {SILENCES_A_FINDING} would hide a finding:"
                    " remove it"
                )
                found = True
    return found


def cannot_check(reason: str) -> int:
    print(f"comments: {reason}", file=sys.stderr)
    return COULD_NOT_CHECK


def main(paths: list[str]) -> int:
    if not paths:
        return cannot_check(
            "name each folder or file to check, such as `python3 dev/checks/comments plugins/rn`"
        )
    missing = [path for path in paths if not os.path.exists(path)]
    if missing:
        return cannot_check(
            f"no folder or file is at {', '.join(missing)}: name each as it lies from here"
        )
    if not shutil.which("ast-grep"):
        return cannot_check("ast-grep is missing: run `sh setup.sh`, which installs it")
    sys.stdout.flush()
    by_the_rules = refused_by_the_rules(paths)
    as_silencing = refused_as_silencing(paths)
    return FOUND if by_the_rules or as_silencing else 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
