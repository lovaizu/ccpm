from __future__ import annotations

import io
import json
import os
from typing import Any

import pytest
from command_line import Outside
from dog_files import TOP
from outside_double import PANE
from private_bench import BRANCH, RECORD, SHOP, on_github, record_of, records
from sessions.command import main
from sessions_bench import (
    REQUEST,
    Bench,
    branches,
    calls,
    first_word,
    git,
    herdr_worktree,
    outside,
    own_worktree,
    pushed_elsewhere,
    ready,
    run_piece,
    sessions,
    set_up_data,
    start,
    start_given,
    stopped_piece,
    text,
)

OPTIONS = ["--plugin-dir", "/home/kiyo/work trees/rn", "--model", "opus"]
_TAKEN_BACK = (
    f" dog's records no longer hold {SHOP} {BRANCH} on this computer: take it again by records"
    " piece take before its session starts again.\n"
)
_GIVEN_FORM = (
    'must be a JSON object such as {"text": "<what records piece text prints>", "request": "<the'
    ' issue\'s URL and what the user said of it>", "options": ["--model", "opus"]}, with request'
    " only for a piece whose session never started, and options, claude's arguments, only where it"
    " starts with any.\n"
)


def test_start_without_herdr_runs_a_background_session_in_the_worktree_that_ready_made(
    shop: Bench,
):
    """Given dog's conversation outside herdr, and the piece's worktree that session ready made
    When sessions runs `session start` for lovaizu/shop 12-invoice-csv with the request
    Then it exits 0 printing that worktree, where Claude Code runs a background session named after
    the piece, whose first word is rn's start with the request, then the piece's text"""
    worktree = own_worktree(shop, BRANCH)
    ready(shop, herdr=False)
    assert start(shop, herdr=False) == (0, worktree + "\n", "")
    named = f"{SHOP} {BRANCH}"
    assert shop.double.calls() == [
        {
            "program": "claude",
            "args": ["--bg", "--name", named, "--", first_word(shop)],
            "cwd": worktree,
        },
        {"program": "claude", "args": ["agents", "--json", "--all"], "cwd": worktree},
    ]


def test_start_with_no_request_gives_rn_s_start_alone_with_the_piece_s_text(shop: Bench):
    """Given a piece that /dog:dn stopped, which rn goes on with from the records on its branch
    When sessions runs `session start` for it with its text and no request
    Then the session's first word is rn's start alone, then the piece's text"""
    ready(shop, herdr=True)
    start(shop, herdr=True, request=None)
    assert calls(shop)[-1] == ("herdr", ["agent", "prompt", PANE, f"/rn:up\n\n{text(shop)}"])


def test_start_of_a_piece_not_taken_is_refused_and_starts_nothing(shop: Bench):
    """Given lovaizu/shop 13-refunds, which no record holds under way
    When sessions runs `session start` for it
    Then it exits 1 saying that the piece isn't under way, having made no branch and started
    nothing"""
    assert sessions(
        shop, False, "session", "start", SHOP, "13-refunds", shop.checkout, given=start_given(shop)
    ) == (1, "", f"sessions: {SHOP} 13-refunds isn't under way: take it first.\n")
    assert git(shop.checkout, "branch", "--format=%(refname:short)") == "main"
    assert shop.double.calls() == []


def test_start_loads_dog_by_its_folder_where_dog_runs_from_its_folder(shop: Bench):
    """Given dog's conversation that loads dog by --plugin-dir, whose data folder is dog-inline
    When sessions runs `session start` outside herdr
    Then claude starts the background session with --plugin-dir naming dog's folder, so that the
    session's hooks read the same data folder"""
    inline = outside(shop, False)
    inline = inline._replace(
        environ={"CLAUDE_PLUGIN_DATA": os.path.join(os.path.dirname(shop.data), "dog-inline")}
    )
    set_up_data(inline)
    main(["session", "ready", SHOP, BRANCH, shop.checkout], io.StringIO(""), inline)
    given = json.dumps({"request": REQUEST, "text": "dog gives rn this."})
    main(["session", "start", SHOP, BRANCH, shop.checkout], io.StringIO(given), inline)
    dog = os.path.join(TOP, "plugins", "dog")
    assert calls(shop)[0][1][:5] == ["--bg", "--name", f"{SHOP} {BRANCH}", "--plugin-dir", dog]


