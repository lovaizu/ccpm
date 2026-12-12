"""How rn's cases make the files that rn reads, each in the form that its use reads it: a best
practice as its best-practice.json holds it.

Each helper writes or gives what the documents name, and nothing of how rn's code reads it, so
that a case calls rn's parts only through their interfaces."""

from __future__ import annotations

import copy
import functools
import json
import os
import subprocess
from typing import Any

from place import WorkPlace
from repo_files import git, write_files

TOP = os.path.normpath(os.path.join(os.path.dirname(os.path.abspath(__file__)), *[".."] * 3))
RN = os.path.join(TOP, "plugins", "rn")
PRACTICES = os.path.join(RN, "domain", "best-practices")
SCHEMAS = os.path.join(RN, "domain", "schemas")
with open(os.path.join(RN, ".claude-plugin", "plugin.json"), encoding="utf-8") as _manifest:
    VERSION = json.load(_manifest)["version"]

# The outcome and the needs of the README's walkthrough, in English.
OUTCOME = (
    "An accountant who sends invoices at the month's end prints one from a statement file,"
    " without a developer's help."
)
PRINT = "I print one invoice from a statement file."
RULES = "It meets the invoice rules."
SOLUTION = "A command that reads a statement file and prints one invoice."
COMMAND = "invoice/__main__.py"
GUIDE = "docs/guide.md"
DECISION = "Talk in Japanese, and write in English."

# The walkthrough's tasks as the orchestrator's first aim gives them, with no id yet.
TASKS = [
    {
        "task": "Print one invoice from a statement file.",
        "kind": "code",
        "refactor": "refactor-code",
    },
    {
        "task": "Tell the accountants how to print one.",
        "kind": "readme",
        "refactor": "refactor-doc",
    },
]
COMMAND_ID = "001"
GUIDE_ID = "002"
IDS = (COMMAND_ID, GUIDE_ID)


def schema(name: str = "steering") -> dict[str, Any]:
    with open(os.path.join(SCHEMAS, f"{name}.schema.json"), encoding="utf-8") as f:
        return json.load(f)


def ost(target: bool = True) -> dict[str, Any]:
    solution: dict[str, Any] = {
        "solution": SOLUTION,
        "assumptions": ["An accountant prints an invoice with the command and the guide alone."],
    }
    if target:
        solution["target"] = True
    return {
        "outcome": OUTCOME,
        "opportunities": [{"opportunity": PRINT, "solutions": [solution]}, {"opportunity": RULES}],
    }


def aim(tasks: list[dict[str, Any]] | None = None, **fields: Any) -> dict[str, Any]:
    return {
        "ost": ost(**fields),
        "tasks": copy.deepcopy(TASKS if tasks is None else tasks),
        "decisions": [DECISION],
    }


def tasks(ids: tuple[str, ...] = IDS) -> list[dict[str, Any]]:
    return [{"id": key, **each} for key, each in zip(IDS, TASKS) if key in ids]


def steering(ids: tuple[str, ...] = IDS, stage: str | None = None, **fields: Any) -> dict[str, Any]:
    held = aim(tasks(ids), **fields)
    if stage:
        target_of(held)["stage"] = stage
    return {**held, "rn": VERSION}


def target_of(value: dict[str, Any]) -> dict[str, Any]:
    return value["ost"]["opportunities"][0]["solutions"][0]


# The basic flow's six stages in their order, as the steering's schema names them.
STAGES = ("hearing", "requirements", "design", "development-and-tests", "refactoring", "inspection")

# The words of the line for the user as the hearing starts, before the language of the talk is
# settled, and once the walkthrough's user settled Japanese.
STARTING_WORDS = {
    "stages": {
        "hearing": "hearing",
        "requirements": "requirements",
        "design": "design",
        "development-and-tests": "development and tests",
        "refactoring": "refactoring",
        "inspection": "inspection",
    },
    "waiting": {
        "hearing": "your agreement to the aim and its flow",
        "requirements": "your word that what's asked is right",
        "design": "your word on the design",
        "development-and-tests": "your word that the work is enough",
        "refactoring": "your word on the refactoring",
    },
    "none": "nothing waits on you",
}
WORDS = {
    "stages": {
        "hearing": "ヒアリング",
        "requirements": "要件",
        "design": "設計",
        "development-and-tests": "開発とテスト",
        "refactoring": "リファクタリング",
        "inspection": "検査",
    },
    "waiting": {
        "hearing": "目指すものと流れへのあなたの同意",
        "requirements": "求めるものが正しいかのあなたの言葉",
        "design": "部品の組み立てとテストケースへのあなたの言葉",
        "development-and-tests": "十分かのあなたの言葉",
        "refactoring": "読みやすく整えた結果へのあなたの言葉",
    },
    "none": "あなたを待つものはありません",
}

# The walkthrough's flow as its user chose it at the hearing, in the aim's form: the basic flow
# whole, a prototype kept in the requirements, and the design seen.
CHOSEN = [
    {"stage": "requirements", "prototype": True},
    {"stage": "design", "seen": True},
    {"stage": "development-and-tests"},
    {"stage": "refactoring"},
    {"stage": "inspection"},
]
# The same flow as the steering holds it once the user agreed, each stage that waits on a word
# with it awaited.
HELD = [
    {"stage": "hearing", "word": "given"},
    {"stage": "requirements", "word": "awaited", "prototype": True},
    {"stage": "design", "word": "awaited"},
    {"stage": "development-and-tests", "word": "awaited"},
    {"stage": "refactoring"},
    {"stage": "inspection", "word": "awaited"},
]
HEARING = [{"stage": "hearing", "word": "awaited"}]

