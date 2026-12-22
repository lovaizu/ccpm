"""The unit cases of sessions' `session` subcommands, by which dog checks that a piece's session
can start here, readies its worktree with no session in it, starts it with rn's start and the
piece's text where the user has herdr and where they don't, gives the text again at each renewal
of its context, stops it once all it made lies on GitHub keeping its worktree, starts it again in
that worktree, and ends it with the parts that go."""

from __future__ import annotations

import io
import json
import os
from typing import Any, Callable

import pytest
from clock import Clock
from dog_files import TOP
from outside_double import PANE, SHORT_ID, WORKSPACE, record
from private_bench import (
    BRANCH,
    LATER,
    RECORD,
    SHOP,
    computer,
    on_github,
    record_of,
    records,
    unreachable,
)
from records.command import Outside
from sessions.command import main
from sessions_bench import (
    REQUEST,
    Bench,
    bench,
    calls,
    first_word,
    git,
    herdr_worktree,
    outside,
    own_worktree,
    ready,
    sessions,
    start,
    start_given,
    text,
)

STOP = "/rn:dn"
EXIT = "/exit"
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
# The record's own session ID, which the background session's entry in Claude Code's list gives.
SESSION_ID = "ae3a82bb-780c-474b-af11-072f7ddbf921"


@pytest.fixture
def shop(tmp_path: Any, monkeypatch: pytest.MonkeyPatch) -> Bench:
    return bench(str(tmp_path), monkeypatch)


class _Waits:
    """The clock of a case: each pause moves the time on by what it paused, and takes the case's
    next step, such as the session's push, after which the stop looks again."""

    def __init__(self, steps: list[Callable[[], None]]) -> None:
        self.now = 1797087113.0
        self.steps = steps
        self.paused: list[float] = []

    def clock(self) -> Clock:
        return Clock(lambda: self.now, self._pause)

    def _pause(self, seconds: float) -> None:
        self.paused.append(seconds)
        self.now += seconds
        if self.steps:
            self.steps.pop(0)()


def _pushed(worktree: str) -> Callable[[], None]:
    """The session's push of rn's records, as rn's stop makes it."""

    def push() -> None:
        git(worktree, "commit", "--quiet", "--allow-empty", "--message", "where the piece stands")
        git(worktree, "push", "--quiet", "origin", BRANCH)

    return push


def _stop(shop: Bench, herdr: bool, waits: _Waits) -> tuple[int, str, str]:
    return sessions(shop, herdr, "session", "stop", SHOP, BRANCH, clock=waits.clock())


def _kept(shop: Bench, herdr: bool, options: list[str] | None = None) -> str:
    """The piece's worktree that `session stop` kept, after its session pushed rn's records, with
    the piece taken here again, as /dog:dn and the next /dog:up leave it for `session start`."""
    start(shop, herdr, options=options)
    worktree = herdr_worktree(shop, BRANCH) if herdr else own_worktree(shop, BRANCH)
    _stop(shop, herdr, _Waits([_pushed(worktree)]))
    desktop = outside(shop, False)
    records(desktop, "piece", "stop", SHOP, BRANCH)
    records(desktop, "piece", "take", SHOP, BRANCH)
    return worktree


def _pushed_elsewhere(shop: Bench, folder: str) -> str:
    """A commit that another computer pushed to the piece's branch, as its HEAD there."""
    other = os.path.join(folder, "other")
    git(folder, "clone", "--quiet", "--branch", BRANCH, shop.github + f"/{SHOP}.git", other)
    git(other, "commit", "--quiet", "--allow-empty", "--message", "made on the laptop")
    git(other, "push", "--quiet", "origin", BRANCH)
    return git(other, "rev-parse", "HEAD")


def _hook(cwd: str) -> str:
    """Claude Code's input of SessionStart at a clear, as recorded, in the case's folder."""
    return json.dumps({**record("claude")["hook inputs"]["SessionStart"], "cwd": cwd})


def test_check_of_a_piece_that_can_start_here_exits_0(shop: Bench):
    """Given the user's checkout of lovaizu/shop, and no session of the piece here
    When sessions runs `session check` for lovaizu/shop 12-invoice-csv with the checkout
    Then it exits 0 saying nothing, having started nothing"""
    assert sessions(shop, False, "session", "check", SHOP, BRANCH, shop.checkout) == (0, "", "")
    assert shop.double.calls() == []


def test_check_of_a_piece_whose_session_runs_here_is_refused(shop: Bench):
    """Given a session of lovaizu/shop 12-invoice-csv that runs on this computer
    When sessions runs `session check` for it
    Then it exits 1 saying to stop it first"""
    start(shop, herdr=False)
    assert sessions(shop, False, "session", "check", SHOP, BRANCH, shop.checkout) == (
        1,
        "",
        (
            f"sessions: {SHOP} {BRANCH} has a session on this computer already: stop it by session"
            " stop first.\n"
        ),
    )


def test_check_of_a_folder_that_isnt_there_is_refused(shop: Bench, tmp_path: Any):
    """Given a path where no folder is
    When sessions runs `session check` naming it
    Then it exits 1 saying that no folder is there, and to name the user's checkout"""
    folder = os.path.join(str(tmp_path), "nowhere")
    assert sessions(shop, False, "session", "check", SHOP, BRANCH, folder) == (
        1,
        "",
        (
            f"sessions: {folder} isn't a checkout of {SHOP} from GitHub: no such folder. Name the"
            f" folder where the user cloned {SHOP} on this computer.\n"
        ),
    )


def test_check_of_a_folder_that_isnt_a_checkout_of_the_repository_is_refused(
    shop: Bench, tmp_path: Any
):
    """Given a folder that isn't a checkout of lovaizu/shop
    When sessions runs `session check` naming it
    Then it exits 1 with git's words, saying to name the user's checkout"""
    folder = os.path.join(str(tmp_path), "elsewhere")
    os.makedirs(folder)
    code, printed, said = sessions(shop, False, "session", "check", SHOP, BRANCH, folder)
    assert (code, printed) == (1, "")
    assert said.startswith(f"sessions: {folder} isn't a checkout of {SHOP} from GitHub: ")
    assert said.endswith(f". Name the folder where the user cloned {SHOP} on this computer.\n")


