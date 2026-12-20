"""How records' cases stand in for GitHub and the user's computers: the private repository on
GitHub as a bare repository in the case's own folder, and each computer as its own data folder and
host name, as records takes them from outside."""

from __future__ import annotations

import io
import json
import os
import subprocess
import sys
import time
from collections.abc import Iterator
from contextlib import contextmanager

from records.command import Outside, main

REPOSITORY = "lovaizu/double"
SHOP = "lovaizu/shop"
BRANCH = "12-invoice-csv"
RECORD = f"work/{SHOP}/{BRANCH}.json"
ENDED = f"archive/{SHOP}/{BRANCH}.json"
KNOWLEDGE = '{"values": ["目的とあるべき姿から判断する", "推測せず事実ベースで判断する"]}'
# The knowledge as records writes it: indented, and in the user's own letters.
KNOWLEDGE_WRITTEN = """{
  "values": [
    "目的とあるべき姿から判断する",
    "推測せず事実ベースで判断する"
  ]
}
"""
# The knowledge with the arrangements for every piece that the user gave dog first.
ARRANGED = (
    '{"values": ["目的とあるべき姿から判断する"], "arrangements": ['
    '"The user reviews each deliverable through a spot URL on its files, which rn gives them.",'
    ' "When the user is to try something for real, rn tells them the exact steps."]}'
)
ARRANGED_WRITTEN = """{
  "values": [
    "目的とあるべき姿から判断する"
  ],
  "arrangements": [
    "The user reviews each deliverable through a spot URL on its files, which rn gives them.",
    "When the user is to try something for real, rn tells them the exact steps."
  ]
}
"""
# The knowledge with an evaluation for every piece beside the arrangements.
EVALUATED = (
    '{"values": ["目的とあるべき姿から判断する"], "evaluations": ['
    '"Each command in the README runs as written."], "arrangements": ['
    '"When the user is to try something for real, rn tells them the exact steps."]}'
)
EVALUATED_WRITTEN = """{
  "values": [
    "目的とあるべき姿から判断する"
  ],
  "evaluations": [
    "Each command in the README runs as written."
  ],
  "arrangements": [
    "When the user is to try something for real, rn tells them the exact steps."
  ]
}
"""
# Evaluations, arrangements, and progress as dog's orchestrator notes them for a piece.
EVALUATIONS = ("The CSV opens in the user's spreadsheet with each amount in yen.",)
ARRANGEMENTS = (
    "Rebuilds dog itself, tried in the user's conversation of dog as it goes.",
    "rn proposes how it's built and settles it with the user.",
)
PROGRESS = "The CSV export is built and its unit tests pass; its README line comes next."
LATER_PROGRESS = "The README line is written; the pull request waits for the user's review."
LATER = '{"values": ["目的とあるべき姿から判断する"]}'
LATER_WRITTEN = """{
  "values": [
    "目的とあるべき姿から判断する"
  ]
}
"""


def github(folder: str) -> str:
    """GitHub, holding the private repository empty, as `gh repo create --private` makes it."""
    base = os.path.join(folder, "github")
    bare = os.path.join(base, f"{REPOSITORY}.git")
    os.makedirs(bare)
    _git(bare, "init", "--quiet", "--bare", "--initial-branch=main")
    return base


GH_LOGIN = "login-of-gh"


def github_asking_a_login(folder: str) -> tuple[str, str]:
    """GitHub as git reaches it over HTTPS, asking for a login before it lists the repository, and
    gh logged in to it, on a computer whose git keeps no login for GitHub. Gives where GitHub
    serves, and the folder to put first on PATH; GitHub writes the login it got to `login` in
    `folder`."""
    programs = os.path.join(folder, "programs")
    os.makedirs(programs)
    _program(
        programs,
        "gh",
        "import sys\n"
        "sys.stdin.read()\n"
        f"print('username=x-access-token\\npassword={GH_LOGIN}\\n')\n",
    )
    login = os.path.join(folder, "login")
    _program(
        programs,
        "git-remote-asking",
        "import subprocess, sys\n"
        "for line in sys.stdin:\n"
        "    if line.startswith('capabilities'):\n"
        "        print('fetch\\n', flush=True)\n"
        "    elif line.startswith('list'):\n"
        "        asked = subprocess.run(['git', 'credential', 'fill'],"
        " input=f'url={sys.argv[2]}\\n\\n', capture_output=True, text=True)\n"
        "        if asked.returncode:\n"
        "            sys.exit(asked.stderr)\n"
        f"        with open({login!r}, 'w') as f:\n"
        "            f.write(dict(l.split('=', 1) for l in asked.stdout.split())['password'])\n"
        "        print('', flush=True)\n"
        "    else:\n"
        "        break\n",
    )
    return "asking::https://github.com", programs


def computer(github: str, folder: str, name: str) -> Outside:
    data = os.path.join(folder, "computers", name, "data")
    """A computer whose user named their private repository there."""
    outside = Outside({"CLAUDE_PLUGIN_DATA": data}, f"{name}.local", github)
    records(outside, "repository", "name", REPOSITORY)
    return outside