def test_start_with_herdr_gives_claude_the_options(shop: Bench):
    """Given options of claude's, one of them with a space in it
    When sessions runs `session start` in herdr with them
    Then herdr starts claude with the options as given"""
    ready(shop, herdr=True)
    start(shop, herdr=True, options=OPTIONS)
    started = ["agent", "start", "dog-w8-p1", "--kind", "claude", "--pane", PANE, "--", *OPTIONS]
    assert [args for _, args in calls(shop) if args[:2] == ["agent", "start"]] == [started]


def test_start_without_herdr_gives_claude_the_options(shop: Bench):
    """Given options of claude's, one of them with a space in it
    When sessions runs `session start` outside herdr with them
    Then claude starts the background session with the options as given"""
    ready(shop, herdr=False)
    start(shop, herdr=False, options=OPTIONS)
    started = ["--bg", "--name", f"{SHOP} {BRANCH}", *OPTIONS, "--"]
    assert [args[:-1] for _, args in calls(shop) if args[0] == "--bg"] == [started]


def test_start_of_a_new_piece_where_claude_asks_a_question_first_leaves_no_record_of_it(
    shop: Bench,
):
    """Given a new piece that dog took to start here with its request, in a repository that Claude
    Code doesn't trust yet, so that herdr's agent stops at a question as it starts
    When sessions runs `session start` in herdr
    Then it exits 2 saying to have the question answered in the checkout and to take the piece
    again, having removed the piece's record on GitHub and kept its worktree, and no session of the
    piece runs"""
    ready(shop, herdr=True)
    shop.double.answer(
        "herdr agent start",
        "agent start, blocked at startup by Claude Code's question whether to trust the folder",
    )
    assert start(shop, herdr=True) == (
        2,
        "",
        (
            f"sessions: herdr didn't start the session of {SHOP} {BRANCH}: Claude Code asks a"
            " question as it starts, such as whether to trust the repository: have the user run"
            f" claude in {shop.checkout} once and answer it.{_TAKEN_BACK}"
        ),
    )
    assert os.path.isdir(herdr_worktree(shop, BRANCH))
    assert on_github(shop.github, RECORD) is None
    assert sessions(shop, True, "session", "check", SHOP, BRANCH, shop.checkout) == (0, "", "")


def test_start_with_herdr_where_claude_doesnt_come_up_gives_herdrs_words(shop: Bench):
    """Given a claude that doesn't come up in herdr's pane
    When sessions runs `session start` in herdr
    Then it exits 2 with herdr's words, having kept the worktree, and saying that dog's records no
    longer hold the piece here"""
    ready(shop, herdr=True)
    shop.double.answer("herdr agent start", "agent start, timed out as claude didn't come up")
    assert start(shop, herdr=True) == (
        2,
        "",
        (
            f"sessions: herdr didn't start the session of {SHOP} {BRANCH}: timed out waiting for"
            f" agent startup.{_TAKEN_BACK}"
        ),
    )
    assert os.path.isdir(herdr_worktree(shop, BRANCH))


def test_start_of_a_piece_going_on_where_claude_asks_a_question_first_leaves_it_on_no_computer(
    shop: Bench,
):
    """Given a piece that goes on where it stood, which dog took to start here with no request, in
    a repository that Claude Code doesn't trust yet
    When sessions runs `session start` outside herdr
    Then it exits 2 with Claude Code's words and what to do in the checkout, having kept the
    worktree, and the piece's record on GitHub names no computer"""
    ready(shop, herdr=False)
    shop.double.answer("claude --bg", "--bg, in a repository not yet trusted")
    code, printed, said = start(shop, herdr=False, request=None)
    assert (code, printed) == (2, "")
    assert said == (
        f"sessions: Claude Code didn't start the session of {SHOP} {BRANCH}: Workspace not"
        " trusted. Run `claude` in"
        " /home/kiyo/.claude/plugins/data/dog-ccpm/worktrees/lovaizu/shop/12-invoice-csv once"
        " and accept the trust prompt, then retry. Claude Code asks a question as it starts,"
        " such as whether to trust the repository: have the user run claude in"
        f" {shop.checkout} once and answer it.{_TAKEN_BACK}"
    )
    assert os.path.isdir(own_worktree(shop, BRANCH))
    assert on_github(shop.github, RECORD) == record_of(None)


