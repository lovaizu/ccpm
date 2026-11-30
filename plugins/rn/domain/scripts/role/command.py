"""Decides what rn's hooks do in rn's roles and in the conversation that runs rn, so that no
instruction to a role or restart of it holds what must happen every time. Once a role ends, the hook
finds the role's work by the result that the role names last, checks each result of that work
against its schema and keeps the role going until each holds, moves each task on by its role's
result, and removes the trials' folders that the role leaves. When Claude Code, in
bypassPermissions, would ask the user to approve an act of a role, or of a conversation that runs
rn or any agent in it, the hook turns the prompt down and tells it to write the same act so that it
meets what the prompt guards against, or else to ask for it and go on with the rest, as a prompt
that waits stops the work until the user comes back, while a word in the conversation reaches
them."""

from __future__ import annotations

import json
import os
from collections.abc import Sequence
from typing import Any

import form
from fault import Answer, Wrong
from place import WorkPlace, of_folder
from repository import trial
from steering import closed, record, rounds

USAGE = (
    "usage: role ended   (Claude Code's input of SubagentStop on stdin)\n"
    "       role asked   (Claude Code's input of PermissionRequest on stdin)\n"
)
# The roles of rn that write a result, as Claude Code names a plugin's agent in `agent_type`.
_ROLES = {"generator", "refactorer", "evaluator", "fixer"}
# What Claude Code names each of rn's agents in `agent_type`: the plugin's name, then the agent's.
_RN = "rn:"
# The permission mode in which the user lets every act run unasked, the one mode where the hook
# turns a prompt down, as in any other the prompt is how the user decides.
_UNASKED = "bypassPermissions"
# The tools whose prompt is a question to the user by design, which the hook leaves to the user.
_QUESTIONS = {"AskUserQuestion", "ExitPlanMode"}
# The skill of rn's that starts rn in a conversation, which the user types as /rn:up and an AI
# calls by the Skill tool.
_RN_SKILL = "rn:up"
# What the record of a conversation holds in the user's entry of that skill, as Claude Code writes
# the command that the user typed.
_RN_START = f"<command-name>/{_RN_SKILL}</command-name>"
# What the agent reads where its prompt is turned down: to write the same act so that it meets what
# the prompt guards against, as the hook lets no act through itself, and never to reach it by
# another tool or route, as one the prompt doesn't see leaves the work checked on other terms than
# its purpose set; where it can't, to ask for it and go on with the rest, as the hook can't count an
# agent's tries and the conversation reaches the user where a prompt would wait unseen.
TURNED_DOWN = (
    "role: rn turns down this approval prompt, so that the work runs on without waiting for the"
    " user. Write the same act so that it meets what the prompt guards against, such as an rm with"
    ' each path written literally or each variable in it guarded as "${VAR:?}", which stops the'
    " shell where the variable is empty, and run it again. Never reach the act by another tool or"
    " route, which the prompt wouldn't see. Where you can't write it so, don't run it: ask for it,"
    " saying what it would do and why, and go on with the rest of the work."
)


def main(argv: Sequence[str], given: str, plugin_root: str) -> Answer:
    """The exit code, stdout, and stderr of `role ended`, with Claude Code's input of the
    SubagentStop event, or of `role asked`, with its input of the PermissionRequest event, and
    with rn's folder at `plugin_root`.

    - For `ended`, with an agent that isn't one of rn's roles that write a result, as
      `agent_type` names it, `rn:<role>` or `<role>`: 0, doing nothing.
    - For `ended`, with one of those roles: its work is the one whose result the last line of its
      reply, `last_assistant_message`, names by its absolute path, as
      `<worktree>/.rn/<work>/tasks/<id>/<nn>-<stage>/<role>.json`, as Claude Code tells the hook
      nothing else of which work the role served. 2 where that line names no such result that
      lies there, saying to end the reply with it. Otherwise 2 with each result of the work that
      leaves its schema, a Round's or a Fix's, a line each as `form.held` names it, and each entry
      of a task that this role takes next with no result of the role yet, changing nothing, so
      that Claude Code keeps the role going with those words until each holds. Otherwise it moves
      each task on by its next role's result as `record.moved` does, writing the steering where it
      changes and the closed tasks as `closed.added` does, removes the work's trials' folders as
      `trial.removed` does, and gives 0.
    - For `asked`, with Claude Code's input of the PermissionRequest event of any tool: 0, and on
      stdout the decision that denies the prompt with TURNED_DOWN as its message, where
      `permission_mode` is bypassPermissions, `tool_name` is neither AskUserQuestion nor
      ExitPlanMode, and either the agent is one of rn's, its `agent_type` starting `rn:`, or the
      conversation runs rn: its record, the JSON Lines file at `transcript_path`, which Claude
      Code gives the conversation itself and each agent in it, holds a user entry whose text is
      the command /rn:up that the user typed, as `<command-name>/rn:up</command-name>`, or an
      assistant entry that calls the skill rn:up by the Skill tool, as an AI starts rn, not those
      words in a tool's output or the assistant's text. A line of the record that isn't
      JSON, such as the last one while Claude Code still writes it, holds no entry. Otherwise 0
      with nothing on stdout, which leaves the prompt as it is, as it does in any other mode or
      with none named, and for a conversation with no record at `transcript_path`.
    - 2 with the usage where the arguments are other than `ended` or `asked`.
    """
    if list(argv) == ["asked"]:
        return 0, _asked(json.loads(given)), ""
    if list(argv) != ["ended"]:
        return 2, "", USAGE
    hook = json.loads(given)
    role = str(hook.get("agent_type") or "").split(":")[-1]
    if role not in _ROLES:
        return 0, "", ""
    name = rounds.RESULTS[role][0]
    work = _served(str(hook.get("last_assistant_message") or ""), name)
    if work is None:
        says = (
            f"end your reply with the absolute path of the {name} you wrote, alone on its last line"
        )
        return 2, "", f"role: {says}, as your Output says\n"
    schemas = os.path.join(plugin_root, "domain", "schemas")
    faults = rounds.faults(work, schemas) + _missing(work, role, schemas)
    if faults:
        return 2, "", "".join(f"role: {each}\n" for each in faults)
    _moved(work, schemas)
    trial.removed(work)
    return 0, "", ""