def clone_of(outside: Outside) -> str:
    return os.path.join(outside.environ["CLAUDE_PLUGIN_DATA"], "private", *REPOSITORY.split("/"))


def records(outside: Outside, *argv: str, given: str = "") -> tuple[int, str, str]:
    return main(list(argv), io.StringIO(given), outside)


def on_github(github: str, path: str) -> str | None:
    done = subprocess.run(
        ["git", "--git-dir", _bare(github), "show", f"main:{path}"],
        capture_output=True,
        text=True,
        check=False,
    )
    return done.stdout if done.returncode == 0 else None


def record_of(
    computer: str | None,
    evaluations: tuple[str, ...] = (),
    arrangements: tuple[str, ...] = (),
    progress: str | None = None,
) -> str:
    """A piece's record as records writes it."""
    return (
        "{\n"
        f'  "computer": {json.dumps(computer)},\n'
        f'  "evaluations": {_listed(evaluations)},\n'
        f'  "arrangements": {_listed(arrangements)},\n'
        f'  "progress": {json.dumps(progress)}\n'
        "}\n"
    )


def pairs_record(
    computer: str | None,
    waiting: bool,
    pushed: bool,
    arrangements: tuple[str, ...] = (),
    progress: str | None = None,
) -> str:
    """A piece's record as pair wrote it, with what it kept for its notice hooks."""
    return (
        "{\n"
        f'  "computer": {json.dumps(computer)},\n'
        f'  "waiting": {str(waiting).lower()},\n'
        f'  "pushed": {str(pushed).lower()},\n'
        f'  "arrangements": {_listed(arrangements)},\n'
        f'  "progress": {json.dumps(progress)}\n'
        "}\n"
    )


def _listed(sentences: tuple[str, ...]) -> str:
    listed = ",\n".join(f"    {json.dumps(each)}" for each in sentences)
    return f"[\n{listed}\n  ]" if sentences else "[]"


@contextmanager
def unreachable(github: str) -> Iterator[None]:
    """GitHub out of the network's reach, as on a train, until the block ends."""
    away = f"{github}-unreachable"
    os.rename(github, away)
    try:
        yield
    finally:
        os.rename(away, github)


@contextmanager
def turning_down(github: str) -> Iterator[None]:
    """GitHub taking fetches but turning each push down, as it does a push that another computer's
    came before, until the block ends."""
    hook = os.path.join(_bare(github), "hooks", "pre-receive")
    with open(hook, "w", encoding="utf-8") as f:
        f.write("#!/bin/sh\necho 'rejected: another push came first' >&2\nexit 1\n")
    os.chmod(hook, 0o755)
    try:
        yield
    finally:
        os.remove(hook)


# Far longer than a push to a folder takes, so that a case whose push never comes fails, not hangs.
_PUSH_SECONDS = 10


class _Release:
    def __init__(self, folder: str) -> None:
        self.held = os.path.join(folder, "held")
        self.go = os.path.join(folder, "go")

    def wait_for_push(self) -> None:
        waited = time.monotonic()
        while not os.path.exists(self.held):
            if time.monotonic() - waited > _PUSH_SECONDS:
                raise AssertionError("no push reached GitHub")
            time.sleep(0.01)

    def __call__(self) -> None:
        with open(self.go, "w", encoding="utf-8"):
            pass


@contextmanager
def holding_pushes(github: str) -> Iterator[_Release]:
    """GitHub holding each push until the case releases it, so that a write stays under way."""
    folder = os.path.dirname(github)
    release = _Release(folder)
    hook = os.path.join(_bare(github), "hooks", "pre-receive")
    with open(hook, "w", encoding="utf-8") as f:
        f.write(
            f"#!/bin/sh\ntouch '{release.held}'\n"
            f"while [ ! -f '{release.go}' ]; do sleep 0.01; done\n"
        )
    os.chmod(hook, 0o755)
    try:
        yield release
    finally:
        os.remove(hook)


def pushed_by_hand(github: str, folder: str, path: str, text: str) -> None:
    """Another writer than records, such as an older pair, puts a file on GitHub."""
    work = os.path.join(folder, "by-hand")
    if not os.path.isdir(work):
        _git(folder, "clone", "--quiet", _bare(github), work)
    os.makedirs(os.path.dirname(os.path.join(work, path)), exist_ok=True)
    with open(os.path.join(work, path), "w", encoding="utf-8") as f:
        f.write(text)
    _git(work, "add", "--all")
    _git(work, "commit", "--quiet", "--message", "by hand")
    _git(work, "push", "--quiet", "origin", "HEAD:main")


def _bare(github: str) -> str:
    return os.path.join(github, f"{REPOSITORY}.git")


def _git(folder: str, *args: str) -> None:
    subprocess.run(["git", *args], cwd=folder, capture_output=True, text=True, check=True)


def _program(folder: str, name: str, body: str) -> None:
    path = os.path.join(folder, name)
    with open(path, "w", encoding="utf-8") as f:
        f.write(f"#!{sys.executable}\n{body}")
    os.chmod(path, 0o755)
