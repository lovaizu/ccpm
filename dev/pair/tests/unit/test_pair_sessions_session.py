"""The unit cases of sessions' `session` subcommands, by which pair starts a piece's session where
the user has herdr and where they don't, gives it each word as its user's own, and stops it."""

from __future__ import annotations

import json
import os
from typing import Any

import pytest
from outside_double import FOLDER, PANE, SESSION_ID, SHORT_ID, WORKSPACE
from pair_files import TOP
from private_bench import BRANCH, SHOP
from sessions_bench import WORD, Bench, Waiting, bench, environ, git, sessions, start

BACKGROUND_WORKTREE = ("worktrees", "lovaizu", "shop", BRANCH)


@pytest.fixture
def shop(tmp_path: Any, monkeypatch: pytest.MonkeyPatch) -> Bench:
    made = bench(str(tmp_path))
    monkeypatch.setenv("PATH", made.double.path + os.pathsep + os.environ["PATH"])
    monkeypatch.setenv(FOLDER, made.double.folder)
    return made


def _herdr_worktree(shop: Bench) -> str:
    return os.path.join(shop.double.folder, "herdr-worktrees", BRANCH)


def _background_worktree(shop: Bench) -> str:
    return os.path.join(shop.data, *BACKGROUND_WORKTREE)


def _calls(shop: Bench) -> list[tuple[str, list[str]]]:
    return [(call["program"], call["args"]) for call in shop.double.calls()]


def test_start_with_herdr_runs_claude_in_herdrs_worktree_of_the_branch_with_the_first_word(
    shop: Bench,
):
    """Given pair's conversation in herdr, the user's checkout of lovaizu/shop, and no branch
    12-invoice-csv yet
    When sessions runs `session start` for lovaizu/shop 12-invoice-csv with the first word
    Then it exits 0 printing herdr's worktree, made on a new branch from GitHub's main, with claude
    started in its pane and given the first word"""
    worktree = _herdr_worktree(shop)
    assert start(shop, herdr=True) == (0, worktree + "\n", "")
    assert _calls(shop) == [
        ("herdr", ["worktree", "create", "--cwd", shop.checkout, "--branch", BRANCH, "--no-focus"]),
        ("herdr", ["agent", "start", "pair-w8-p1", "--kind", "claude", "--pane", PANE]),
        ("herdr", ["agent", "prompt", PANE, WORD]),
    ]
    assert git(worktree, "rev-parse", "HEAD") == git(shop.checkout, "rev-parse", "origin/main")


def test_start_without_herdr_runs_a_background_session_in_a_worktree_in_pairs_data_folder(
    shop: Bench,
):
    """Given pair's conversation outside herdr, and the user's checkout of lovaizu/shop
    When sessions runs `session start` for lovaizu/shop 12-invoice-csv with the first word
    Then it exits 0 printing the worktree that it made in pair's data folder, where Claude Code
    runs a background session named after the piece, whose first word is the word"""
    worktree = _background_worktree(shop)
    assert start(shop, herdr=False) == (0, worktree + "\n", "")
    named = f"{SHOP} {BRANCH}"
    assert shop.double.calls() == [
        {"program": "claude", "args": ["--bg", "--name", named, "--", WORD], "cwd": worktree},
        {"program": "claude", "args": ["agents", "--json", "--all"], "cwd": worktree},
    ]
    assert git(worktree, "branch", "--show-current") == BRANCH


UNSET = (
    "records: CLAUDE_PLUGIN_OPTION_REPOSITORY isn't set: ask the user for their private repository,"
    " keep it by records repository name, and run records with it, as pair's skill gives it."
)