def test_start_of_a_piece_whose_session_runs_here_is_refused(shop: Bench):
    """Given a session of lovaizu/shop 12-invoice-csv that runs on this computer
    When sessions runs `session start` for it again
    Then it exits 1 saying to stop it first, and starts nothing"""
    run_piece(shop, herdr=False)
    assert start(shop, herdr=False) == (
        1,
        "",
        (
            f"sessions: {SHOP} {BRANCH} has a session on this computer already: stop it by session"
            " stop first.\n"
        ),
    )
    assert shop.double.calls() == []


def test_start_of_a_piece_with_no_worktree_here_is_refused(shop: Bench):
    """Given a piece that dog took to start here, for which session ready made no worktree
    When sessions runs `session start` for it
    Then it exits 1 saying to make it by session ready first, having made none and started nothing,
    and the piece's record is as it was"""
    assert start(shop, herdr=False) == (
        1,
        "",
        (
            f"sessions: {SHOP} {BRANCH} has no worktree on this computer to start in: make it by"
            " session ready first.\n"
        ),
    )
    assert (shop.double.calls(), branches(shop)) == ([], ["main"])
    assert on_github(shop.github, RECORD) == record_of("desktop")


def test_start_where_github_cant_be_reached_starts_nothing(shop: Bench):
    """Given a piece's worktree that session ready made, and GitHub out of the network's reach since
    When sessions runs `session start`
    Then it exits 2 saying that the session starts from all that the piece pushed, and that dog's
    records no longer hold the piece here, and starts nothing"""
    ready(shop, herdr=False)
    os.rename(
        os.path.join(shop.github, f"{SHOP}.git"), os.path.join(shop.github, "shop-unreachable")
    )
    code, printed, said = start(shop, herdr=False)
    assert (code, printed) == (2, "")
    assert said.startswith(
        "sessions: GitHub can't be reached, and a piece's session starts from all that the piece"
        " pushed: "
    )
    assert said.endswith(_TAKEN_BACK)
    assert shop.double.calls() == []


def test_start_whose_record_cant_be_taken_back_says_that_dog_s_records_still_hold_it(
    shop: Bench,
):
    """Given a new piece that dog took to start here, in a repository that Claude Code doesn't
    trust yet, and the private repository out of the network's reach since the take
    When sessions runs `session start` outside herdr
    Then it exits 2 with Claude Code's words, saying that dog's records still hold the piece here
    where no session runs it, as GitHub can't be reached"""
    ready(shop, herdr=False)
    shop.double.answer("claude --bg", "--bg, in a repository not yet trusted")
    private = os.path.join(shop.github, "lovaizu", "double.git")
    os.rename(private, private + "-unreachable")
    code, printed, said = start(shop, herdr=False)
    assert (code, printed) == (2, "")
    assert said.startswith(f"sessions: Claude Code didn't start the session of {SHOP} {BRANCH}: ")
    assert (
        f" dog's records still hold {SHOP} {BRANCH} on this computer, where no session runs it, as"
        " taking it back failed: GitHub can't be reached, and only GitHub's record says whether"
        " another computer took the piece: "
    ) in said


@pytest.mark.parametrize(
    "given",
    [
        pytest.param("[]", id="a list, not an object"),
        pytest.param(json.dumps({"request": REQUEST}), id="no text"),
        pytest.param(json.dumps({"text": "  "}), id="an empty text"),
        pytest.param(json.dumps({"request": "", "text": "dog gives rn this."}), id="empty request"),
        pytest.param(json.dumps({"request": 12, "text": "dog gives rn this."}), id="a number"),
        pytest.param(json.dumps({"text": "dog gives rn this.", "said": "直して"}), id="a field"),
        pytest.param(
            json.dumps({"text": "dog gives rn this.", "options": "--model opus"}),
            id="options in one string",
        ),
        pytest.param(
            json.dumps({"text": "dog gives rn this.", "options": ["--max-turns", 9]}),
            id="an option that's a number",
        ),
    ],
)
def test_start_given_out_of_its_form_is_refused_and_starts_nothing(shop: Bench, given: str):
    """Given what the start takes out of its form: not an object, no text or an empty one, a
    request that's empty or not a string, options that aren't a list of strings, or a field that
    the form hasn't
    When sessions runs `session start` with it
    Then it exits 1 saying the form, having started nothing, and the piece's record is as it was"""
    argv = ("session", "start", SHOP, BRANCH, shop.checkout)
    assert sessions(shop, False, *argv, given=given) == (
        1,
        "",
        f"sessions: the start {_GIVEN_FORM}",
    )
    assert shop.double.calls() == []
    assert on_github(shop.github, RECORD) == record_of("desktop")


