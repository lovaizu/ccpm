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
# The walkthrough's purpose and intent, as its user agreed to them at the inception.
PURPOSE = {
    "what": "I hand the printing of invoices over to the accountants.",
    "why": "The accountants wait each month's end for a developer to print their invoices.",
}
# The design that the architect settled for the walkthrough, which its plans are made along.
SETTLED = {
    "purposes": [
        "Accountants print their invoices without a developer, as each month's end waits."
    ],
    "direction": "One command turns a statement file into an invoice, with no other service.",
    "parts": [{"part": COMMAND, "answers_for": "Printing one invoice from a statement file."}],
    "between": [],
    "lasting": [],
    "open": [],
}

# The walkthrough's tasks as the orchestrator's first aim gives them, with no id yet, each in
# the construction and needing nothing.
TASKS: list[dict[str, Any]] = [
    {
        "name": "印刷コマンド",
        "for": "開発者を待たずに請求書を印刷できるようにするため",
        "task": "Print one invoice from a statement file.",
        "kind": "code",
        "refactor": "refactor-code",
        "phase": "construction",
        "needs": [],
    },
    {
        "name": "印刷の手順書",
        "for": "初めての人が、迷わず印刷できるようにするため",
        "task": "Tell the accountants how to print one.",
        "kind": "readme",
        "refactor": "refactor-doc",
        "phase": "construction",
        "needs": [],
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


# What the walkthrough's plan says decides when its user has it all.
END = "The guide waits for the command, which nothing else holds up."


def aim(**fields: Any) -> dict[str, Any]:
    return {"ost": ost(**fields), "decisions": [DECISION]}


def plan(tasks: list[dict[str, Any]] | None = None) -> dict[str, Any]:
    return {"tasks": copy.deepcopy(TASKS if tasks is None else tasks), "end": END}


def tasks(ids: tuple[str, ...] = IDS) -> list[dict[str, Any]]:
    return [{"id": key, **each} for key, each in zip(IDS, TASKS) if key in ids]


def target_of(value: dict[str, Any]) -> dict[str, Any]:
    return value["ost"]["opportunities"][0]["solutions"][0]


# The walkthrough's flow as its user chose it at the inception, in the aim's form: the basic
# flow whole.
CHOSEN = [
    {"phase": "architecture"},
    {"phase": "construction"},
    {"phase": "refactoring"},
    {"phase": "inspection"},
]
# The same flow as the steering holds it once the phases are settled, the inspection awaiting its
# pass.
HELD = [
    {"phase": "inception", "word": "given"},
    {"phase": "architecture"},
    {"phase": "construction"},
    {"phase": "refactoring"},
    {"phase": "inspection", "word": "awaited"},
]
INCEPTION_OPEN = [{"phase": "inception", "word": "awaited"}]
# The course that an older rn led each work along, with no flow, as this rn reads it.
COURSE = [
    {"phase": "inception", "word": "given"},
    {"phase": "construction"},
    {"phase": "inspection", "word": "awaited"},
]

# The walkthrough's tasks in a flow, as the aim that its user agreed to gives them, with no id yet.
ARCHITECTURE = {
    "name": "全体の構成",
    "for": "作る人が同じ構造に沿えるようにするため",
    "task": "Lay out how the command reads a statement and prints an invoice.",
    "kind": "architecture",
    "phase": "architecture",
    "needs": [],
}
SOFTWARE_DESIGN = {
    "name": "コマンドの設計",
    "for": "直しやすい形を先に決めるため",
    "task": "Lay out the command's parts and their test cases.",
    "kind": "software-design",
    "phase": "architecture",
    "needs": [],
}
REFACTORING = {
    "name": "全体の整理",
    "for": "次の変更をしやすくするため",
    "task": "Refactor the command and its tests across the pull request.",
    "kind": "code",
    "refactor": "refactor-code",
    "phase": "refactoring",
    "needs": [],
}


# The names of an older rn's flow, which called each phase a stage.
OLDER_NAMES = {
    "hearing": "ヒアリング",
    "requirements": "要件",
    "design": "設計",
    "development-and-tests": "開発とテスト",
    "refactoring": "リファクタリング",
    "inspection": "検査",
}


def older_flow(at: str, stages: list[dict[str, Any]]) -> dict[str, Any]:
    """A flow as an older rn wrote it, under its stages' names."""
    return {"stages": copy.deepcopy(stages), "names": dict(OLDER_NAMES), "at": at}


def told_flow(phases: list[dict[str, Any]] | None = None, language: str = "ja") -> dict[str, Any]:
    """A flow as an aim gives it: the inception alone where no phases are given."""
    told: dict[str, Any] = {"language": language}
    if phases is not None:
        told["phases"] = copy.deepcopy(phases)
    return told


def agreed() -> dict[str, Any]:
    """The aim that the walkthrough's user agreed to at the inception: its tree, its decision,
    and the basic flow as they chose it."""
    return {**aim(), "flow": told_flow(CHOSEN)}


def held_flow(phases: list[dict[str, Any]], at: str | None, language: str = "ja") -> dict[str, Any]:
    """A flow as the steering holds it; at None, the flow has ended."""
    held: dict[str, Any] = {"phases": copy.deepcopy(phases), "language": language}
    if at is not None:
        held["at"] = at
    return held


def standing_at(
    at: str | None,
    word: str | None = None,
    phases: list[dict[str, Any]] | None = None,
    language: str = "ja",
) -> dict[str, Any]:
    """A flow as the steering holds it once the work stands at a phase, its word as given there,
    the word of each phase before it given, and each after it as the inception left it: the
    walkthrough's flow where no phases are given."""
    held = copy.deepcopy(HELD if phases is None else phases)
    names_held = [each["phase"] for each in held]
    passed = held if at is None else held[: names_held.index(at)]
    for each in passed:
        if "word" in each:
            each["word"] = "given"
    if at is not None and word is not None:
        held[names_held.index(at)]["word"] = word
    return held_flow(held, at, language)


def flowing(
    tasks: list[dict[str, Any]], flow: dict[str, Any], with_ost: bool = True
) -> dict[str, Any]:
    """A steering as this rn writes it, each task with no id of its own given one from 001 by its
    place."""
    held: dict[str, Any] = {
        "tasks": [{"id": f"{at:03d}", **each} for at, each in enumerate(tasks, start=1)],
        "decisions": [DECISION],
        "flow": copy.deepcopy(flow),
        "rn": VERSION,
        "design": copy.deepcopy(SETTLED),
    }
    if with_ost:
        held = {"ost": ost(), **held}
    return held


def steering(
    ids: tuple[str, ...] = IDS, at: str | None = "construction", word: str | None = None
) -> dict[str, Any]:
    """The walkthrough's steering in the construction of an older rn's course, as this rn
    holds it, at None once its flow has ended."""
    flow = standing_at(at, word, COURSE)
    held = {"ost": ost(), "tasks": copy.deepcopy(tasks(ids)), "decisions": [DECISION]}
    return {**held, "design": copy.deepcopy(SETTLED), "flow": flow, "rn": VERSION}


def older(ids: tuple[str, ...] = IDS, stage: str | None = None, **fields: Any) -> dict[str, Any]:
    """The walkthrough's steering as an older rn with no flow wrote it, its target at the stage
    given, before its hand-over where None."""
    unphased = [
        {k: v for k, v in each.items() if k not in ("phase", "needs", "name", "for")}
        for each in tasks(ids)
    ]
    held = {"ost": ost(**fields), "tasks": unphased, "decisions": [DECISION]}
    if stage:
        target_of(held)["stage"] = stage
    return {**held, "rn": VERSION}


@functools.cache
def _practice(kind: str) -> str:
    with open(os.path.join(PRACTICES, kind, "best-practice.json"), encoding="utf-8") as f:
        return f.read()


def practice(kind: str) -> dict[str, Any]:
    return json.loads(_practice(kind))


def judged_by(kind: str) -> dict[str, Any]:
    held = practice(kind)
    goal = held["goal"]
    return {
        "what": goal["what"],
        **{key: held[key] for key in ("at_a_loss", "trial") if key in held},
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