@pytest.mark.parametrize("herdr", [True, False], ids=["with herdr", "without herdr"])
def test_start_keeps_the_piece_before_the_first_word_so_that_its_turn_reaches_pair(
    shop: Bench, monkeypatch: pytest.MonkeyPatch, herdr: bool
):
    """Given Claude Code that runs pair's notice hook at the first word at once, with pair's data
    folder and no private repository named
    When sessions runs `session start`
    Then a wait gives the first word's turn start of the piece, with records' words"""
    monkeypatch.setenv("CLAUDE_PLUGIN_DATA", shop.data)
    shop.double.hooked()
    start(shop, herdr=herdr)
    assert Waiting(environ(shop, herdr)).given() == (
        0,
        json.dumps({"repository": SHOP, "branch": BRANCH, "turn": "start", "trouble": UNSET})
        + "\n",
        "",
    )


def test_start_of_a_branch_on_github_begins_from_all_it_pushed(shop: Bench, tmp_path: Any):
    """Given a branch 12-invoice-csv that another computer pushed with a commit, and none in this
    checkout
    When sessions runs `session start` for it
    Then the worktree holds the pushed commit, on the branch that tracks GitHub's"""
    other = os.path.join(str(tmp_path), "other")
    git(str(tmp_path), "clone", "--quiet", os.path.join(shop.github, f"{SHOP}.git"), other)
    git(other, "checkout", "--quiet", "-b", BRANCH)
    git(other, "commit", "--quiet", "--allow-empty", "--message", "made on the laptop")
    git(other, "push", "--quiet", "origin", BRANCH)
    start(shop, herdr=False)
    worktree = _background_worktree(shop)
    assert git(worktree, "rev-parse", "HEAD") == git(other, "rev-parse", "HEAD")
    assert git(worktree, "rev-parse", "--abbrev-ref", "@{upstream}") == f"origin/{BRANCH}"


def test_start_of_a_piece_stopped_before_it_pushed_its_branch_goes_on_with_its_branch(
    shop: Bench,
):
    """Given a piece whose session stopped before its branch reached GitHub, and a commit on main
    since
    When sessions runs `session start` for it again
    Then the worktree holds the branch where it stood, not GitHub's main"""
    start(shop, herdr=False)
    stood = git(_background_worktree(shop), "rev-parse", "HEAD")
    sessions(environ(shop, False), "session", "stop", SHOP, BRANCH)
    git(shop.checkout, "commit", "--quiet", "--allow-empty", "--message", "later")
    git(shop.checkout, "push", "--quiet", "origin", "main")
    assert start(shop, herdr=False)[0] == 0
    assert git(_background_worktree(shop), "rev-parse", "HEAD") == stood


def test_start_of_a_branch_whose_commits_here_github_lacks_gives_gits_words(
    shop: Bench, tmp_path: Any
):
    """Given a branch 12-invoice-csv on GitHub, and one in the checkout that holds a commit GitHub
    lacks
    When sessions runs `session start` for it
    Then it exits 2 with git's words, and starts nothing"""
    git(shop.checkout, "branch", BRANCH)
    git(shop.checkout, "push", "--quiet", "origin", BRANCH)
    git(shop.checkout, "checkout", "--quiet", BRANCH)
    git(shop.checkout, "commit", "--quiet", "--allow-empty", "--message", "not pushed")
    git(shop.checkout, "checkout", "--quiet", "main")
    other = os.path.join(str(tmp_path), "other")
    git(str(tmp_path), "clone", "--quiet", "--branch", BRANCH, shop.github + f"/{SHOP}.git", other)
    git(other, "commit", "--quiet", "--allow-empty", "--message", "made on the laptop")
    git(other, "push", "--quiet", "origin", BRANCH)
    code, printed, said = start(shop, herdr=False)
    assert (code, printed) == (2, "")
    assert said.startswith(
        f"sessions: git fetch --quiet origin refs/heads/{BRANCH}:refs/heads/{BRANCH} in"
        f" {shop.checkout} failed: "
    )
    assert shop.double.calls() == []