def test_start_given_what_isn_t_json_is_refused(shop: Bench):
    """Given the request as plain words, not JSON
    When sessions runs `session start` with it
    Then it exits 1 saying that the start isn't JSON, and its form"""
    argv = ("session", "start", SHOP, BRANCH, shop.checkout)
    code, printed, said = sessions(shop, False, *argv, given=REQUEST)
    assert (code, printed) == (1, "")
    assert said.startswith("sessions: the start isn't JSON: ")
    assert said.endswith(f". It {_GIVEN_FORM}")


def test_start_with_herdr_after_a_stop_goes_on_in_the_kept_worktree_brought_up_to_github(
    shop: Bench, tmp_path: Any
):
    """Given a piece whose worktree a stop kept in herdr's open workspace, and a commit that another
    computer pushed to its branch since
    When sessions runs `session start` for it with no request
    Then it exits 0 printing the kept worktree, which holds the pushed commit, having had herdr open
    it and started claude in the workspace's pane with rn's start and the piece's text"""
    worktree = stopped_piece(shop, herdr=True)
    before = len(calls(shop))
    pushed = pushed_elsewhere(shop, str(tmp_path))
    assert start(shop, herdr=True, request=None) == (0, worktree + "\n", "")
    assert calls(shop)[before:] == [
        (
            "herdr",
            ["worktree", "open", "--cwd", shop.checkout, "--path", worktree, "--no-focus"],
        ),
        ("herdr", ["agent", "start", "dog-w8-p1", "--kind", "claude", "--pane", PANE]),
        ("herdr", ["agent", "prompt", PANE, f"/rn:up\n\n{text(shop)}"]),
    ]
    assert git(worktree, "rev-parse", "HEAD") == pushed


def test_start_with_herdr_after_the_user_closed_the_kept_workspace_goes_on_in_one_herdr_reopens(
    shop: Bench,
):
    """Given a piece whose worktree a stop kept, whose workspace the user closed in herdr since
    When sessions runs `session start` for it with no request
    Then it exits 0 printing the kept worktree, with claude started in the pane of the workspace
    that herdr opened for it anew"""
    worktree = stopped_piece(shop, herdr=True)
    shop.double.answer(
        "herdr worktree open", "worktree open, of a worktree whose workspace the user closed"
    )
    assert start(shop, herdr=True, request=None) == (0, worktree + "\n", "")
    assert calls(shop)[-3:] == [
        (
            "herdr",
            ["worktree", "open", "--cwd", shop.checkout, "--path", worktree, "--no-focus"],
        ),
        ("herdr", ["agent", "start", "dog-w8-p1", "--kind", "claude", "--pane", PANE]),
        ("herdr", ["agent", "prompt", PANE, f"/rn:up\n\n{text(shop)}"]),
    ]


def test_start_without_herdr_after_a_stop_runs_a_background_session_in_the_kept_worktree(
    shop: Bench,
):
    """Given a piece whose worktree a stop kept in dog's data folder, where the user left a file
    that git ignores
    When sessions runs `session start` for it with no request, outside herdr
    Then it exits 0 printing the kept worktree, which still holds the file, where Claude Code runs
    a background session named after the piece, whose first word is rn's start, then the piece's
    text"""
    worktree = stopped_piece(shop, herdr=False)
    with open(os.path.join(shop.checkout, ".git", "info", "exclude"), "a", encoding="utf-8") as f:
        f.write(".env\n")
    with open(os.path.join(worktree, ".env"), "w", encoding="utf-8") as f:
        f.write("TOKEN=local\n")
    before = len(calls(shop))
    assert start(shop, herdr=False, request=None) == (0, worktree + "\n", "")
    assert calls(shop)[before:] == [
        ("claude", ["--bg", "--name", f"{SHOP} {BRANCH}", "--", f"/rn:up\n\n{text(shop)}"]),
        ("claude", ["agents", "--json", "--all"]),
    ]
    assert os.path.isfile(os.path.join(worktree, ".env"))