def _ready(shop: Bench, herdr: bool, branch: str = BRANCH) -> tuple[int, str, str]:
    return sessions(shop, herdr, "session", "ready", SHOP, branch, shop.checkout)


def test_ready_with_herdr_makes_herdrs_worktree_where_start_then_runs_claude(shop: Bench):
    """Given dog's conversation in herdr, the user's checkout of lovaizu/shop, and no branch
    12-invoice-csv yet
    When sessions runs `session ready` for lovaizu/shop 12-invoice-csv, then `session start`
    Then ready exits 0 printing herdr's worktree, made on a new branch from GitHub's main with no
    agent in it, and start exits 0 printing the same worktree, having had herdr open it and
    started claude in its pane with rn's start, the request, and the piece's text"""
    worktree = herdr_worktree(shop, BRANCH)
    assert _ready(shop, herdr=True) == (0, worktree + "\n", "")
    assert calls(shop) == [
        ("herdr", ["worktree", "create", "--cwd", shop.checkout, "--branch", BRANCH, "--no-focus"]),
    ]
    assert git(worktree, "rev-parse", "HEAD") == git(shop.checkout, "rev-parse", "origin/main")
    assert start(shop, herdr=True) == (0, worktree + "\n", "")
    assert calls(shop)[1:] == [
        (
            "herdr",
            ["worktree", "open", "--cwd", shop.checkout, "--path", worktree, "--no-focus"],
        ),
        ("herdr", ["agent", "start", "dog-w8-p1", "--kind", "claude", "--pane", PANE]),
        ("herdr", ["agent", "prompt", PANE, first_word(shop)]),
    ]


def test_ready_without_herdr_makes_a_worktree_in_dogs_data_folder_where_start_then_runs(
    shop: Bench,
):
    """Given dog's conversation outside herdr, and the user's checkout of lovaizu/shop
    When sessions runs `session ready` for lovaizu/shop 12-invoice-csv, a file is put in the
    worktree as a setup would, and sessions runs `session start`
    Then ready exits 0 printing the worktree that it made in dog's data folder on the piece's
    branch, having run no claude, and start exits 0 printing the same worktree, which still holds
    the file, where Claude Code runs the piece's background session"""
    worktree = own_worktree(shop, BRANCH)
    assert _ready(shop, herdr=False) == (0, worktree + "\n", "")
    assert shop.double.calls() == []
    assert git(worktree, "branch", "--show-current") == BRANCH
    with open(os.path.join(worktree, "set-up"), "w", encoding="utf-8") as f:
        f.write("done\n")
    assert start(shop, herdr=False) == (0, worktree + "\n", "")
    assert calls(shop)[0] == (
        "claude",
        ["--bg", "--name", f"{SHOP} {BRANCH}", "--", first_word(shop)],
    )
    assert os.path.isfile(os.path.join(worktree, "set-up"))


def test_ready_of_a_piece_no_record_holds_makes_its_worktree_and_leaves_the_records_as_they_were(
    shop: Bench,
):
    """Given lovaizu/shop 13-refunds, which no record holds, as before dog takes a new piece
    When sessions runs `session ready` for it
    Then it exits 0 printing its worktree, and the private repository holds no record of it"""
    before = git(os.path.join(shop.github, "lovaizu", "double.git"), "rev-parse", "HEAD")
    assert _ready(shop, False, "13-refunds") == (0, own_worktree(shop, "13-refunds") + "\n", "")
    assert git(os.path.join(shop.github, "lovaizu", "double.git"), "rev-parse", "HEAD") == before


def test_ready_of_a_kept_worktree_brings_it_up_to_github_and_makes_none(shop: Bench, tmp_path: Any):
    """Given a piece whose worktree a stop kept, and a commit that another computer pushed to its
    branch since
    When sessions runs `session ready` for it
    Then it exits 0 printing the kept worktree, which holds the pushed commit, having run no herdr
    and no claude"""
    worktree = _kept(shop, herdr=True)
    before = len(calls(shop))
    pushed = _pushed_elsewhere(shop, str(tmp_path))
    assert _ready(shop, herdr=True) == (0, worktree + "\n", "")
    assert len(calls(shop)) == before
    assert git(worktree, "rev-parse", "HEAD") == pushed


def _held_before_dog(shop: Bench, folder: str) -> str:
    """A worktree of the checkout that holds the piece's branch, as GitHub holds it, which the
    user or a tool made before dog, so that no record of dog's keeps it."""
    git(shop.checkout, "branch", BRANCH)
    git(shop.checkout, "push", "--quiet", "origin", BRANCH)
    worktree = os.path.join(folder, "made-before-dog")
    git(shop.checkout, "worktree", "add", "--quiet", worktree, BRANCH)
    return worktree


def test_ready_with_herdr_of_a_branch_another_worktree_holds_opens_it_brought_up_to_github(
    shop: Bench, tmp_path: Any
):
    """Given dog's conversation in herdr, a worktree of the checkout made before dog that holds
    12-invoice-csv, and a commit that another computer pushed to the branch since
    When sessions runs `session ready` for lovaizu/shop 12-invoice-csv, then `session start`
    Then ready exits 0 printing that worktree, which holds the pushed commit, having had herdr open
    it, and start exits 0 printing the same worktree, with claude started in its pane"""
    worktree = _held_before_dog(shop, str(tmp_path))
    pushed = _pushed_elsewhere(shop, str(tmp_path))
    assert _ready(shop, herdr=True) == (0, worktree + "\n", "")
    assert calls(shop) == [
        (
            "herdr",
            ["worktree", "open", "--cwd", shop.checkout, "--path", worktree, "--no-focus"],
        ),
    ]
    assert git(worktree, "rev-parse", "HEAD") == pushed
    assert start(shop, herdr=True) == (0, worktree + "\n", "")
    assert calls(shop)[1:] == [
        (
            "herdr",
            ["worktree", "open", "--cwd", shop.checkout, "--path", worktree, "--no-focus"],
        ),
        ("herdr", ["agent", "start", "dog-w8-p1", "--kind", "claude", "--pane", PANE]),
        ("herdr", ["agent", "prompt", PANE, first_word(shop)]),
    ]


