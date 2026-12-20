"""The unit cases of sessions' `session` subcommands, by which dog starts a piece's session where
the user has herdr and where they don't, and stops it."""

from __future__ import annotations

import os
from typing import Any

import pytest
from dog_files import TOP
from outside_double import PANE, SHORT_ID, WORKSPACE
from private_bench import BRANCH, SHOP
from sessions_bench import (
    WORD,
    Bench,
    bench,
    calls,
    environ,
    git,
    herdr_worktree,
    own_worktree,
    sessions,
    start,
)


@pytest.fixture
def shop(tmp_path: Any, monkeypatch: pytest.MonkeyPatch) -> Bench:
    return bench(str(tmp_path), monkeypatch)


def test_start_with_herdr_runs_claude_in_herdrs_worktree_of_the_branch_with_the_first_word(
    shop: Bench,
):
    """Given dog's conversation in herdr, the user's checkout of lovaizu/shop, and no branch
    12-invoice-csv yet
    When sessions runs `session start` for lovaizu/shop 12-invoice-csv with the first word
    Then it exits 0 printing herdr's worktree, made on a new branch from GitHub's main, with claude
    started in its pane and given the first word"""
    worktree = herdr_worktree(shop, BRANCH)
    assert start(shop, herdr=True) == (0, worktree + "\n", "")
    assert calls(shop) == [
        ("herdr", ["worktree", "create", "--cwd", shop.checkout, "--branch", BRANCH, "--no-focus"]),
        ("herdr", ["agent", "start", "dog-w8-p1", "--kind", "claude", "--pane", PANE]),
        ("herdr", ["agent", "prompt", PANE, WORD]),
    ]
    assert git(worktree, "rev-parse", "HEAD") == git(shop.checkout, "rev-parse", "origin/main")


def test_start_without_herdr_runs_a_background_session_in_a_worktree_in_dogs_data_folder(
    shop: Bench,
):
    """Given dog's conversation outside herdr, and the user's checkout of lovaizu/shop
    When sessions runs `session start` for lovaizu/shop 12-invoice-csv with the first word
    Then it exits 0 printing the worktree that it made in dog's data folder, where Claude Code
    runs a background session named after the piece, whose first word is the word"""
    worktree = own_worktree(shop, BRANCH)
    assert start(shop, herdr=False) == (0, worktree + "\n", "")
    named = f"{SHOP} {BRANCH}"
    assert shop.double.calls() == [
        {"program": "claude", "args": ["--bg", "--name", named, "--", WORD], "cwd": worktree},
        {"program": "claude", "args": ["agents", "--json", "--all"], "cwd": worktree},
    ]
    assert git(worktree, "branch", "--show-current") == BRANCH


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
    worktree = own_worktree(shop, BRANCH)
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
    stood = git(own_worktree(shop, BRANCH), "rev-parse", "HEAD")
    sessions(environ(shop, False), "session", "stop", SHOP, BRANCH)
    git(shop.checkout, "commit", "--quiet", "--allow-empty", "--message", "later")
    git(shop.checkout, "push", "--quiet", "origin", "main")
    assert start(shop, herdr=False)[0] == 0
    assert git(own_worktree(shop, BRANCH), "rev-parse", "HEAD") == stood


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


def test_start_loads_dog_by_its_folder_where_dog_runs_from_its_folder(shop: Bench):
    """Given dog's conversation that loads dog by --plugin-dir, whose data folder is dog-inline
    When sessions runs `session start` outside herdr
    Then claude starts the background session with --plugin-dir naming dog's folder"""
    inline = os.path.join(os.path.dirname(shop.data), "dog-inline")
    environment = {"CLAUDE_PLUGIN_DATA": inline}
    sessions(environment, "session", "start", SHOP, BRANCH, shop.checkout, given=WORD)
    dog = os.path.join(TOP, "plugins", "dog")
    assert calls(shop)[0] == (
        "claude",
        ["--bg", "--name", f"{SHOP} {BRANCH}", "--plugin-dir", dog, "--", WORD],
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
    assert calls(shop)[-1] == ("herdr", ["worktree", "remove", "--workspace", WORKSPACE])
    assert not os.path.exists(herdr_worktree(shop, BRANCH))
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
    assert not os.path.exists(herdr_worktree(shop, BRANCH))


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
        " /home/kiyo/.claude/plugins/data/dog-ccpm/worktrees/lovaizu/shop/12-invoice-csv once"
        " and accept the trust prompt, then retry. Claude Code asks a question as it starts,"
        " such as whether to trust the repository: run claude in"
        f" {shop.checkout} once, answer it, and start the session again\n"
    )
    assert not os.path.exists(own_worktree(shop, BRANCH))