def test_start_loads_pair_by_its_folder_where_pair_runs_from_its_folder(shop: Bench):
    """Given pair's conversation that loads pair by --plugin-dir, whose data folder is pair-inline
    When sessions runs `session start` outside herdr
    Then claude starts the background session with --plugin-dir naming pair's folder"""
    inline = os.path.join(os.path.dirname(shop.data), "pair-inline")
    environment = {"CLAUDE_PLUGIN_DATA": inline}
    sessions(environment, "session", "start", SHOP, BRANCH, shop.checkout, given=WORD)
    pair = os.path.join(TOP, "plugins", "pair")
    assert _calls(shop)[0] == (
        "claude",
        ["--bg", "--name", f"{SHOP} {BRANCH}", "--plugin-dir", pair, "--", WORD],
    )


def test_start_with_herdr_where_claude_asks_a_question_first_leaves_nothing_and_says_what_to_do(
    shop: Bench,
):
    """Given a repository that Claude Code doesn't trust yet, so that herdr's agent stops at a
    question as it starts
    When sessions runs `session start` in herdr
    Then it exits 2 saying to answer the question in the checkout, having removed herdr's
    worktree, and no session of the piece runs"""
    shop.double.answer(
        "herdr agent start",
        "agent start, blocked at startup by Claude Code's question whether to trust the folder",
    )
    assert start(shop, herdr=True) == (
        2,
        "",
        (
            f"sessions: herdr didn't start the session of {SHOP} {BRANCH}: Claude Code asks a"
            " question as it starts, such as whether to trust the repository: run claude in"
            f" {shop.checkout} once, answer it, and start the session again\n"
        ),
    )
    assert _calls(shop)[-1] == ("herdr", ["worktree", "remove", "--workspace", WORKSPACE])
    assert not os.path.exists(_herdr_worktree(shop))
    assert sessions(environ(shop, True), "session", "stop", SHOP, BRANCH)[0] == 1


def test_start_with_herdr_where_claude_doesnt_come_up_gives_herdrs_words(shop: Bench):
    """Given a claude that doesn't come up in herdr's pane
    When sessions runs `session start` in herdr
    Then it exits 2 with herdr's words, having removed herdr's worktree"""
    shop.double.answer("herdr agent start", "agent start, timed out as claude didn't come up")
    assert start(shop, herdr=True) == (
        2,
        "",
        (
            f"sessions: herdr didn't start the session of {SHOP} {BRANCH}: timed out waiting for"
            " agent startup\n"
        ),
    )
    assert not os.path.exists(_herdr_worktree(shop))


def test_start_without_herdr_in_a_repository_not_trusted_leaves_nothing_and_says_what_to_do(
    shop: Bench,
):
    """Given a repository that Claude Code doesn't trust yet
    When sessions runs `session start` outside herdr
    Then it exits 2 with Claude Code's words and what to do in the checkout, having removed the
    worktree that it made"""
    shop.double.answer("claude --bg", "--bg, in a repository not yet trusted")
    code, printed, said = start(shop, herdr=False)
    assert (code, printed) == (2, "")
    assert said == (
        f"sessions: Claude Code didn't start the session of {SHOP} {BRANCH}: Workspace not"
        " trusted. Run `claude` in"
        " /home/kiyo/.claude/plugins/data/pair-ccpm/worktrees/lovaizu/shop/12-invoice-csv once"
        " and accept the trust prompt, then retry. Claude Code asks a question as it starts,"
        " such as whether to trust the repository: run claude in"
        f" {shop.checkout} once, answer it, and start the session again\n"
    )
    assert not os.path.exists(_background_worktree(shop))


def test_start_of_a_piece_whose_session_runs_here_is_refused(shop: Bench):
    """Given a session of lovaizu/shop 12-invoice-csv that runs on this computer
    When sessions runs `session start` for it again
    Then it exits 1 saying to give it a word or stop it, and starts nothing"""
    start(shop, herdr=False)
    before = len(shop.double.calls())
    assert start(shop, herdr=False) == (
        1,
        "",
        (
            f"sessions: {SHOP} {BRANCH} has a session on this computer already: give it a word by"
            " session say, or stop it by session stop first.\n"
        ),
    )
    assert len(shop.double.calls()) == before