def test_ready_without_herdr_of_a_branch_another_worktree_holds_uses_it_brought_up_to_github(
    shop: Bench, tmp_path: Any
):
    """Given dog's conversation outside herdr, a worktree of the checkout made before dog that
    holds 12-invoice-csv, and a commit that another computer pushed to the branch since
    When sessions runs `session ready` for lovaizu/shop 12-invoice-csv
    Then it exits 0 printing that worktree, which holds the pushed commit, having run no herdr and
    no claude, and made no worktree in dog's data folder"""
    worktree = _held_before_dog(shop, str(tmp_path))
    pushed = _pushed_elsewhere(shop, str(tmp_path))
    assert _ready(shop, herdr=False) == (0, worktree + "\n", "")
    assert shop.double.calls() == []
    assert git(worktree, "rev-parse", "HEAD") == pushed
    assert not os.path.exists(own_worktree(shop, BRANCH))


def test_ready_of_a_branch_another_worktree_holds_with_commits_github_lacks_gives_gits_words(
    shop: Bench, tmp_path: Any
):
    """Given a worktree of the checkout made before dog that holds 12-invoice-csv with a commit
    GitHub lacks, and another commit that another computer pushed to the branch since
    When sessions runs `session ready` for it
    Then it exits 2 with git's words on the merge in that worktree, whose commit stays as it was"""
    worktree = _held_before_dog(shop, str(tmp_path))
    git(worktree, "commit", "--quiet", "--allow-empty", "--message", "not pushed")
    made = git(worktree, "rev-parse", "HEAD")
    _pushed_elsewhere(shop, str(tmp_path))
    code, printed, said = _ready(shop, herdr=False)
    assert (code, printed) == (2, "")
    assert said.startswith(
        f"sessions: git merge --quiet --ff-only origin/{BRANCH} in {worktree} failed: "
    )
    assert git(worktree, "rev-parse", "HEAD") == made


def test_ready_with_herdr_of_a_branch_another_worktree_holds_that_herdr_cant_open_gives_its_words(
    shop: Bench, tmp_path: Any
):
    """Given dog's conversation in herdr, and a worktree of the checkout made before dog that
    holds 12-invoice-csv, which herdr doesn't open
    When sessions runs `session ready` for it
    Then it exits 2 with herdr's words, and dog's records keep no worktree of it, so that start
    makes none"""
    worktree = _held_before_dog(shop, str(tmp_path))
    shop.double.answer("herdr worktree open", "worktree open, of a worktree that isn't there")
    assert _ready(shop, herdr=True) == (
        2,
        "",
        (
            f"sessions: herdr didn't open the worktree {worktree} that holds the branch of"
            f" {SHOP} {BRANCH}: worktree path not found.\n"
        ),
    )


def test_ready_of_a_piece_whose_session_runs_here_is_refused(shop: Bench):
    """Given a session of lovaizu/shop 12-invoice-csv that runs on this computer
    When sessions runs `session ready` for it
    Then it exits 1 saying to stop it first, and runs nothing"""
    start(shop, herdr=False)
    before = len(shop.double.calls())
    assert _ready(shop, herdr=False) == (
        1,
        "",
        (
            f"sessions: {SHOP} {BRANCH} has a session on this computer already: stop it by session"
            " stop first.\n"
        ),
    )
    assert len(shop.double.calls()) == before


def test_ready_where_github_cant_be_reached_makes_nothing(shop: Bench):
    """Given GitHub out of the network's reach
    When sessions runs `session ready`
    Then it exits 2 saying that the session starts from all that the piece pushed, and makes no
    worktree"""
    os.rename(
        os.path.join(shop.github, f"{SHOP}.git"), os.path.join(shop.github, "shop-unreachable")
    )
    code, printed, said = _ready(shop, herdr=False)
    assert (code, printed) == (2, "")
    assert said.startswith(
        "sessions: GitHub can't be reached, and a piece's session starts from all that the piece"
        " pushed: "
    )
    assert not os.path.exists(own_worktree(shop, BRANCH))


def test_start_with_herdr_runs_claude_in_herdrs_worktree_with_rn_s_start_and_the_piece_s_text(
    shop: Bench,
):
    """Given dog's conversation in herdr, the user's checkout of lovaizu/shop, no branch
    12-invoice-csv yet, and the piece's text as records gives it
    When sessions runs `session start` for lovaizu/shop 12-invoice-csv with the request
    Then it exits 0 printing herdr's worktree, made on a new branch from GitHub's main, with claude
    started in its pane and given rn's start with the request, then the piece's text"""
    worktree = herdr_worktree(shop, BRANCH)
    assert start(shop, herdr=True) == (0, worktree + "\n", "")
    assert calls(shop) == [
        ("herdr", ["worktree", "create", "--cwd", shop.checkout, "--branch", BRANCH, "--no-focus"]),
        ("herdr", ["agent", "start", "dog-w8-p1", "--kind", "claude", "--pane", PANE]),
        ("herdr", ["agent", "prompt", PANE, first_word(shop)]),
    ]
    assert git(worktree, "rev-parse", "HEAD") == git(shop.checkout, "rev-parse", "origin/main")


def test_start_without_herdr_runs_a_background_session_in_a_worktree_in_dogs_data_folder(
    shop: Bench,
):
    """Given dog's conversation outside herdr, and the user's checkout of lovaizu/shop
    When sessions runs `session start` for lovaizu/shop 12-invoice-csv with the request
    Then it exits 0 printing the worktree that it made in dog's data folder, where Claude Code
    runs a background session named after the piece, whose first word is rn's start with the
    request, then the piece's text"""
    worktree = own_worktree(shop, BRANCH)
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
    assert git(worktree, "branch", "--show-current") == BRANCH


def test_start_with_no_request_gives_rn_s_start_alone_with_the_piece_s_text(shop: Bench):
    """Given a piece that /dog:dn stopped, which rn goes on with from the records on its branch
    When sessions runs `session start` for it with its text and no request
    Then the session's first word is rn's start alone, then the piece's text"""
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