# The walkthrough's tasks in a flow, as the aim that its user agreed to gives them, with no id yet.
ARCHITECTURE = {
    "task": "Lay out how the command reads a statement and prints an invoice.",
    "kind": "architecture",
    "stage": "requirements",
}
SKELETON = {
    "task": "Lay out the command's parts and their test cases.",
    "kind": "software-design",
    "stage": "design",
}
REFACTORING = {
    "task": "Refactor the command and its tests across the pull request.",
    "kind": "code",
    "refactor": "refactor-code",
    "stage": "refactoring",
}


def told_flow(stages: list[dict[str, Any]] | None = None, words: Any = None) -> dict[str, Any]:
    """A flow as an aim gives it: the hearing alone where no stages are given."""
    told: dict[str, Any] = {"words": copy.deepcopy(WORDS if words is None else words)}
    if stages is not None:
        told["stages"] = copy.deepcopy(stages)
    return told


def agreed() -> dict[str, Any]:
    """The aim that the walkthrough's user agreed to at the hearing: its tree, the requirements'
    task, the refactoring's, its decision, and the basic flow as they chose it."""
    return {
        "ost": ost(),
        "tasks": copy.deepcopy([ARCHITECTURE, REFACTORING]),
        "decisions": [DECISION],
        "flow": told_flow(CHOSEN),
    }


def held_flow(stages: list[dict[str, Any]], at: str | None, words: Any = None) -> dict[str, Any]:
    """A flow as the steering holds it; at None, the flow has ended."""
    held: dict[str, Any] = {
        "stages": copy.deepcopy(stages),
        "words": copy.deepcopy(WORDS if words is None else words),
    }
    if at is not None:
        held["at"] = at
    return held


def standing_at(
    at: str | None, word: str | None = None, stages: list[dict[str, Any]] | None = None
) -> dict[str, Any]:
    """A flow as the steering holds it once the work stands at a stage, its word as given there,
    the word of each stage before it given, and each after it as the hearing left it: the
    walkthrough's flow where no stages are given."""
    held = copy.deepcopy(HELD if stages is None else stages)
    names = [each["stage"] for each in held]
    for each in held[: names.index(at)] if at is not None else held:
        if "word" in each:
            each["word"] = "given"
    if at is not None and word is not None:
        held[names.index(at)]["word"] = word
    return held_flow(held, at)


def flowing(
    tasks: list[dict[str, Any]], flows: list[dict[str, Any]], with_ost: bool = True
) -> dict[str, Any]:
    """A steering in a flow, as this rn writes it, each task with no id of its own given one from
    001 by its place."""
    held: dict[str, Any] = {
        "tasks": [{"id": f"{at:03d}", **each} for at, each in enumerate(tasks, start=1)],
        "decisions": [DECISION],
        "flows": copy.deepcopy(flows),
        "rn": VERSION,
    }
    if with_ost:
        held = {"ost": ost(), **held}
    return held


@functools.cache
def _practice(kind: str) -> str:
    with open(os.path.join(PRACTICES, kind, "best-practice.json"), encoding="utf-8") as f:
        return f.read()


def practice(kind: str) -> dict[str, Any]:
    return json.loads(_practice(kind))


def judged_by(kind: str) -> dict[str, Any]:
    goal = practice(kind)["goal"]
    return {
        "what": goal["what"],
        "critical_success_factors": [
            {
                "what": factor["what"],
                "necessary_conditions": [
                    {"id": each["id"], "about": each["about"], "what": each["what"]}
                    for each in factor["necessary_conditions"]
                ],
            }
            for factor in goal["critical_success_factors"]
        ],
    }


def write_json(path: str, value: Any) -> None:
    os.makedirs(os.path.dirname(path), exist_ok=True)
    with open(path, "w", encoding="utf-8") as f:
        json.dump(value, f, indent=1)
        f.write("\n")


def repository(folder: str, branch: str = "main") -> str:
    os.makedirs(folder, exist_ok=True)
    git(folder, "init", "-q", "-b", branch)
    git(folder, "config", "user.email", "rn@example.com")
    git(folder, "config", "user.name", "rn")
    write_files(folder, {"README.md": "# Accounting\n"})
    git(folder, "add", "-A")
    git(folder, "commit", "-q", "-m", "accounting")
    return os.path.realpath(folder)


def with_origin(repo: str, origin: str) -> str:
    os.makedirs(origin)
    git(origin, "init", "-q", "--bare")
    git(repo, "remote", "add", "origin", origin)
    branch = git(repo, "branch", "--show-current").strip()
    git(repo, "push", "-q", "-u", "origin", branch)
    git(repo, "remote", "set-head", "origin", branch)
    return origin


def worktree_of(repo: str, folder: str, branch: str) -> str:
    git(repo, "worktree", "add", "-q", "-b", branch, folder)
    return os.path.realpath(folder)


def work_with_origin(folder: str, name: str) -> WorkPlace:
    repo = repository(os.path.join(folder, "accounting"))
    with_origin(repo, os.path.join(folder, "origin.git"))
    held = WorkPlace(worktree_of(repo, os.path.join(folder, "invoices"), "invoices"), name)
    os.makedirs(held.folder)
    return held


def committed_steering(
    worktree: str, name: str, value: Any, when: str = "2026-11-26T09:00:00"
) -> None:
    """The time is given, as each piece of work's branch is ordered by its last commit's time."""
    write_json(os.path.join(worktree, ".rn", name, "steering.json"), value)
    git(worktree, "add", "-A")
    env = {**os.environ, "GIT_COMMITTER_DATE": when, "GIT_AUTHOR_DATE": when}
    subprocess.run(
        ["git", "-C", worktree, "commit", "-q", "-m", f"steering of {name}"], env=env, check=True
    )