def test_start_from_a_folder_that_isnt_a_checkout_of_the_repository_is_refused(
    shop: Bench, tmp_path: Any
):
    """Given a folder that isn't a checkout of lovaizu/shop
    When sessions runs `session start` naming it
    Then it exits 1 saying to name the user's checkout, and starts nothing"""
    folder = os.path.join(str(tmp_path), "elsewhere")
    os.makedirs(folder)
    code, printed, said = sessions(
        environ(shop, False), "session", "start", SHOP, BRANCH, folder, given=WORD
    )
    assert (code, printed) == (1, "")
    assert said.startswith(f"sessions: {folder} isn't a checkout of {SHOP} from GitHub: ")
    assert said.endswith(f". Name the folder where the user cloned {SHOP} on this computer.\n")
    assert shop.double.calls() == []


def test_start_from_a_folder_that_isnt_there_is_refused(shop: Bench, tmp_path: Any):
    """Given a path where no folder is
    When sessions runs `session start` naming it
    Then it exits 1 saying that no folder is there"""
    folder = os.path.join(str(tmp_path), "nowhere")
    assert sessions(environ(shop, False), "session", "start", SHOP, BRANCH, folder, given=WORD) == (
        1,
        "",
        (
            f"sessions: {folder} isn't a checkout of {SHOP} from GitHub: no such folder. Name the"
            f" folder where the user cloned {SHOP} on this computer.\n"
        ),
    )


def test_start_where_github_cant_be_reached_starts_nothing(shop: Bench):
    """Given GitHub out of the network's reach
    When sessions runs `session start`
    Then it exits 2 saying that the session starts from all that the piece pushed, and starts
    nothing"""
    os.rename(shop.github, shop.github + "-unreachable")
    code, printed, said = start(shop, herdr=False)
    assert (code, printed) == (2, "")
    assert said.startswith(
        "sessions: GitHub can't be reached, and a piece's session starts from all that the piece"
        " pushed: "
    )
    assert shop.double.calls() == []


def test_say_with_herdr_gives_the_word_to_the_sessions_pane(shop: Bench):
    """Given a session that herdr runs
    When sessions runs `session say` with the word 1
    Then it exits 0, having given herdr's agent in the session's pane the word"""
    start(shop, herdr=True)
    assert sessions(environ(shop, True), "session", "say", SHOP, BRANCH, given="1\n") == (
        0,
        "",
        "",
    )
    assert _calls(shop)[-1] == ("herdr", ["agent", "prompt", PANE, "1"])


def test_say_with_herdr_to_a_session_at_a_question_of_its_interface_gives_herdrs_words(
    shop: Bench,
):
    """Given a session that herdr runs, waiting at a question of Claude Code's interface
    When sessions runs `session say`
    Then it exits 2 with herdr's words and the workspace where the user answers it"""
    start(shop, herdr=True)
    shop.double.answer(
        "herdr agent prompt", "agent prompt, while the agent waits at a question of its interface"
    )
    assert sessions(environ(shop, True), "session", "say", SHOP, BRANCH, given="1") == (
        2,
        "",
        (
            f"sessions: herdr didn't give the word to the session of {SHOP} {BRANCH}, in its"
            f" workspace {BRANCH}: agent {PANE} is blocked and requires interactive input\n"
        ),
    )


def test_say_without_herdr_wakes_the_session_with_the_word(shop: Bench):
    """Given a background session whose turn ended
    When sessions runs `session say` with the word 1, even outside herdr's pane
    Then it exits 0, having stopped the session and woken it with the word, in its worktree"""
    start(shop, herdr=False)
    worktree = _background_worktree(shop)
    assert sessions(environ(shop, True), "session", "say", SHOP, BRANCH, given="1") == (0, "", "")
    assert shop.double.calls()[2:] == [
        {"program": "claude", "args": ["agents", "--json", "--all"], "cwd": worktree},
        {"program": "claude", "args": ["stop", SHORT_ID], "cwd": worktree},
        {
            "program": "claude",
            "args": ["--resume", SESSION_ID, "--bg", "--", "1"],
            "cwd": worktree,
        },
    ]


