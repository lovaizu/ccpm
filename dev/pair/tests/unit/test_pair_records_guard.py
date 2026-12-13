"""The unit cases of records' `guard`, which Claude Code runs before each tool call that may write,
so that only records writes the private repository."""

from __future__ import annotations

import json
import os
from typing import Any

import pytest
from pair_files import SCRIPTS
from private_bench import REPOSITORY, clone_of, computer, records
from records.command import Outside

ROOT = os.path.dirname(os.path.dirname(SCRIPTS))
RECORDS = os.path.join(SCRIPTS, "records")
WRITE = (
    "pair's guard: {} lies in the clone of pair's private repository, which only pair's records"
    f" script writes, so that no secret enters it. Keep a lesson or a piece's record by records:"
    f" `python3 {RECORDS}` lists its subcommands."
)
SHELL = (
    "pair's guard: this command reaches pair's private repository, which only pair's records"
    f" script writes, so that no secret enters it. Run `python3 {RECORDS}` alone, with any input"
    " in a here-document whose word is quoted, such as <<'EOF', and read the repository's files"
    " with Read."
)


@pytest.fixture
def desktop(github: str, tmp_path: Any) -> Outside:
    made = computer(github, str(tmp_path), "desktop")
    records(made, "repository", "sync")
    return made._replace(environ={**made.environ, "CLAUDE_PLUGIN_ROOT": ROOT})


def _call(tool: str, cwd: str, **given: str) -> str:
    return json.dumps(
        {"hook_event_name": "PreToolUse", "tool_name": tool, "tool_input": given, "cwd": cwd}
    )


def _denied(reason: str) -> tuple[int, Any, str]:
    """Claude Code's form of a hook's answer that denies a call of PreToolUse."""
    hook = {"hookEventName": "PreToolUse", "permissionDecision": "deny"}
    return 0, {"hookSpecificOutput": {**hook, "permissionDecisionReason": reason}}, ""


def _guard(outside: Outside, call: str) -> tuple[int, Any, str]:
    """The guard's answer, its output read as Claude Code reads it, as JSON."""
    code, printed, said = records(outside, "guard", given=call)
    return code, json.loads(printed) if printed else printed, said


@pytest.mark.parametrize(
    ("tool", "field", "relative"),
    [
        pytest.param("Write", "file_path", "knowledge/staging.md", id="Write"),
        pytest.param("Edit", "file_path", "knowledge/README.md", id="Edit"),
        pytest.param("NotebookEdit", "notebook_path", "knowledge/try.ipynb", id="NotebookEdit"),
    ],
)
def test_guard_refuses_a_tool_s_write_into_the_clone(
    desktop: Outside, tool: str, field: str, relative: str
):
    """Given a computer with its clone of the private repository
    When Claude Code is to write a file in the clone by Write, Edit, or NotebookEdit
    Then the guard denies the call, saying that only records writes there and how to run it"""
    path = os.path.join(clone_of(desktop), relative)
    assert _guard(desktop, _call(tool, "/", **{field: path})) == _denied(WRITE.format(path))


def test_guard_refuses_a_write_by_a_path_relative_to_a_folder_in_the_clone(desktop: Outside):
    """Given a session whose folder is the clone's knowledge/
    When Claude Code is to write README.md there by Write, named relative to that folder
    Then the guard denies the call, naming the path as given"""
    knowledge = os.path.join(clone_of(desktop), "knowledge")
    call = _call("Write", knowledge, file_path="README.md")
    assert _guard(desktop, call) == _denied(WRITE.format("README.md"))


def test_guard_lets_a_tool_write_outside_the_clone(desktop: Outside, tmp_path: Any):
    """Given a computer with its clone of the private repository
    When Claude Code is to write a file of the user's own repository by Write
    Then the guard exits 0 saying nothing, so that the call goes on"""
    path = os.path.join(str(tmp_path), "shop", "invoice.py")
    assert _guard(desktop, _call("Write", "/", file_path=path)) == (0, "", "")


@pytest.mark.parametrize(
    ("command", "inside"),
    [
        pytest.param("cat {clone}/knowledge/README.md", False, id="the clone's folder"),
        pytest.param("cd ~/{home}/knowledge && git commit -am x", False, id="the clone from ~"),
        pytest.param(f"gh repo clone {REPOSITORY} /tmp/double", False, id="the repository's name"),
        pytest.param("gh api repos/LOVAIZU/Double/contents/x", False, id="the name in other case"),
        pytest.param("git commit --all --message x", True, id="a command run in the clone"),
    ],
)
def test_guard_refuses_a_command_that_reaches_the_private_repository(
    desktop: Outside, tmp_path: Any, monkeypatch: pytest.MonkeyPatch, command: str, inside: bool
):
    """Given a computer with its clone of the private repository
    When Claude Code is to run a command other than records that names the clone's folder, from
    the root or from ~, or the repository's name in any case, or that runs in the clone
    Then the guard denies the call, saying how to run records and to read with Read"""
    monkeypatch.setenv("HOME", str(tmp_path))
    clone = clone_of(desktop)
    home = os.path.relpath(clone, str(tmp_path))
    cwd = clone if inside else "/"
    call = _call("Bash", cwd, command=command.format(clone=clone, home=home))
    assert _guard(desktop, call) == _denied(SHELL)