def test_start_again_after_claude_asked_its_question_goes_on_with_the_branch_it_made(
    shop: Bench,
):
    """Given a start that Claude Code's question stopped, which left the new branch 12-invoice-csv
    in the checkout alone, and a commit on GitHub's main since
    When the user answered the question, dog takes the piece again, and sessions runs
    `session start` again
    Then it exits 0, and the worktree holds the branch where the first start made it"""
    shop.double.answer("claude --bg", "--bg, in a repository not yet trusted")
    start(shop, herdr=False)
    made = git(shop.checkout, "rev-parse", BRANCH)
    git(shop.checkout, "commit", "--quiet", "--allow-empty", "--message", "later")
    git(shop.checkout, "push", "--quiet", "origin", "main")
    shop.double.answer("claude --bg", "--bg")
    records(outside(shop, False), "piece", "take", SHOP, BRANCH)
    assert start(shop, herdr=False)[0] == 0
    assert git(own_worktree(shop, BRANCH), "rev-parse", "HEAD") == made


def test_start_of_a_branch_whose_commits_here_github_lacks_gives_gits_words(
    shop: Bench, tmp_path: Any
):
    """Given a branch 12-invoice-csv on GitHub, and one in the checkout that holds a commit GitHub
    lacks
    When sessions runs `session start` for it
    Then it exits 2 with git's words, saying that dog's records no longer hold the piece here, and
    starts nothing"""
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
    assert said.endswith(_TAKEN_BACK)
    assert shop.double.calls() == []


def test_start_loads_dog_by_its_folder_where_dog_runs_from_its_folder(shop: Bench):
    """Given dog's conversation that loads dog by --plugin-dir, whose data folder is dog-inline
    When sessions runs `session start` outside herdr
    Then claude starts the background session with --plugin-dir naming dog's folder"""
    inline = outside(shop, False)
    inline = inline._replace(
        environ={"CLAUDE_PLUGIN_DATA": os.path.join(os.path.dirname(shop.data), "dog-inline")}
    )
    ready(inline)
    given = json.dumps({"request": REQUEST, "text": "dog gives rn this."})
    main(["session", "start", SHOP, BRANCH, shop.checkout], io.StringIO(given), inline)
    dog = os.path.join(TOP, "plugins", "dog")
    assert calls(shop)[0][1][:5] == ["--bg", "--name", f"{SHOP} {BRANCH}", "--plugin-dir", dog]


def test_start_with_herdr_gives_claude_the_options_at_a_new_start_and_in_a_kept_worktree(
    shop: Bench,
):
    """Given options of claude's, one of them with a space in it
    When sessions runs `session start` in herdr with them, for a new piece and again in the
    worktree that a stop kept
    Then herdr starts claude with the options as given, each time"""
    _kept(shop, herdr=True, options=OPTIONS)
    start(shop, herdr=True, request=None, options=OPTIONS)
    started = ["agent", "start", "dog-w8-p1", "--kind", "claude", "--pane", PANE, "--", *OPTIONS]
    assert [args for _, args in calls(shop) if args[:2] == ["agent", "start"]] == [started] * 2


def test_start_without_herdr_gives_claude_the_options_at_a_new_start_and_in_a_kept_worktree(
    shop: Bench,
):
    """Given options of claude's, one of them with a space in it
    When sessions runs `session start` outside herdr with them, for a new piece and again in the
    worktree that a stop kept
    Then claude starts the background session with the options as given, each time"""
    _kept(shop, herdr=False, options=OPTIONS)
    start(shop, herdr=False, request=None, options=OPTIONS)
    started = ["--bg", "--name", f"{SHOP} {BRANCH}", *OPTIONS, "--"]
    assert [args[:-1] for _, args in calls(shop) if args[0] == "--bg"] == [started] * 2


def test_start_of_a_new_piece_where_claude_asks_a_question_first_leaves_no_record_of_it(
    shop: Bench,
):
    """Given a new piece that dog took to start here with its request, in a repository that Claude
    Code doesn't trust yet, so that herdr's agent stops at a question as it starts
    When sessions runs `session start` in herdr
    Then it exits 2 saying to have the question answered in the checkout and to take the piece
    again, having removed herdr's worktree and the piece's record on GitHub, and no session of the
    piece runs"""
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
    assert calls(shop)[-1] == ("herdr", ["worktree", "remove", "--workspace", WORKSPACE])
    assert not os.path.exists(herdr_worktree(shop, BRANCH))
    assert on_github(shop.github, RECORD) is None
    assert sessions(shop, True, "session", "check", SHOP, BRANCH, shop.checkout) == (0, "", "")


def test_start_with_herdr_where_claude_doesnt_come_up_gives_herdrs_words(shop: Bench):
    """Given a claude that doesn't come up in herdr's pane
    When sessions runs `session start` in herdr
    Then it exits 2 with herdr's words, having removed herdr's worktree, and saying that dog's
    records no longer hold the piece here"""
    shop.double.answer("herdr agent start", "agent start, timed out as claude didn't come up")
    assert start(shop, herdr=True) == (
        2,
        "",
        (
            f"sessions: herdr didn't start the session of {SHOP} {BRANCH}: timed out waiting for"
            f" agent startup.{_TAKEN_BACK}"
        ),
    )
    assert not os.path.exists(herdr_worktree(shop, BRANCH))


def test_start_of_a_piece_going_on_where_claude_asks_a_question_first_leaves_it_on_no_computer(
    shop: Bench,
):
    """Given a piece that goes on where it stood, which dog took to start here with no request, in
    a repository that Claude Code doesn't trust yet
    When sessions runs `session start` outside herdr
    Then it exits 2 with Claude Code's words and what to do in the checkout, having removed the
    worktree that it made, and the piece's record on GitHub names no computer"""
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
    assert not os.path.exists(own_worktree(shop, BRANCH))
    assert on_github(shop.github, RECORD) == record_of(None)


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


def test_start_where_github_cant_be_reached_starts_nothing(shop: Bench):
    """Given GitHub out of the network's reach
    When sessions runs `session start`
    Then it exits 2 saying that the session starts from all that the piece pushed, and that dog's
    records no longer hold the piece here, and starts nothing"""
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


