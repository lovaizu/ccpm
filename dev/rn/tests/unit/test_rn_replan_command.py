from __future__ import annotations

import json
import os
import subprocess
from typing import Any

import pytest
import rn_files
from replan.command import main
from repo_files import write_files

SECTION = """### The plan changes at every turn

Change the plan by what the result showed.

#### The questions

1. What did it show?"""
ORCHESTRATOR = f"# Orchestrator\n\n## Steps\n\n{SECTION}\n\n### The tasks\n\nPlan them.\n"


@pytest.fixture
def plugin(tmp_path: Any) -> str:
    root = str(tmp_path / "plugin")
    write_files(root, {"domain/orchestrator.md": ORCHESTRATOR})
    return root


@pytest.fixture
def worktree(tmp_path: Any) -> str:
    root = str(tmp_path / "worktree")
    write_files(root, {".rn/20261227-invoice/steering.json": _steering("development-and-tests")})
    return root


def _steering(at: str | None) -> str:
    return json.dumps({"flow": rn_files.held_flow(rn_files.HELD, at)})


def _given(tmp_path: Any, cwd: str, agent: str | None = "rn:generator", prompt: str = "") -> str:
    """Claude Code's input in a turn that the end of the subagent `a1b2` wakes."""
    session = str(tmp_path / "projects" / "session")
    if agent is not None:
        record = json.dumps({"agentType": agent})
        write_files(session, {"subagents/agent-a1b2.meta.json": record})
    notice = "<task-notification>\n<task-id>a1b2</task-id>\n<status>completed</status>\n"
    return json.dumps(
        {"transcript_path": f"{session}.jsonl", "cwd": cwd, "prompt": prompt or notice}
    )


def _handed(section: str) -> str:
    return json.dumps(
        {
            "hookSpecificOutput": {
                "hookEventName": "UserPromptSubmit",
                "additionalContext": section,
            }
        }
    )


def test_a_roles_end_in_a_work_not_ended_hands_the_section(
    tmp_path: Any, plugin: str, worktree: str
):
    assert main(_given(tmp_path, worktree), plugin) == _handed(SECTION)


def test_a_section_ends_at_a_heading_of_a_higher_level(tmp_path: Any, plugin: str, worktree: str):
    text = f"{SECTION}\n\n## Output\n\nSay it.\n"
    write_files(plugin, {"domain/orchestrator.md": text})

    assert main(_given(tmp_path, worktree), plugin) == _handed(SECTION)


def test_a_section_last_in_the_file_is_handed_whole(tmp_path: Any, plugin: str, worktree: str):
    write_files(plugin, {"domain/orchestrator.md": f"# Orchestrator\n\n{SECTION}\n"})

    assert main(_given(tmp_path, worktree), plugin) == _handed(SECTION)


def test_a_session_started_within_the_worktree_is_handed_the_section(
    tmp_path: Any, plugin: str, worktree: str
):
    within = os.path.join(worktree, "src", "invoice")
    os.makedirs(within)

    assert main(_given(tmp_path, within), plugin) == _handed(SECTION)


def test_a_broken_steering_of_another_work_leaves_the_section_handed(
    tmp_path: Any, plugin: str, worktree: str
):
    write_files(worktree, {".rn/20261101-broken/steering.json": "{"})
    write_files(worktree, {".rn/20261102-broken/steering.json": "[]"})

    assert main(_given(tmp_path, worktree), plugin) == _handed(SECTION)


def test_the_users_prompt_gets_nothing(tmp_path: Any, plugin: str, worktree: str):
    given = _given(tmp_path, worktree, prompt="What is a <task-notification>?")

    assert main(given, plugin) == ""


def test_a_background_commands_end_gets_nothing(tmp_path: Any, plugin: str, worktree: str):
    assert main(_given(tmp_path, worktree, agent=None), plugin) == ""


def test_the_end_of_a_subagent_that_isnt_rns_gets_nothing(
    tmp_path: Any, plugin: str, worktree: str
):
    assert main(_given(tmp_path, worktree, agent="general-purpose"), plugin) == ""


def test_a_folder_that_holds_no_work_gets_nothing(tmp_path: Any, plugin: str):
    assert main(_given(tmp_path, str(tmp_path)), plugin) == ""


def test_a_work_whose_flow_ended_gets_nothing(tmp_path: Any, plugin: str, worktree: str):
    write_files(worktree, {".rn/20261227-invoice/steering.json": _steering(None)})

    assert main(_given(tmp_path, worktree), plugin) == ""


def test_an_orchestrator_without_the_section_gets_nothing(
    tmp_path: Any, plugin: str, worktree: str
):
    write_files(plugin, {"domain/orchestrator.md": "# Orchestrator\n"})

    assert main(_given(tmp_path, worktree), plugin) == ""


def test_an_orchestrator_that_cant_be_read_gets_nothing(tmp_path: Any, plugin: str, worktree: str):
    os.remove(os.path.join(plugin, "domain", "orchestrator.md"))

    assert main(_given(tmp_path, worktree), plugin) == ""


def test_an_input_that_isnt_json_gets_nothing(plugin: str):
    assert main("<task-notification>", plugin) == ""


def _hook(plugin_root: str, given: str) -> tuple[int, str, str]:
    """The hook's command as hooks.json gives it, run as Claude Code runs it."""
    with open(os.path.join(rn_files.RN, "hooks", "hooks.json"), encoding="utf-8") as f:
        [entry] = json.load(f)["hooks"]["UserPromptSubmit"]
    [hook] = entry["hooks"]
    ran = subprocess.run(
        hook["command"],
        shell=True,
        env={**os.environ, "CLAUDE_PLUGIN_ROOT": plugin_root},
        input=given,
        capture_output=True,
        text=True,
        check=False,
    )
    return ran.returncode, ran.stdout, ran.stderr


def test_the_hooks_command_hands_the_section_of_its_own_plugin(
    tmp_path: Any, plugin: str, worktree: str
):
    # A link, so that the script takes this plugin's orchestrator while coverage counts rn's own.
    scripts = os.path.join("domain", "scripts")
    os.symlink(os.path.join(rn_files.RN, scripts), os.path.join(plugin, scripts))

    assert _hook(plugin, _given(tmp_path, worktree)) == (0, _handed(SECTION), "")


def test_the_hooks_command_whose_script_is_gone_blocks_no_prompt(tmp_path: Any):
    code, printed, _ = _hook(str(tmp_path / "gone"), "{}")

    assert (code, printed) == (0, "")