def test_start_in_a_kept_worktree_where_claude_asks_a_question_first_keeps_the_worktree(
    shop: Bench,
):
    """Given a piece whose worktree a stop kept, where herdr's agent stops at Claude Code's
    question as it starts
    When sessions runs `session start` for it, and again once the user answered the question and
    dog took the piece again
    Then the first exits 2 saying to have the question answered, having removed nothing, and the
    second exits 0 printing the same kept worktree"""
    worktree = stopped_piece(shop, herdr=True)
    shop.double.answer(
        "herdr agent start",
        "agent start, blocked at startup by Claude Code's question whether to trust the folder",
    )
    assert start(shop, herdr=True, request=None) == (
        2,
        "",
        (
            f"sessions: herdr didn't start the session of {SHOP} {BRANCH}: Claude Code asks a"
            " question as it starts, such as whether to trust the repository: have the user run"
            f" claude in {shop.checkout} once and answer it.{_TAKEN_BACK}"
        ),
    )
    assert calls(shop)[-1][1][:2] == ["agent", "start"]
    shop.double.answer("herdr agent start", "agent start")
    records(outside(shop, False), "piece", "take", SHOP, BRANCH)
    assert start(shop, herdr=True, request=None) == (0, worktree + "\n", "")


def test_start_with_herdr_of_a_kept_worktree_that_herdr_cant_open_gives_herdrs_words(
    shop: Bench,
):
    """Given a piece whose worktree a stop kept, which herdr doesn't find
    When sessions runs `session start` for it
    Then it exits 2 with herdr's words, saying that dog's records no longer hold the piece here,
    and starts nothing"""
    stopped_piece(shop, herdr=True)
    shop.double.answer("herdr worktree open", "worktree open, of a worktree that isn't there")
    assert start(shop, herdr=True, request=None) == (
        2,
        "",
        (
            f"sessions: herdr didn't start the session of {SHOP} {BRANCH}: worktree path not"
            f" found.{_TAKEN_BACK}"
        ),
    )
    assert calls(shop)[-1][1][:2] == ["worktree", "open"]


def test_a_subcommand_with_no_data_folder_is_refused(shop: Bench):
    """Given no CLAUDE_PLUGIN_DATA
    When sessions runs `session start`
    Then it exits 1 saying to run it with dog's data folder, and starts nothing"""
    argv = ["session", "start", SHOP, BRANCH, shop.checkout]
    assert main(argv, io.StringIO(REQUEST), Outside({}, "desktop.local", shop.github)) == (
        1,
        "",
        "sessions: CLAUDE_PLUGIN_DATA isn't set: run sessions with dog's data folder in it.\n",
    )
    assert shop.double.calls() == []


def test_start_naming_another_clone_than_ready_did_goes_on_with_the_one_it_names(
    shop: Bench, tmp_path: Any
):
    """Given a piece's worktree that session ready made, and the user's checkout cloned anew since
    When sessions runs `session start` in herdr naming the new clone
    Then it exits 0 printing the worktree, which herdr opened from the new clone"""
    ready(shop, herdr=True)
    anew = os.path.join(str(tmp_path), "anew")
    git(str(tmp_path), "clone", "--quiet", os.path.join(shop.github, f"{SHOP}.git"), anew)
    git(anew, "branch", BRANCH)
    before = len(calls(shop))
    argv = ("session", "start", SHOP, BRANCH, anew)
    started = sessions(shop, True, *argv, given=start_given(shop))
    assert started == (0, herdr_worktree(shop, BRANCH) + "\n", "")
    opened = calls(shop)[before][1]
    assert opened[:4] == ["worktree", "open", "--cwd", anew]