def test_stop_with_herdr_gives_rn_s_stop_and_ends_claude_keeping_the_workspace_once_it_pushed(
    shop: Bench,
):
    """Given a session that herdr runs, with nothing made since its start
    When sessions runs `session stop`, and the session pushes rn's records after the stop
    Then it exits 0, having given rn's stop as the user's word, looked again five seconds later,
    and ended Claude Code by its /exit, with herdr's workspace and its worktree kept, and no
    session of the piece runs"""
    start(shop, herdr=True)
    worktree = herdr_worktree(shop, BRANCH)
    waits = _Waits([_pushed(worktree)])
    assert _stop(shop, True, waits) == (0, "", "")
    assert calls(shop)[3:] == [
        ("herdr", ["agent", "prompt", PANE, STOP]),
        ("herdr", ["agent", "prompt", PANE, EXIT]),
    ]
    assert waits.paused == [5.0]
    assert git(worktree, "branch", "--show-current") == BRANCH
    assert sessions(shop, True, "session", "check", SHOP, BRANCH, shop.checkout) == (0, "", "")


def test_stop_without_herdr_wakes_the_session_with_rn_s_stop_and_removes_it_once_it_pushed(
    shop: Bench,
):
    """Given a background session whose turn has ended
    When sessions runs `session stop`, and the session pushes rn's records after the stop
    Then it exits 0, having stopped the session and woken it with rn's stop, then stopped and
    removed it, with its worktree kept"""
    start(shop, herdr=False)
    worktree = own_worktree(shop, BRANCH)
    assert _stop(shop, False, _Waits([_pushed(worktree)])) == (0, "", "")
    assert calls(shop)[2:] == [
        ("claude", ["agents", "--json", "--all"]),
        ("claude", ["stop", SHORT_ID]),
        ("claude", ["--resume", SESSION_ID, "--bg", "--", STOP]),
        ("claude", ["agents", "--json", "--all"]),
        ("claude", ["stop", SHORT_ID]),
        ("claude", ["rm", SHORT_ID]),
    ]
    assert git(worktree, "branch", "--show-current") == BRANCH


def test_stop_without_herdr_of_a_session_in_a_turn_gives_rn_s_stop_once_the_turn_ends(
    shop: Bench,
):
    """Given a background session in a turn, which ends five seconds later
    When sessions runs `session stop`, and the session pushes rn's records after the stop
    Then it exits 0, having woken the session with rn's stop only once its turn ended"""
    start(shop, herdr=False)
    shop.double.answer("claude agents", "agents --json --all, while the turn runs")

    def turn_ends() -> None:
        shop.double.answer("claude agents", "agents --json --all, once the turn ended")

    worktree = own_worktree(shop, BRANCH)
    assert _stop(shop, False, _Waits([turn_ends, _pushed(worktree)])) == (0, "", "")
    assert calls(shop)[2:6] == [
        ("claude", ["agents", "--json", "--all"]),
        ("claude", ["agents", "--json", "--all"]),
        ("claude", ["stop", SHORT_ID]),
        ("claude", ["--resume", SESSION_ID, "--bg", "--", STOP]),
    ]


def test_stop_without_herdr_of_a_session_whose_turn_outlasts_ten_minutes_is_refused(shop: Bench):
    """Given a background session in a turn that runs on
    When sessions runs `session stop`
    Then it exits 1 after ten minutes saying to stop it again once the turn ends, having given no
    word, and the worktree stays"""
    start(shop, herdr=False)
    shop.double.answer("claude agents", "agents --json --all, while the turn runs")
    waits = _Waits([])
    assert _stop(shop, False, waits) == (
        1,
        "",
        (
            f"sessions: the session of {SHOP} {BRANCH} is in a turn, which a stop would cut short:"
            " stop it again once the turn ends.\n"
        ),
    )
    assert (sum(waits.paused), calls(shop)[-1]) == (
        600.0,
        ("claude", ["agents", "--json", "--all"]),
    )
    assert os.path.isdir(own_worktree(shop, BRANCH))


def test_stop_where_no_push_comes_in_ten_minutes_is_refused_leaving_the_session(shop: Bench):
    """Given a session that herdr runs, which pushes nothing after rn's stop
    When sessions runs `session stop`
    Then it exits 1 after ten minutes saying that no push came since rn's stop, and the worktree
    and the session stay"""
    start(shop, herdr=True)
    waits = _Waits([])
    assert _stop(shop, True, waits) == (
        1,
        "",
        (
            f"sessions: {SHOP} {BRANCH} isn't whole on GitHub ten minutes after rn's stop, as no"
            " push of its branch came since rn's stop, so its session goes on: have the user see"
            " to it there, then stop it again.\n"
        ),
    )
    assert (sum(waits.paused), len(waits.paused)) == (600.0, 120)
    assert os.path.isdir(herdr_worktree(shop, BRANCH))
    assert sessions(shop, True, "session", "check", SHOP, BRANCH, shop.checkout)[0] == 1


def test_stop_of_a_piece_with_changes_not_committed_is_refused_leaving_it_running(shop: Bench):
    """Given a session that pushed rn's records and left a change not committed in its worktree
    When sessions runs `session stop`
    Then it exits 1 after ten minutes saying that the worktree holds changes not committed, and the
    worktree stays"""
    start(shop, herdr=True)
    worktree = herdr_worktree(shop, BRANCH)

    def push_and_leave_a_change() -> None:
        _pushed(worktree)()
        with open(os.path.join(worktree, "invoice.py"), "w", encoding="utf-8") as f:
            f.write("print('invoice')\n")

    assert _stop(shop, True, _Waits([push_and_leave_a_change])) == (
        1,
        "",
        (
            f"sessions: {SHOP} {BRANCH} isn't whole on GitHub ten minutes after rn's stop, as"
            f" {worktree} holds changes not committed, so its session goes on: have the user see"
            " to it there, then stop it again.\n"
        ),
    )
    assert os.path.isdir(worktree)


def test_stop_of_a_piece_with_commits_not_on_github_names_how_many(shop: Bench):
    """Given a session whose branch holds two commits that it didn't push, and that pushes nothing
    after rn's stop
    When sessions runs `session stop`
    Then it exits 1 saying how many commits aren't on GitHub"""
    start(shop, herdr=True)
    worktree = herdr_worktree(shop, BRANCH)
    for message in ("one", "two"):
        git(worktree, "commit", "--quiet", "--allow-empty", "--message", message)
    assert _stop(shop, True, _Waits([]))[2] == (
        f"sessions: {SHOP} {BRANCH} isn't whole on GitHub ten minutes after rn's stop, as"
        f" {worktree} holds 2 commits not on GitHub, so its session goes on: have the user see to"
        " it there, then stop it again.\n"
    )


