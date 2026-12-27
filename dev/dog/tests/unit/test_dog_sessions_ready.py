from __future__ import annotations

import os
from typing import Any

import pytest
from outside_double import PANE
from private_bench import BRANCH, SHOP
from sessions_bench import (
    Bench,
    calls,
    first_word,
    git,
    herdr_worktree,
    own_worktree,
    pushed_elsewhere,
    ready,
    run_piece,
    sessions,
    start,
    stopped_piece,
)


def _held_before_dog(shop: Bench, folder: str) -> str:
    git(shop.checkout, "branch", BRANCH)
    git(shop.checkout, "push", "--quiet", "origin", BRANCH)
    worktree = os.path.join(folder, "made-before-dog")
    git(shop.checkout, "worktree", "add", "--quiet", worktree, BRANCH)
    return worktree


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
    run_piece(shop, herdr=False)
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


def test_ready_with_herdr_makes_herdrs_worktree_where_start_then_runs_claude(shop: Bench):
    """Given dog's conversation in herdr, the user's checkout of lovaizu/shop, and no branch
    12-invoice-csv yet
    When sessions runs `session ready` for lovaizu/shop 12-invoice-csv, then `session start`
    Then ready exits 0 printing herdr's worktree, made on a new branch from GitHub's main with no
    agent in it, and start exits 0 printing the same worktree, having had herdr open it and
    started claude in its pane with rn's start, the request, and the piece's text. herdr makes the
    worktree, as it shows the user only the worktrees that it made"""
    worktree = herdr_worktree(shop, BRANCH)
    assert ready(shop, herdr=True) == (0, worktree + "\n", "")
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
    the file"""
    worktree = own_worktree(shop, BRANCH)
    assert ready(shop, herdr=False) == (0, worktree + "\n", "")
    assert shop.double.calls() == []
    assert git(worktree, "branch", "--show-current") == BRANCH
    with open(os.path.join(worktree, "set-up"), "w", encoding="utf-8") as f:
        f.write("done\n")
    assert start(shop, herdr=False) == (0, worktree + "\n", "")
    assert os.path.isfile(os.path.join(worktree, "set-up"))


def test_ready_of_a_piece_no_record_holds_makes_its_worktree_and_leaves_the_records_as_they_were(
    shop: Bench,
):
    """Given lovaizu/shop 13-refunds, which no record holds, as before dog takes a new piece
    When sessions runs `session ready` for it
    Then it exits 0 printing its worktree, and the private repository holds no record of it"""
    before = git(os.path.join(shop.github, "lovaizu", "double.git"), "rev-parse", "HEAD")
    assert ready(shop, False, "13-refunds") == (0, own_worktree(shop, "13-refunds") + "\n", "")
    assert git(os.path.join(shop.github, "lovaizu", "double.git"), "rev-parse", "HEAD") == before


def test_ready_of_a_kept_worktree_brings_it_up_to_github_and_makes_none(shop: Bench, tmp_path: Any):
    """Given a piece whose worktree a stop kept, and a commit that another computer pushed to its
    branch since
    When sessions runs `session ready` for it
    Then it exits 0 printing the kept worktree, which holds the pushed commit, having run no herdr
    and no claude"""
    worktree = stopped_piece(shop, herdr=True)
    before = len(calls(shop))
    pushed = pushed_elsewhere(shop, str(tmp_path))
    assert ready(shop, herdr=True) == (0, worktree + "\n", "")
    assert len(calls(shop)) == before
    assert git(worktree, "rev-parse", "HEAD") == pushed


def test_ready_with_herdr_of_a_branch_another_worktree_holds_opens_it_brought_up_to_github(
    shop: Bench, tmp_path: Any
):
    """Given dog's conversation in herdr, a worktree of the checkout made before dog that holds
    12-invoice-csv, and a commit that another computer pushed to the branch since
    When sessions runs `session ready` for lovaizu/shop 12-invoice-csv, then `session start`
    Then ready exits 0 printing that worktree, which holds the pushed commit, having had herdr open
    it, and start exits 0 printing the same worktree, with claude started in its pane"""
    worktree = _held_before_dog(shop, str(tmp_path))
    pushed = pushed_elsewhere(shop, str(tmp_path))
    assert ready(shop, herdr=True) == (0, worktree + "\n", "")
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
    pushed = pushed_elsewhere(shop, str(tmp_path))
    assert ready(shop, herdr=False) == (0, worktree + "\n", "")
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
    pushed_elsewhere(shop, str(tmp_path))
    code, printed, said = ready(shop, herdr=False)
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
    Then it exits 2 with herdr's words"""
    worktree = _held_before_dog(shop, str(tmp_path))
    shop.double.answer("herdr worktree open", "worktree open, of a worktree that isn't there")
    assert ready(shop, herdr=True) == (
        2,
        "",
        (
            f"sessions: herdr didn't open the worktree {worktree} that holds the branch of"
            f" {SHOP} {BRANCH}: worktree path not found.\n"
        ),
    )