def test_say_without_herdr_as_the_session_still_ends_its_turn_removes_the_copy_and_says_so(
    shop: Bench,
):
    """Given a background session that still ends its turn, so that Claude Code wakes a copy of it
    When sessions runs `session say`
    Then it exits 2 saying to give the word again with Claude Code's words, having stopped and
    removed the copy"""
    start(shop, herdr=False)
    shop.double.answer("claude --resume", "--resume --bg, while the session still runs")
    assert sessions(environ(shop, False), "session", "say", SHOP, BRANCH, given="1") == (
        2,
        "",
        (
            f"sessions: the session of {SHOP} {BRANCH} was still ending its turn, so Claude Code"
            " started a copy of it, which sessions removed: give the word again. Claude Code said:"
            f" note: session {SHORT_ID} is already running in the background, so this started a"
            f" copy as afadc0dd. `claude attach {SHORT_ID}` opens the original.\n"
        ),
    )
    assert _calls(shop)[-2:] == [("claude", ["stop", "afadc0dd"]), ("claude", ["rm", "afadc0dd"])]


def test_say_without_herdr_while_the_turn_runs_is_refused_leaving_the_turn(shop: Bench):
    """Given a background session whose turn runs
    When sessions runs `session say`
    Then it exits 1 saying to give the word once the turn ends, and stops nothing"""
    start(shop, herdr=False)
    shop.double.answer("claude agents", "agents --json --all, while the turn runs")
    assert sessions(environ(shop, False), "session", "say", SHOP, BRANCH, given="1") == (
        1,
        "",
        (
            f"sessions: the session of {SHOP} {BRANCH} is in a turn, which a stop would cut short:"
            " give the word once the turn ends, as its notice tells.\n"
        ),
    )
    assert _calls(shop)[-1] == ("claude", ["agents", "--json", "--all"])


def test_say_without_herdr_to_a_session_deleted_in_agent_view_gives_claudes_words(shop: Bench):
    """Given a background session that the user deleted in Claude Code's agent view
    When sessions runs `session say`
    Then it exits 2 with Claude Code's words"""
    start(shop, herdr=False)
    shop.double.answer("claude agents", "agents --json --all, with no background session")
    shop.double.answer("claude stop", "stop, of a session that isn't there")
    assert sessions(environ(shop, False), "session", "say", SHOP, BRANCH, given="1") == (
        2,
        "",
        (
            f"sessions: claude stop failed for the session of {SHOP} {BRANCH}: No session matching"
            f" '{SHORT_ID}'. Run 'claude agents' to list running sessions.\n"
        ),
    )


def test_say_with_no_word_is_refused(shop: Bench):
    """Given a session that runs
    When sessions runs `session say` with nothing on stdin
    Then it exits 1 saying to give the word in a here-document, and gives nothing"""
    start(shop, herdr=True)
    assert sessions(environ(shop, True), "session", "say", SHOP, BRANCH) == (
        1,
        "",
        "sessions: the word on stdin is empty: give it in a here-document, as <<'EOF'.\n",
    )
    assert len(shop.double.calls()) == 3


def test_say_to_a_piece_with_no_session_here_is_refused(shop: Bench):
    """Given no session of lovaizu/shop 12-invoice-csv on this computer
    When sessions runs `session say` for it
    Then it exits 1 saying to start it first"""
    assert sessions(environ(shop, True), "session", "say", SHOP, BRANCH, given="1") == (
        1,
        "",
        (
            f"sessions: no session of {SHOP} {BRANCH} runs on this computer: start it by session"
            " start.\n"
        ),
    )


def test_stop_with_herdr_removes_the_workspace_and_its_worktree(shop: Bench):
    """Given a session that herdr runs, with all it made pushed
    When sessions runs `session stop`
    Then it exits 0, having had herdr remove the workspace and its worktree, and no session of the
    piece runs"""
    start(shop, herdr=True)
    assert sessions(environ(shop, True), "session", "stop", SHOP, BRANCH) == (0, "", "")
    assert _calls(shop)[-1] == ("herdr", ["worktree", "remove", "--workspace", WORKSPACE])
    assert not os.path.exists(_herdr_worktree(shop))
    assert sessions(environ(shop, True), "session", "say", SHOP, BRANCH, given="1")[0] == 1