def test_stop_with_herdr_where_the_agent_waits_at_a_question_gives_herdrs_words(shop: Bench):
    """Given a session that herdr runs, waiting at a question of Claude Code's interface
    When sessions runs `session stop`
    Then it exits 2 with herdr's words, and the worktree stays"""
    start(shop, herdr=True)
    shop.double.answer(
        "herdr agent prompt", "agent prompt, while the agent waits at a question of its interface"
    )
    assert _stop(shop, True, _Waits([])) == (
        2,
        "",
        (
            f"sessions: herdr didn't give the word to the session of {SHOP} {BRANCH}, in its"
            f" workspace {BRANCH}: agent w8:p1 is blocked and requires interactive input\n"
        ),
    )
    assert os.path.isdir(herdr_worktree(shop, BRANCH))


def test_stop_without_herdr_of_a_session_deleted_in_agent_view_keeps_its_worktree(shop: Bench):
    """Given a background session that the user deleted in Claude Code's agent view, which left
    nothing unpushed
    When sessions runs `session stop`
    Then it exits 0 at once, having given no word and stopped nothing, with the worktree kept"""
    start(shop, herdr=False)
    shop.double.answer("claude agents", "agents --json --all, with no background session")
    assert sessions(shop, False, "session", "stop", SHOP, BRANCH) == (0, "", "")
    assert calls(shop)[2:] == [
        ("claude", ["agents", "--json", "--all"]),
        ("claude", ["agents", "--json", "--all"]),
    ]
    assert os.path.isdir(own_worktree(shop, BRANCH))


def test_stop_without_herdr_where_claude_cant_stop_the_session_gives_claudes_words(shop: Bench):
    """Given a background session that Claude Code lists, and that it no longer finds to stop, as
    where the user deleted it in agent view at that moment
    When sessions runs `session stop`
    Then it exits 2 with claude's words, leaving the worktree"""
    start(shop, herdr=False)
    shop.double.answer("claude stop", "stop, of a session that isn't there")
    assert _stop(shop, False, _Waits([])) == (
        2,
        "",
        (
            f"sessions: claude stop failed for the session of {SHOP} {BRANCH}: No session"
            f" matching '{SHORT_ID}'. Run 'claude agents' to list running sessions.\n"
        ),
    )
    assert os.path.exists(own_worktree(shop, BRANCH))


def test_stop_without_herdr_where_claude_starts_a_copy_removes_it_and_says_to_stop_again(
    shop: Bench,
):
    """Given a background session still ending its turn as it's woken, so that Claude Code starts
    a copy of it
    When sessions runs `session stop`
    Then it exits 2 saying to stop it again, with Claude Code's words, having stopped and removed
    the copy, and the worktree stays"""
    start(shop, herdr=False)
    shop.double.answer("claude --resume", "--resume --bg, while the session still runs")
    assert _stop(shop, False, _Waits([])) == (
        2,
        "",
        (
            f"sessions: the session of {SHOP} {BRANCH} was still ending its turn, so Claude Code"
            " started a copy of it, which sessions removed: stop the session again. Claude Code"
            " said: note: session ae3a82bb is already running in the background, so this started a"
            " copy as afadc0dd. `claude attach ae3a82bb` opens the original.\n"
        ),
    )
    assert calls(shop)[-2:] == [("claude", ["stop", "afadc0dd"]), ("claude", ["rm", "afadc0dd"])]
    assert os.path.exists(own_worktree(shop, BRANCH))


def test_stop_of_a_piece_with_no_session_here_is_refused(shop: Bench):
    """Given no session of lovaizu/shop 12-invoice-csv on this computer
    When sessions runs `session stop` for it
    Then it exits 1 saying to start it first"""
    assert sessions(shop, True, "session", "stop", SHOP, BRANCH) == (
        1,
        "",
        (
            f"sessions: no session of {SHOP} {BRANCH} runs on this computer: start it by session"
            " start.\n"
        ),
    )


def test_start_with_herdr_after_a_stop_goes_on_in_the_kept_worktree_brought_up_to_github(
    shop: Bench, tmp_path: Any
):
    """Given a piece whose worktree a stop kept in herdr's open workspace, and a commit that another
    computer pushed to its branch since
    When sessions runs `session start` for it with no request
    Then it exits 0 printing the kept worktree, which holds the pushed commit, having had herdr open
    it and started claude in the workspace's pane with rn's start and the piece's text"""
    worktree = _kept(shop, herdr=True)
    before = len(calls(shop))
    pushed = _pushed_elsewhere(shop, str(tmp_path))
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
    worktree = _kept(shop, herdr=True)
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
    worktree = _kept(shop, herdr=False)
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
    worktree = _kept(shop, herdr=True)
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
    _kept(shop, herdr=True)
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


def test_renew_in_a_piece_s_session_gives_the_piece_s_text_as_context(shop: Bench):
    """Given a piece's session that herdr runs, whose context Claude Code cleared
    When the knowledge hook runs `session renew` with Claude Code's input of SessionStart, from a
    folder in the session's worktree
    Then it exits 0 printing Claude Code's form of a hook's answer that adds the piece's text to
    the session's context"""
    start(shop, herdr=True)
    folder = os.path.join(herdr_worktree(shop, BRANCH), "docs")
    os.makedirs(folder)
    renewed = {"hookEventName": "SessionStart", "additionalContext": text(shop)}
    assert sessions(shop, True, "session", "renew", given=_hook(folder)) == (
        0,
        json.dumps({"hookSpecificOutput": renewed}) + "\n",
        "",
    )