def test_start_of_a_piece_whose_session_runs_here_is_refused(shop: Bench):
    """Given a session of lovaizu/shop 12-invoice-csv that runs on this computer
    When sessions runs `session start` for it again
    Then it exits 1 saying to stop it first, and starts nothing"""
    start(shop, herdr=False)
    before = len(shop.double.calls())
    assert start(shop, herdr=False) == (
        1,
        "",
        (
            f"sessions: {SHOP} {BRANCH} has a session on this computer already: stop it by session"
            " stop first.\n"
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


def test_start_with_no_first_word_is_refused(shop: Bench):
    """Given the user's checkout of lovaizu/shop
    When sessions runs `session start` with nothing on stdin
    Then it exits 1 saying to give the word in a here-document, and starts nothing"""
    assert sessions(environ(shop, False), "session", "start", SHOP, BRANCH, shop.checkout) == (
        1,
        "",
        "sessions: the word on stdin is empty: give it in a here-document, as <<'EOF'.\n",
    )
    assert shop.double.calls() == []


def test_stop_with_herdr_removes_the_workspace_and_its_worktree(shop: Bench):
    """Given a session that herdr runs, with all it made pushed
    When sessions runs `session stop`
    Then it exits 0, having had herdr remove the workspace and its worktree, and no session of the
    piece runs"""
    start(shop, herdr=True)
    assert sessions(environ(shop, True), "session", "stop", SHOP, BRANCH) == (0, "", "")
    assert calls(shop)[-1] == ("herdr", ["worktree", "remove", "--workspace", WORKSPACE])
    assert not os.path.exists(herdr_worktree(shop, BRANCH))
    assert sessions(environ(shop, True), "session", "stop", SHOP, BRANCH)[0] == 1


def test_stop_with_herdr_of_a_workspace_the_user_closed_removes_its_worktree(shop: Bench):
    """Given a session whose workspace the user closed in herdr, leaving its worktree
    When sessions runs `session stop`
    Then it exits 0, having removed the worktree"""
    start(shop, herdr=True)
    shop.double.answer("herdr worktree remove", "worktree remove, of a workspace that isn't there")
    assert sessions(environ(shop, True), "session", "stop", SHOP, BRANCH) == (0, "", "")
    assert not os.path.exists(herdr_worktree(shop, BRANCH))


def test_stop_without_herdr_stops_and_removes_the_session_and_its_worktree(shop: Bench):
    """Given a background session, with all it made pushed
    When sessions runs `session stop`
    Then it exits 0, having stopped and removed the session, and removed its worktree"""
    start(shop, herdr=False)
    assert sessions(environ(shop, False), "session", "stop", SHOP, BRANCH) == (0, "", "")
    assert calls(shop)[-3:] == [
        ("claude", ["agents", "--json", "--all"]),
        ("claude", ["stop", SHORT_ID]),
        ("claude", ["rm", SHORT_ID]),
    ]
    assert not os.path.exists(own_worktree(shop, BRANCH))


def test_stop_without_herdr_of_a_session_deleted_in_agent_view_removes_its_worktree(
    shop: Bench,
):
    """Given a background session that the user deleted in Claude Code's agent view
    When sessions runs `session stop`
    Then it exits 0, having removed the worktree, and stops nothing"""
    start(shop, herdr=False)
    shop.double.answer("claude agents", "agents --json --all, with no background session")
    assert sessions(environ(shop, False), "session", "stop", SHOP, BRANCH) == (0, "", "")
    assert calls(shop)[-1] == ("claude", ["agents", "--json", "--all"])
    assert not os.path.exists(own_worktree(shop, BRANCH))


def test_stop_without_herdr_where_claude_cant_stop_the_session_gives_claudes_words(shop: Bench):
    """Given a background session that Claude Code lists, and that it no longer finds to stop, as
    where the user deleted it in agent view at that moment
    When sessions runs `session stop`
    Then it exits 2 with claude's words, leaving the worktree"""
    start(shop, herdr=False)
    shop.double.answer("claude stop", "stop, of a session that isn't there")
    assert sessions(environ(shop, False), "session", "stop", SHOP, BRANCH) == (
        2,
        "",
        (
            f"sessions: claude stop failed for the session of {SHOP} {BRANCH}: No session"
            f" matching '{SHORT_ID}'. Run 'claude agents' to list running sessions.\n"
        ),
    )
    assert os.path.exists(own_worktree(shop, BRANCH))


def test_stop_of_a_piece_with_changes_not_committed_is_refused_leaving_it_running(shop: Bench):
    """Given a session whose worktree holds a change not committed
    When sessions runs `session stop`
    Then it exits 1 saying to have the session push all it made, and the worktree stays"""
    start(shop, herdr=False)
    worktree = own_worktree(shop, BRANCH)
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
    worktree = own_worktree(shop, BRANCH)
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


def test_stop_of_a_piece_with_no_session_here_is_refused(shop: Bench):
    """Given no session of lovaizu/shop 12-invoice-csv on this computer
    When sessions runs `session stop` for it
    Then it exits 1 saying to start it first"""
    assert sessions(environ(shop, True), "session", "stop", SHOP, BRANCH) == (
        1,
        "",
        (
            f"sessions: no session of {SHOP} {BRANCH} runs on this computer: start it by session"
            " start.\n"
        ),
    )


def test_a_subcommand_with_no_data_folder_is_refused(shop: Bench):
    """Given no CLAUDE_PLUGIN_DATA
    When sessions runs `session start`
    Then it exits 1 saying to run it with dog's data folder, and starts nothing"""
    assert sessions({}, "session", "start", SHOP, BRANCH, shop.checkout, given=WORD) == (
        1,
        "",
        "sessions: CLAUDE_PLUGIN_DATA isn't set: run sessions with dog's data folder in it.\n",
    )
    assert shop.double.calls() == []