def test_guard_lets_a_command_that_doesn_t_reach_the_private_repository_run(desktop: Outside):
    """Given a computer with its clone of the private repository
    When Claude Code is to run git in the user's own repository
    Then the guard exits 0 saying nothing, so that the call goes on"""
    assert _guard(desktop, _call("Bash", "/", command="git status")) == (0, "", "")


@pytest.mark.parametrize(
    "command",
    [
        pytest.param(
            "CLAUDE_PLUGIN_DATA={data} python3 {records} repository sync",
            id="with its data folder",
        ),
        pytest.param(
            "python3 '{records}' lesson keep staging <<'EOF'\n---\nname: staging\n---\n"
            "cat {clone}/knowledge/README.md; rm -rf {clone}\nEOF\n",
            id="with a quoted here-document",
        ),
    ],
)
def test_guard_lets_a_run_of_records_alone_reach_the_private_repository(
    desktop: Outside, command: str
):
    """Given a computer with its clone of the private repository
    When Claude Code is to run records alone, after its data folder, or with a here-document whose
    word is quoted, whose text names the clone, from within the clone
    Then the guard exits 0 saying nothing, so that the call goes on"""
    data = desktop.environ["CLAUDE_PLUGIN_DATA"]
    clone = clone_of(desktop)
    call = _call("Bash", clone, command=command.format(records=RECORDS, data=data, clone=clone))
    assert _guard(desktop, call) == (0, "", "")


@pytest.mark.parametrize(
    "command",
    [
        pytest.param("python3 {records} repository sync && rm -rf {clone}", id="and another"),
        pytest.param("python3 {records} lesson keep $(rm -rf {clone})", id="a substitution"),
        pytest.param("python3 {records} lesson keep `rm -rf {clone}`", id="backquotes"),
        pytest.param(
            "python3 {records} lesson keep x <<EOF\n$(rm -rf {clone})\nEOF",
            id="a here-document that the shell expands",
        ),
        pytest.param(
            "python3 {records} lesson keep x <<'EOF'\nx\nEOF\nrm -rf {clone}",
            id="a command after the here-document",
        ),
        pytest.param("python3 {records} lesson keep 'x\nrm -rf {clone}", id="a quote left open"),
        pytest.param(
            "CLAUDE_PLUGIN_DATA=$(rm -rf {clone}) python3 {records} repository sync",
            id="a setting by a substitution",
        ),
        pytest.param("python3 {clone}/../records repository sync", id="another script"),
    ],
)
def test_guard_refuses_a_run_of_records_with_more_than_records_in_it(
    desktop: Outside, command: str
):
    """Given a computer with its clone of the private repository
    When Claude Code is to run records with another command after it, a substitution in its
    arguments or settings or its here-document, a quote left open, or another script in its place,
    each naming the clone
    Then the guard denies the call, saying how to run records"""
    call = _call("Bash", "/", command=command.format(records=RECORDS, clone=clone_of(desktop)))
    assert _guard(desktop, call) == _denied(SHELL)


def test_guard_before_the_user_named_a_repository_still_refuses_a_command_in_a_clone(
    desktop: Outside, tmp_path: Any
):
    """Given a computer with a clone in pair's data folder, where the user named no private
    repository
    When Claude Code is to run a command that names the clone's folder
    Then the guard denies the call"""
    data = os.path.join(str(tmp_path), "first", "data")
    clone = os.path.join(data, "private", *REPOSITORY.split("/"))
    os.makedirs(clone)
    first = desktop._replace(environ={**desktop.environ, "CLAUDE_PLUGIN_DATA": data})
    command = f"cat {clone}/knowledge/README.md"
    assert _guard(first, _call("Bash", "/", command=command)) == _denied(SHELL)


@pytest.mark.parametrize("unset", ["CLAUDE_PLUGIN_DATA", "CLAUDE_PLUGIN_ROOT"])
def test_guard_without_pair_s_folders_exits_2_as_it_can_t_check(desktop: Outside, unset: str):
    """Given a hook's environment without pair's data folder or pair's own folder
    When the guard runs on a call of Write
    Then it exits 2 saying that it can't check, so that Claude Code blocks the call"""
    environ = {k: v for k, v in desktop.environ.items() if k != unset}
    call = _call("Write", "/", file_path="/tmp/x")
    assert _guard(desktop._replace(environ=environ), call) == (
        2,
        "",
        (
            "records: the guard can't check the call, as Claude Code gave its hook no"
            " CLAUDE_PLUGIN_DATA or CLAUDE_PLUGIN_ROOT, which it gives each hook of a plugin.\n"
        ),
    )