def test_renew_gives_what_another_computer_kept_since_the_session_started(shop: Bench):
    """Given a piece's session that herdr runs on the desktop, and a laptop where the user kept
    other values since the session started
    When the knowledge hook runs `session renew` in the session
    Then it exits 0 giving the piece's text with the values that the laptop kept"""
    start(shop, herdr=True)
    started = text(shop)
    laptop = computer(shop.github, shop.folder, "laptop")
    records(laptop, "knowledge", "keep", given=LATER)
    renewed = {
        "hookEventName": "SessionStart",
        "additionalContext": started.replace("- 推測せず事実ベースで判断する\n", ""),
    }
    hook = _hook(herdr_worktree(shop, BRANCH))
    assert sessions(shop, True, "session", "renew", given=hook) == (
        0,
        json.dumps({"hookSpecificOutput": renewed}) + "\n",
        "",
    )


def test_renew_out_of_github_s_reach_gives_the_text_that_the_clone_holds(shop: Bench):
    """Given a piece's session that herdr runs, and GitHub out of the computer's reach
    When the knowledge hook runs `session renew` in the session
    Then it exits 0 giving the piece's text as the clone holds it, so that the session goes on"""
    start(shop, herdr=True)
    renewed = {"hookEventName": "SessionStart", "additionalContext": text(shop)}
    with unreachable(shop.github):
        renewal = sessions(
            shop, True, "session", "renew", given=_hook(herdr_worktree(shop, BRANCH))
        )
    assert renewal == (0, json.dumps({"hookSpecificOutput": renewed}) + "\n", "")


def test_renew_in_a_session_of_no_piece_adds_nothing(shop: Bench, tmp_path: Any):
    """Given a piece's session that herdr runs, and a conversation in another folder, such as dog's
    own
    When the knowledge hook runs `session renew` there
    Then it exits 0 printing nothing, so that the conversation goes on as it was"""
    start(shop, herdr=True)
    assert sessions(shop, True, "session", "renew", given=_hook(str(tmp_path))) == (0, "", "")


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


def _end(shop: Bench, herdr: bool, *parts: str) -> tuple[int, str, str]:
    return sessions(shop, herdr, "session", "end", SHOP, BRANCH, shop.checkout, *parts)


def _branches(shop: Bench) -> list[str]:
    return git(shop.checkout, "branch", "--format=%(refname:short)").split("\n")


def test_end_at_a_merge_with_herdr_removes_the_workspace_and_the_branch_without_rn_s_stop(
    shop: Bench,
):
    """Given a session that herdr runs, whose pull request the user merged, which pushes nothing
    more
    When sessions runs `session end` with session, worktree, and branch
    Then it exits 0 at once, having given no word and had herdr remove the workspace and its
    worktree, with the branch gone from the checkout, and no session of the piece runs"""
    start(shop, herdr=True)
    assert _end(shop, True, "session", "worktree", "branch") == (0, "", "")
    assert calls(shop)[3:] == [("herdr", ["worktree", "remove", "--workspace", WORKSPACE])]
    assert not os.path.exists(herdr_worktree(shop, BRANCH))
    assert _branches(shop) == ["main"]
    assert sessions(shop, True, "session", "check", SHOP, BRANCH, shop.checkout) == (0, "", "")


def test_end_at_a_merge_without_herdr_removes_the_background_session_its_worktree_and_branch(
    shop: Bench,
):
    """Given a background session, whose pull request the user merged
    When sessions runs `session end` with branch, worktree, and session, in any order
    Then it exits 0, having stopped and removed the session with no word given, and removed its
    worktree and branch"""
    start(shop, herdr=False)
    assert _end(shop, False, "branch", "worktree", "session") == (0, "", "")
    assert calls(shop)[2:] == [
        ("claude", ["agents", "--json", "--all"]),
        ("claude", ["stop", SHORT_ID]),
        ("claude", ["rm", SHORT_ID]),
    ]
    assert not os.path.exists(own_worktree(shop, BRANCH))
    assert _branches(shop) == ["main"]


def test_end_of_a_piece_with_no_session_here_deletes_the_branch_that_the_checkout_holds(
    shop: Bench,
):
    """Given a piece that runs on no computer, merged while dog didn't run, whose branch the
    checkout still holds
    When sessions runs `session end` with session, worktree, and branch
    Then it exits 0, having run no program but git, with the branch gone from the checkout"""
    git(shop.checkout, "branch", BRANCH)
    assert _end(shop, False, "session", "worktree", "branch") == (0, "", "")
    assert shop.double.calls() == []
    assert _branches(shop) == ["main"]


def test_end_of_a_piece_whose_branch_the_checkout_lacks_leaves_the_checkout_as_it_was(
    shop: Bench,
):
    """Given a piece that ran on another computer alone, merged while dog didn't run, of which the
    checkout holds no branch
    When sessions runs `session end` with session, worktree, and branch
    Then it exits 0, having changed nothing"""
    assert _end(shop, True, "session", "worktree", "branch") == (0, "", "")
    assert (shop.double.calls(), _branches(shop)) == ([], ["main"])


def test_end_keeping_all_leaves_the_session_whose_renewal_then_adds_nothing(shop: Bench):
    """Given a session that herdr runs, whose pull request was closed without a merge, of which the
    user keeps all, and whose record dog moved among the ended
    When sessions runs `session end` with no part, and later the knowledge hook runs
    `session renew` in the session
    Then the end exits 0, having given no word and removed nothing, and the renewal exits 0
    printing nothing, so that the session's compaction or clear goes on"""
    start(shop, herdr=True)
    records(outside(shop, False), "piece", "end", SHOP, BRANCH)
    assert _end(shop, True) == (0, "", "")
    worktree = herdr_worktree(shop, BRANCH)
    assert len(calls(shop)) == 3
    assert os.path.isdir(worktree)
    assert _branches(shop) == [BRANCH, "main"]
    assert sessions(shop, True, "session", "renew", given=_hook(worktree)) == (0, "", "")


def test_end_of_the_session_alone_without_herdr_keeps_its_worktree_and_branch(shop: Bench):
    """Given a background session, whose pull request was closed, and the user's word that only
    the session goes
    When sessions runs `session end` with session
    Then it exits 0, having stopped and removed the session, with its worktree and branch kept"""
    start(shop, herdr=False)
    assert _end(shop, False, "session") == (0, "", "")
    assert calls(shop)[-2:] == [("claude", ["stop", SHORT_ID]), ("claude", ["rm", SHORT_ID])]
    assert os.path.isdir(own_worktree(shop, BRANCH))
    assert _branches(shop) == [BRANCH, "main"]


