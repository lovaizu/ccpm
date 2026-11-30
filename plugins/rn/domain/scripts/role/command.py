"""Decides what rn's hooks do in rn's roles and in the conversation that runs rn, so that no
instruction to a role or restart of it holds what must happen every time. Once a role ends, the hook
finds the role's work by the result that the role names last, checks each result of that work
against its schema and keeps the role going until each holds, moves each task on by its role's
result, and removes the trials' folders that the role leaves. When Claude Code would ask the user to
approve an rm or rmdir that a role runs, or that a conversation that runs rn or any agent in it
runs, the hook turns the prompt down and tells it how to write the rm so that it runs without one,
as a prompt that waits stops the work until the user comes back."""

from __future__ import annotations

import json
import os
import shlex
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
# The commands that delete a file or a folder, which Claude Code holds for approval where it can't
# be sure of the path, such as one on a variable that may be empty.
_REMOVERS = {"rm", "rmdir"}
# The skill of rn's that starts rn in a conversation, which the user types as /rn:up and an AI
# calls by the Skill tool.
_RN_SKILL = "rn:up"
# What the record of a conversation holds in the user's entry of that skill, as Claude Code writes
# the command that the user typed.
_RN_START = f"<command-name>/{_RN_SKILL}</command-name>"
# The shell's operators that end one command and start the next, as one token of these characters,
# such as `&&`, `|`, or the `(` of `$(`. A newline ends a command as `;` does.
_SEPARATORS = ";&|("
# The characters of a redirection, read as tokens of their own so that the `&` of one, such as
# `>&` or `2>&1`, stays in it and doesn't read as the `&` that starts the next command.
_REDIRECTIONS = "<>"
# The shell's reserved words after which the next word is a command, as in `do rm "$f"; done`.
_OPENERS = {"then", "do", "else"}
# What the role, or the conversation, reads where its rm's prompt is turned down: the way to write
# an rm that runs without a prompt, as the hook sees the command before its variables expand and
# can't tell an empty one, so it lets no rm through itself.
TURNED_DOWN = (
    "role: rn turns down the approval prompt of this rm, so that the work runs on without waiting"
    ' for the user. Write each path literally, or guard each variable in it as "${VAR:?}", which'
    " stops the shell where the variable is empty, and run it again."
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
    - For `asked`, with Claude Code's input of the PermissionRequest event of the Bash tool: 0,
      and on stdout the decision that denies the prompt with TURNED_DOWN as its message, where
      the command in `tool_input.command` runs rm or rmdir as a command, such as
      `cd x && rm -r "$d"` or `for f in a; do rmdir "$f"; done`, not as another's word, such as
      `git rm x`, and either the agent is one of rn's, its `agent_type` starting `rn:`, or the
      conversation runs rn: its record, the JSON Lines file at `transcript_path`, which Claude
      Code gives the conversation itself and each agent in it, holds a user entry whose text is
      the command /rn:up that the user typed, as `<command-name>/rn:up</command-name>`, or an
      assistant entry that calls the skill rn:up by the Skill tool, as an AI starts rn, not those
      words in a tool's output or the assistant's text. A line of the record that isn't
      JSON, such as the last one while Claude Code still writes it, holds no entry. Otherwise 0
      with nothing on stdout, which leaves the prompt as it is, as it does for a command whose
      quotes don't close, which it can't read, and for a conversation with no record at
      `transcript_path`.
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
    if not _removes(hook["tool_input"]["command"]) or not _in_rn(hook):
        return ""
    decision = {"behavior": "deny", "message": TURNED_DOWN}
    said = {"hookSpecificOutput": {"hookEventName": "PermissionRequest", "decision": decision}}
    return json.dumps(said) + "\n"


def _removes(command: str) -> bool:
    """Whether the command runs rm or rmdir as a command, where its quotes close."""
    on_one_line = command.replace("\n", ";")
    lexer = shlex.shlex(on_one_line, posix=True, punctuation_chars=_SEPARATORS + _REDIRECTIONS)
    lexer.whitespace_split = True
    try:
        tokens = list(lexer)
    except ValueError:
        return False
    starts = True
    for token in tokens:
        if starts and token in _REMOVERS:
            return True
        # An empty word, such as `""`, separates nothing, though `all` holds for a word of no
        # characters.
        separates = bool(token) and all(each in _SEPARATORS for each in token)
        starts = separates or (starts and token in _OPENERS)
    return False


def _in_rn(hook: dict[str, Any]) -> bool:
    """Whether the hook's agent is one of rn's, or its conversation runs rn."""
    agent = str(hook.get("agent_type") or "")
    return agent.startswith(_RN) or _runs_rn(hook.get("transcript_path"))


def _runs_rn(transcript: object) -> bool:
    """Whether the conversation's record at the path holds the user's entry of the command that
    starts rn, or the assistant's call of its skill, where the record lies there."""
    if not isinstance(transcript, str) or not os.path.isfile(transcript):
        return False
    with open(transcript, encoding="utf-8", errors="replace") as record:
        return any(_starts_rn(line) for line in record)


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