def _asked(hook: dict[str, Any]) -> str:
    """The decision on the prompt, as JSON, or "" to leave it as it is."""
    left_to_user = hook.get("permission_mode") != _UNASKED or hook.get("tool_name") in _QUESTIONS
    if left_to_user or not _in_rn(hook):
        return ""
    decision = {"behavior": "deny", "message": TURNED_DOWN}
    output = {"hookSpecificOutput": {"hookEventName": "PermissionRequest", "decision": decision}}
    return json.dumps(output) + "\n"


def _in_rn(hook: dict[str, Any]) -> bool:
    """Whether the hook's agent is one of rn's, or its conversation runs rn."""
    agent = str(hook.get("agent_type") or "")
    return agent.startswith(_RN) or _runs_rn(hook.get("transcript_path"))


def _runs_rn(transcript: object) -> bool:
    """Whether the conversation's record at the path holds the user's entry of the command that
    starts rn, or the assistant's call of its skill, where the record lies there."""
    if not isinstance(transcript, str) or not os.path.isfile(transcript):
        return False
    with open(transcript, encoding="utf-8", errors="replace") as f:
        return any(_starts_rn(line) for line in f)


def _starts_rn(line: str) -> bool:
    """Whether the record's line is the user's entry of the command that starts rn, or the
    assistant's call of its skill."""
    # A record holds every entry of the conversation, so only a line that names the skill is read
    # as JSON.
    if _RN_SKILL not in line:
        return False
    try:
        entry = json.loads(line)
    except ValueError:
        return False
    said = entry.get("message", {}).get("content")
    if entry.get("type") == "user":
        return isinstance(said, str) and _RN_START in said
    return entry.get("type") == "assistant" and isinstance(said, list) and any(map(_calls_rn, said))


def _calls_rn(part: object) -> bool:
    """Whether the part of the assistant's entry calls the skill that starts rn by the Skill
    tool."""
    if not isinstance(part, dict) or part.get("type") != "tool_use" or part.get("name") != "Skill":
        return False
    called = part.get("input")
    return isinstance(called, dict) and called.get("skill") == _RN_SKILL


def _served(reply: str, name: str) -> WorkPlace | None:
    """The work whose result of the name the reply's last line names, as a file that lies at
    `<worktree>/.rn/<work>/tasks/<id>/<entry>/<name>`, else None."""
    lines = reply.strip().splitlines()
    path = lines[-1].strip().strip("`") if lines else ""
    tasks = os.path.dirname(os.path.dirname(os.path.dirname(path)))
    named = os.path.isabs(path) and os.path.basename(path) == name
    if not named or os.path.basename(tasks) != "tasks" or not os.path.isfile(path):
        return None
    try:
        return of_folder(os.sep, os.path.dirname(tasks))
    except Wrong:
        return None


def _missing(work: WorkPlace, role: str, schemas: str) -> list[str]:
    """Each entry of a task that the role takes next and that holds no result of the role, in
    words, as a role that ends without its result leaves its task where it was."""
    held = _steering(work, schemas)
    found = []
    for each in held["tasks"] if held else []:
        if each.get("next", "generator") != role or "entry" not in each:
            continue
        folder = os.path.join(rounds.folder_of(work, each["id"]), each["entry"])
        name = rounds.RESULTS[role][0]
        if not os.path.isfile(os.path.join(folder, name)):
            found.append(f"{folder} holds no {name}; write it as your Output says")
    return found


def _moved(work: WorkPlace, schemas: str) -> None:
    """Moves each task on by its next role's result, writing the steering where it changes, and
    adding each task it completes to the closed tasks; the work with no steering yet, before its
    first aim, has nothing to move."""
    held = _steering(work, schemas)
    if held is None:
        return
    steering, completed = record.moved(held, _results(work, held, schemas))
    closed.added(work, completed, schemas)
    if steering != held:
        with open(work.steering, "w", encoding="utf-8") as f:
            json.dump(steering, f, indent=2, ensure_ascii=False)
            f.write("\n")


def _results(work: WorkPlace, steering: dict[str, Any], schemas: str) -> dict[str, Any]:
    """For each task with an entry, the results that its entry holds, by role."""
    return {
        each["id"]: rounds.results(
            os.path.join(rounds.folder_of(work, each["id"]), each["entry"]), schemas
        )
        for each in steering["tasks"]
        if "entry" in each
    }


def _steering(work: WorkPlace, schemas: str) -> dict[str, Any] | None:
    if not os.path.isfile(work.steering):
        return None
    return form.held(work.steering, os.path.join(schemas, "steering.schema.json"), "the steering")