def test_ready_of_a_branch_that_the_user_s_checkout_holds_takes_it_for_no_worktree(shop: Bench):
    """Given the user's checkout with 12-invoice-csv checked out, and no other worktree of it
    When sessions runs `session ready` for it outside herdr
    Then it exits 2 with git's words on the worktree that it couldn't add, and the checkout stays on
    the branch"""
    git(shop.checkout, "checkout", "--quiet", "-b", BRANCH)
    code, printed, said = ready(shop, herdr=False)
    assert (code, printed) == (2, "")
    assert said.startswith(
        f"sessions: git worktree add --quiet {own_worktree(shop, BRANCH)} {BRANCH}"
        f" in {shop.checkout} failed: "
    )
    assert git(shop.checkout, "branch", "--show-current") == BRANCH


def test_ready_of_a_piece_whose_session_runs_here_is_refused(shop: Bench):
    """Given a session of lovaizu/shop 12-invoice-csv that runs on this computer
    When sessions runs `session ready` for it
    Then it exits 1 saying to stop it first, and runs nothing"""
    run_piece(shop, herdr=False)
    assert ready(shop, herdr=False) == (
        1,
        "",
        (
            f"sessions: {SHOP} {BRANCH} has a session on this computer already: stop it by session"
            " stop first.\n"
        ),
    )
    assert shop.double.calls() == []


def test_ready_where_github_cant_be_reached_makes_nothing(shop: Bench):
    """Given GitHub out of the network's reach
    When sessions runs `session ready`
    Then it exits 2 saying that the session starts from all that the piece pushed, and makes no
    worktree"""
    os.rename(
        os.path.join(shop.github, f"{SHOP}.git"), os.path.join(shop.github, "shop-unreachable")
    )
    code, printed, said = ready(shop, herdr=False)
    assert (code, printed) == (2, "")
    assert said.startswith(
        "sessions: GitHub can't be reached, and a piece's session starts from all that the piece"
        " pushed: "
    )
    assert not os.path.exists(own_worktree(shop, BRANCH))


def test_ready_of_a_branch_on_github_begins_from_all_it_pushed(shop: Bench, tmp_path: Any):
    """Given a branch 12-invoice-csv that another computer pushed with a commit, and none in this
    checkout
    When sessions runs `session ready` for it
    Then the worktree holds the pushed commit, on the branch that tracks GitHub's"""
    other = os.path.join(str(tmp_path), "other")
    git(str(tmp_path), "clone", "--quiet", os.path.join(shop.github, f"{SHOP}.git"), other)
    git(other, "checkout", "--quiet", "-b", BRANCH)
    git(other, "commit", "--quiet", "--allow-empty", "--message", "made on the laptop")
    git(other, "push", "--quiet", "origin", BRANCH)
    ready(shop, herdr=False)
    worktree = own_worktree(shop, BRANCH)
    assert git(worktree, "rev-parse", "HEAD") == git(other, "rev-parse", "HEAD")
    assert git(worktree, "rev-parse", "--abbrev-ref", "@{upstream}") == f"origin/{BRANCH}"


def test_ready_of_a_branch_that_the_checkout_alone_holds_goes_on_with_it(shop: Bench):
    """Given a new branch 12-invoice-csv in the checkout, which no worktree and not GitHub holds,
    as where the user called the piece off and kept its branch, and a commit on GitHub's main since
    When sessions runs `session ready` for it
    Then it exits 0, and the worktree holds the branch where it stood"""
    git(shop.checkout, "branch", BRANCH)
    made = git(shop.checkout, "rev-parse", BRANCH)
    git(shop.checkout, "commit", "--quiet", "--allow-empty", "--message", "later")
    git(shop.checkout, "push", "--quiet", "origin", "main")
    assert ready(shop, herdr=False)[0] == 0
    assert git(own_worktree(shop, BRANCH), "rev-parse", "HEAD") == made


def test_ready_of_a_branch_whose_commits_here_github_lacks_gives_gits_words(
    shop: Bench, tmp_path: Any
):
    """Given a branch 12-invoice-csv on GitHub, and one in the checkout that holds a commit GitHub
    lacks
    When sessions runs `session ready` for it
    Then it exits 2 with git's words, and makes no worktree"""
    git(shop.checkout, "branch", BRANCH)
    git(shop.checkout, "push", "--quiet", "origin", BRANCH)
    git(shop.checkout, "checkout", "--quiet", BRANCH)
    git(shop.checkout, "commit", "--quiet", "--allow-empty", "--message", "not pushed")
    git(shop.checkout, "checkout", "--quiet", "main")
    pushed_elsewhere(shop, str(tmp_path))
    code, printed, said = ready(shop, herdr=False)
    assert (code, printed) == (2, "")
    assert said.startswith(
        f"sessions: git fetch --quiet origin refs/heads/{BRANCH}:refs/heads/{BRANCH} in"
        f" {shop.checkout} failed: "
    )
    assert not os.path.exists(own_worktree(shop, BRANCH))


@pytest.mark.parametrize(
    "origin",
    [
        "https://github.com/lovaizu/shop",
        "https://github.com/lovaizu/shop.git",
        "git@github.com:lovaizu/shop.git",
    ],
)
def test_check_takes_each_form_of_address_that_git_keeps_for_github(shop: Bench, origin: str):
    """Given the user's checkout of lovaizu/shop, whose origin is GitHub's address over HTTPS, with
    or without .git, or over SSH
    When sessions runs `session check` for it
    Then it exits 0"""
    git(shop.checkout, "remote", "set-url", "origin", origin)
    assert sessions(shop, False, "session", "check", SHOP, BRANCH, shop.checkout) == (0, "", "")