def test_stop_with_herdr_of_a_workspace_the_user_closed_removes_its_worktree(shop: Bench):
    """Given a session whose workspace the user closed in herdr, leaving its worktree
    When sessions runs `session stop`
    Then it exits 0, having removed the worktree"""
    start(shop, herdr=True)
    shop.double.answer("herdr worktree remove", "worktree remove, of a workspace that isn't there")
    assert sessions(environ(shop, True), "session", "stop", SHOP, BRANCH) == (0, "", "")
    assert not os.path.exists(_herdr_worktree(shop))


def test_stop_without_herdr_stops_and_removes_the_session_and_its_worktree(shop: Bench):
    """Given a background session, with all it made pushed
    When sessions runs `session stop`
    Then it exits 0, having stopped and removed the session, and removed its worktree"""
    start(shop, herdr=False)
    assert sessions(environ(shop, False), "session", "stop", SHOP, BRANCH) == (0, "", "")
    assert _calls(shop)[-3:] == [
        ("claude", ["agents", "--json", "--all"]),
        ("claude", ["stop", SHORT_ID]),
        ("claude", ["rm", SHORT_ID]),
    ]
    assert not os.path.exists(_background_worktree(shop))


def test_stop_without_herdr_of_a_session_deleted_in_agent_view_removes_its_worktree(
    shop: Bench,
):
    """Given a background session that the user deleted in Claude Code's agent view
    When sessions runs `session stop`
    Then it exits 0, having removed the worktree, and stops nothing"""
    start(shop, herdr=False)
    shop.double.answer("claude agents", "agents --json --all, with no background session")
    assert sessions(environ(shop, False), "session", "stop", SHOP, BRANCH) == (0, "", "")
    assert _calls(shop)[-1] == ("claude", ["agents", "--json", "--all"])
    assert not os.path.exists(_background_worktree(shop))


def test_stop_of_a_piece_with_changes_not_committed_is_refused_leaving_it_running(shop: Bench):
    """Given a session whose worktree holds a change not committed
    When sessions runs `session stop`
    Then it exits 1 saying to have the session push all it made, and the worktree stays"""
    start(shop, herdr=False)
    worktree = _background_worktree(shop)
    with open(os.path.join(worktree, "invoice.py"), "w", encoding="utf-8") as f:
        f.write("print('invoice')\n")
    assert sessions(environ(shop, False), "session", "stop", SHOP, BRANCH) == (
        1,
        "",
        (
            f"sessions: {worktree} holds changes not committed: have the session push all it made,"
            " as rn's stop does, and stop it then.\n"
        ),
    )
    assert os.path.isdir(worktree)


def test_stop_of_a_piece_with_commits_not_on_github_is_refused(shop: Bench):
    """Given a session whose branch holds two commits that it didn't push
    When sessions runs `session stop`
    Then it exits 1 saying how many commits aren't on GitHub"""
    start(shop, herdr=False)
    worktree = _background_worktree(shop)
    for message in ("one", "two"):
        git(worktree, "commit", "--quiet", "--allow-empty", "--message", message)
    assert sessions(environ(shop, False), "session", "stop", SHOP, BRANCH) == (
        1,
        "",
        (
            f"sessions: {worktree} holds 2 commits not on GitHub: have the session push all it"
            " made, as rn's stop does, and stop it then.\n"
        ),
    )


def test_a_subcommand_with_no_data_folder_is_refused(shop: Bench):
    """Given no CLAUDE_PLUGIN_DATA
    When sessions runs `session start`
    Then it exits 1 saying to run it with pair's data folder, and starts nothing"""
    assert sessions({}, "session", "start", SHOP, BRANCH, shop.checkout, given=WORD) == (
        1,
        "",
        "sessions: CLAUDE_PLUGIN_DATA isn't set: run sessions with pair's data folder in it.\n",
    )
    assert shop.double.calls() == []