def test_end_of_the_session_alone_with_herdr_ends_claude_keeping_the_workspace(shop: Bench):
    """Given a session that herdr runs, and the user's word that only the session goes
    When sessions runs `session end` with session
    Then it exits 0, having ended Claude Code by its /exit, with herdr's workspace, its worktree,
    and the branch kept"""
    start(shop, herdr=True)
    assert _end(shop, True, "session") == (0, "", "")
    assert calls(shop)[3:] == [("herdr", ["agent", "prompt", PANE, EXIT])]
    assert os.path.isdir(herdr_worktree(shop, BRANCH))
    assert _branches(shop) == [BRANCH, "main"]


@pytest.mark.parametrize(
    ("parts", "refused"),
    [
        pytest.param(
            ("worktree",),
            f"the session of {SHOP} {BRANCH} runs in its worktree, which can't go while the session"
            " stays: remove the session with it, or keep the worktree.",
            id="the worktree without the session",
        ),
        pytest.param(
            ("session", "branch"),
            f"the branch of {SHOP} {BRANCH} is the one that its worktree holds, which git deletes"
            " only once the worktree is gone: remove the worktree with it, or keep the branch.",
            id="the branch without the worktree",
        ),
    ],
)
def test_end_of_a_part_that_can_t_go_while_another_stays_is_refused(
    shop: Bench, parts: tuple[str, ...], refused: str
):
    """Given a background session, and the user's word that its worktree goes while the session
    stays, or its branch while the worktree stays
    When sessions runs `session end` with those parts
    Then it exits 1 saying why the part can't go alone, having changed nothing"""
    start(shop, herdr=False)
    assert _end(shop, False, *parts) == (1, "", f"sessions: {refused}\n")
    assert (len(calls(shop)), _branches(shop)) == (2, [BRANCH, "main"])


def test_end_of_a_worktree_with_changes_not_committed_is_refused(shop: Bench):
    """Given a background session whose worktree holds a change not committed
    When sessions runs `session end` with session, worktree, and branch
    Then it exits 1 saying that the worktree holds changes no merge or push holds, having changed
    nothing"""
    start(shop, herdr=False)
    worktree = own_worktree(shop, BRANCH)
    with open(os.path.join(worktree, "invoice.py"), "w", encoding="utf-8") as f:
        f.write("print('invoice')\n")
    assert _end(shop, False, "session", "worktree", "branch") == (
        1,
        "",
        (
            f"sessions: {worktree} holds changes not committed, which no merge or push holds: have"
            " the user commit, push, or discard them in the piece's session, or keep the"
            " worktree.\n"
        ),
    )
    assert (len(calls(shop)), _branches(shop)) == (2, [BRANCH, "main"])


@pytest.mark.parametrize(
    "parts",
    [
        pytest.param(("pane",), id="a part that a piece hasn't"),
        pytest.param(("branch", "branch"), id="a part twice"),
    ],
)
def test_end_with_parts_out_of_form_is_refused(shop: Bench, parts: tuple[str, ...]):
    """Given a part that a piece hasn't, or one named twice
    When sessions runs `session end` with it
    Then it exits 1 saying which parts it takes"""
    assert _end(shop, False, *parts) == (
        1,
        "",
        (
            f"sessions: {' '.join(parts)!r} isn't a list of the parts of a piece that go, each of"
            " session, worktree, and branch at most once, such as session worktree branch at its"
            " merge.\n"
        ),
    )


def test_end_at_a_merge_of_a_worktree_a_stop_kept_with_herdr_removes_it_and_the_branch(
    shop: Bench,
):
    """Given a piece whose worktree a stop kept in herdr's workspace, whose pull request the user
    merged while dog didn't run
    When sessions runs `session end` with session, worktree, and branch
    Then it exits 0, having given no word and had herdr remove the workspace and its worktree, with
    the branch gone from the checkout"""
    worktree = _kept(shop, herdr=True)
    before = len(calls(shop))
    assert _end(shop, True, "session", "worktree", "branch") == (0, "", "")
    assert calls(shop)[before:] == [("herdr", ["worktree", "remove", "--workspace", WORKSPACE])]
    assert not os.path.exists(worktree)
    assert _branches(shop) == ["main"]


def test_end_at_a_merge_of_a_kept_worktree_whose_workspace_the_user_closed_removes_it(
    shop: Bench,
):
    """Given a piece whose worktree a stop kept, whose workspace the user closed in herdr, leaving
    the worktree, and whose pull request the user merged
    When sessions runs `session end` with session, worktree, and branch
    Then it exits 0, having removed the worktree and the branch"""
    worktree = _kept(shop, herdr=True)
    shop.double.answer("herdr worktree remove", "worktree remove, of a workspace that isn't there")
    assert _end(shop, True, "session", "worktree", "branch") == (0, "", "")
    assert not os.path.exists(worktree)
    assert _branches(shop) == ["main"]


def test_end_of_a_worktree_ready_made_without_herdr_removes_it_and_the_branch(shop: Bench):
    """Given a piece whose worktree session ready made outside herdr, with no session started in
    it, which the user called off
    When sessions runs `session end` with session, worktree, and branch
    Then it exits 0, having run no claude, with the worktree and the branch gone"""
    _ready(shop, herdr=False)
    assert _end(shop, False, "session", "worktree", "branch") == (0, "", "")
    assert shop.double.calls() == []
    assert not os.path.exists(own_worktree(shop, BRANCH))
    assert _branches(shop) == ["main"]


def test_end_of_the_session_alone_of_a_kept_worktree_gives_no_word_and_keeps_it(shop: Bench):
    """Given a piece whose worktree a stop kept, closed without a merge, and the user's word that
    only the session goes
    When sessions runs `session end` with session
    Then it exits 0, having given no word, with the worktree and the branch kept"""
    worktree = _kept(shop, herdr=True)
    before = len(calls(shop))
    assert _end(shop, True, "session") == (0, "", "")
    assert len(calls(shop)) == before
    assert os.path.isdir(worktree)
    assert _branches(shop) == [BRANCH, "main"]
