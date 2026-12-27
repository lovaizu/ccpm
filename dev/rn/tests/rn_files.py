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
PURPOSE = {
    "what": "I hand the printing of invoices over to the accountants.",
    "why": "The accountants wait each month's end for a developer to print their invoices.",
}

TASKS = [
    {
        "task": "Print one invoice from a statement file.",
        "kind": "code",
        "refactor": "refactor-code",
        "stage": "development-and-tests",
    },
    {
        "task": "Tell the accountants how to print one.",
        "kind": "readme",
        "refactor": "refactor-doc",
        "stage": "development-and-tests",
    },
]
COMMAND_ID = "001"
GUIDE_ID = "002"
IDS = (COMMAND_ID, GUIDE_ID)
COMMIT_TIME = "2026-11-26T09:00:00"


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


def target_of(value: dict[str, Any]) -> dict[str, Any]:
    return value["ost"]["opportunities"][0]["solutions"][0]


STARTING_NAMES = {
    "hearing": "hearing",
    "requirements": "requirements",
    "design": "design",
    "development-and-tests": "development and tests",
    "refactoring": "refactoring",
    "uat": "uat",
    "inspection": "inspection",
}
NAMES = {
    "hearing": "ヒアリング",
    "requirements": "要件",
    "design": "設計",
    "development-and-tests": "開発とテスト",
    "refactoring": "リファクタリング",
    "uat": "受け入れテスト",
    "inspection": "検査",
}

CHOSEN = [
    {"stage": "requirements", "prototype": True},
    {"stage": "design"},
    {"stage": "development-and-tests"},
    {"stage": "refactoring"},
    {"stage": "uat"},
    {"stage": "inspection"},
]
HELD = [
    {"stage": "hearing", "word": "given"},
    {"stage": "requirements", "word": "awaited", "prototype": True},
    {"stage": "design"},
    {"stage": "development-and-tests"},
    {"stage": "refactoring"},
    {"stage": "uat", "word": "awaited"},
    {"stage": "inspection", "word": "awaited"},
]
HEARING = [{"stage": "hearing", "word": "awaited"}]
OLDER_RN_COURSE = [
    {"stage": "hearing", "word": "given"},
    {"stage": "development-and-tests", "word": "awaited"},
    {"stage": "inspection", "word": "awaited"},
]

ARCHITECTURE = {
    "task": "Lay out how the command reads a statement and prints an invoice.",
    "kind": "architecture",
    "stage": "requirements",
}
DESIGN = {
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


def told_flow(stages: list[dict[str, Any]] | None = None, names: Any = None) -> dict[str, Any]:
    told: dict[str, Any] = {"names": copy.deepcopy(NAMES if names is None else names)}
    if stages is not None:
        told["stages"] = copy.deepcopy(stages)
    return told


def agreed() -> dict[str, Any]:
    return {
        "ost": ost(),
        "tasks": copy.deepcopy([ARCHITECTURE, REFACTORING]),
        "decisions": [DECISION],
        "flow": told_flow(CHOSEN),
    }


def held_flow(stages: list[dict[str, Any]], at: str | None, names: Any = None) -> dict[str, Any]:
    held: dict[str, Any] = {
        "stages": copy.deepcopy(stages),
        "names": copy.deepcopy(NAMES if names is None else names),
    }
    if at is not None:
        held["at"] = at
    return held


def standing_at(
    at: str | None,
    word: str | None = None,
    stages: list[dict[str, Any]] | None = None,
    names: Any = None,
) -> dict[str, Any]:
    held = copy.deepcopy(HELD if stages is None else stages)
    names_held = [each["stage"] for each in held]
    passed = held if at is None else held[: names_held.index(at)]
    for each in passed:
        if "word" in each:
            each["word"] = "given"
    if at is not None and word is not None:
        held[names_held.index(at)]["word"] = word
    return held_flow(held, at, names)


def flowing(
    tasks: list[dict[str, Any]], flow: dict[str, Any], with_ost: bool = True
) -> dict[str, Any]:
    held: dict[str, Any] = {
        "tasks": [{"id": f"{at:03d}", **each} for at, each in enumerate(tasks, start=1)],
        "decisions": [DECISION],
        "flow": copy.deepcopy(flow),
        "rn": VERSION,
    }
    if with_ost:
        held = {"ost": ost(), **held}
    return held


def steering(
    ids: tuple[str, ...] = IDS, at: str | None = "development-and-tests", word: str | None = None
) -> dict[str, Any]:
    flow = standing_at(at, word, OLDER_RN_COURSE)
    return {**aim(tasks(ids)), "flow": flow, "rn": VERSION}


def older(
    ids: tuple[str, ...] = IDS, target_stage: str | None = None, **fields: Any
) -> dict[str, Any]:
    held = aim([{k: v for k, v in each.items() if k != "stage"} for each in tasks(ids)], **fields)
    if target_stage:
        target_of(held)["stage"] = target_stage
    return {**held, "rn": VERSION}


@functools.cache
def _practice(kind: str) -> str:
    with open(os.path.join(PRACTICES, kind, "best-practice.json"), encoding="utf-8") as f:
        return f.read()


def practice(kind: str) -> dict[str, Any]:
    return json.loads(_practice(kind))


def judged_by(kind: str) -> dict[str, Any]:
    goal = practice(kind)["goal"]
    return {
        **goal,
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


def committed_steering(worktree: str, name: str, value: Any) -> None:
    write_json(os.path.join(worktree, ".rn", name, "steering.json"), value)
    git(worktree, "add", "-A")
    env = {**os.environ, "GIT_COMMITTER_DATE": COMMIT_TIME, "GIT_AUTHOR_DATE": COMMIT_TIME}
    subprocess.run(
        ["git", "-C", worktree, "commit", "-q", "-m", f"steering of {name}"], env=env, check=True
    )
