"""The unit cases of sessions' `mend` subcommands, by which pair's CI agent makes a mend's worktree
on a branch cut from the failing branch, where the user has herdr and where they don't, and the
orchestrator removes it with its branch once the mend is merged."""

from __future__ import annotations

import os
from typing import Any

import pytest
from outside_double import FOLDER, WORKSPACE
from private_bench import BRANCH, SHOP
from sessions_bench import Bench, bench, environ, git, sessions

MEND = f"{BRANCH}-ci"


@pytest.fixture
def shop(tmp_path: Any, monkeypatch: pytest.MonkeyPatch) -> Bench:
    """lovaizu/shop whose branch 12-invoice-csv, the one that fails, another computer pushed with a
    commit of its own, and that this checkout has yet to fetch."""
    made = bench(str(tmp_path))
    monkeypatch.setenv("PATH", made.double.path + os.pathsep + os.environ["PATH"])
    monkeypatch.setenv(FOLDER, made.double.folder)
    other = os.path.join(str(tmp_path), "other")
    git(str(tmp_path), "clone", "--quiet", os.path.join(made.github, f"{SHOP}.git"), other)
    git(other, "checkout", "--quiet", "-b", BRANCH)
    git(other, "commit", "--quiet", "--allow-empty", "--message", "fails on CI")
    git(other, "push", "--quiet", "origin", BRANCH)
    return made


def _make(shop: Bench, herdr: bool, checkout: str = "") -> tuple[int, str, str]:
    return sessions(
        environ(shop, herdr), "mend", "make", SHOP, BRANCH, MEND, checkout or shop.checkout
    )


def _remove(shop: Bench, herdr: bool) -> tuple[int, str, str]:
    return sessions(environ(shop, herdr), "mend", "remove", SHOP, MEND)


def _failing(shop: Bench) -> str:
    return git(os.path.join(shop.github, f"{SHOP}.git"), "rev-parse", BRANCH)


def _branches(shop: Bench) -> list[str]:
    return git(shop.checkout, "branch", "--format=%(refname:short)").split("\n")


def _herdr_worktree(shop: Bench) -> str:
    return os.path.join(shop.double.folder, "herdr-worktrees", MEND)


def _own_worktree(shop: Bench) -> str:
    return os.path.join(shop.data, "worktrees", "lovaizu", "shop", MEND)


def _calls(shop: Bench) -> list[tuple[str, list[str]]]:
    return [(call["program"], call["args"]) for call in shop.double.calls()]


def test_make_with_herdr_has_herdr_make_the_worktree_on_a_branch_cut_from_githubs_failing_branch(
    shop: Bench,
):
    """Given pair's conversation in herdr, and lovaizu/shop's branch 12-invoice-csv on GitHub
    When sessions runs `mend make` for lovaizu/shop 12-invoice-csv with the mend's branch
    12-invoice-csv-ci
    Then it exits 0 printing herdr's worktree, made by herdr on 12-invoice-csv-ci, which starts at
    GitHub's 12-invoice-csv and tracks nothing"""
    worktree = _herdr_worktree(shop)
    assert _make(shop, herdr=True) == (0, worktree + "\n", "")
    assert _calls(shop) == [
        ("herdr", ["worktree", "create", "--cwd", shop.checkout, "--branch", MEND, "--no-focus"]),
    ]
    assert git(worktree, "branch", "--show-current") == MEND
    assert git(worktree, "rev-parse", "HEAD") == _failing(shop)
    assert git(shop.checkout, "for-each-ref", "--format=%(upstream)", f"refs/heads/{MEND}") == ""


def test_make_without_herdr_makes_the_worktree_in_pairs_data_folder(shop: Bench):
    """Given pair's conversation outside herdr
    When sessions runs `mend make`
    Then it exits 0 printing the worktree that it made in pair's data folder, on 12-invoice-csv-ci
    at GitHub's 12-invoice-csv, having run no program but git"""
    worktree = _own_worktree(shop)
    assert _make(shop, herdr=False) == (0, worktree + "\n", "")
    assert git(worktree, "branch", "--show-current") == MEND
    assert git(worktree, "rev-parse", "HEAD") == _failing(shop)
    assert shop.double.calls() == []


def test_make_of_a_mend_whose_worktree_lies_here_is_refused(shop: Bench):
    """Given a mend's worktree of lovaizu/shop 12-invoice-csv-ci on this computer
    When sessions runs `mend make` for it again
    Then it exits 1 naming the worktree to go on in, and makes nothing"""
    _make(shop, herdr=True)
    before = len(shop.double.calls())
    assert _make(shop, herdr=True) == (
        1,
        "",
        (
            f"sessions: the mend {SHOP} {MEND} has its worktree on this computer already, in"
            f" {_herdr_worktree(shop)}: go on with it there.\n"
        ),
    )
    assert len(shop.double.calls()) == before


def test_make_of_a_failing_branch_that_github_doesnt_hold_is_refused(shop: Bench):
    """Given no branch 13-refunds on GitHub
    When sessions runs `mend make` for lovaizu/shop 13-refunds
    Then it exits 1 saying to name the failing pull request's branch, and makes no branch"""
    assert sessions(
        environ(shop, False), "mend", "make", SHOP, "13-refunds", "13-refunds-ci", shop.checkout
    ) == (
        1,
        "",
        (
            f"sessions: GitHub holds no branch 13-refunds of {SHOP}: name the branch of the pull"
            " request that fails.\n"
        ),
    )
    assert _branches(shop) == ["main"]


def test_make_from_a_folder_that_isnt_a_checkout_of_the_repository_is_refused(
    shop: Bench, tmp_path: Any
):
    """Given a folder that isn't a checkout of lovaizu/shop
    When sessions runs `mend make` naming it
    Then it exits 1 saying to name the user's checkout, and makes nothing"""
    folder = os.path.join(str(tmp_path), "elsewhere")
    os.makedirs(folder)
    code, printed, said = _make(shop, herdr=True, checkout=folder)
    assert (code, printed) == (1, "")
    assert said.startswith(f"sessions: {folder} isn't a checkout of {SHOP} from GitHub: ")
    assert shop.double.calls() == []


def test_make_where_github_cant_be_reached_makes_nothing(shop: Bench):
    """Given GitHub out of the network's reach
    When sessions runs `mend make`
    Then it exits 2 saying that a mend starts from the failing branch as GitHub holds it, and
    makes nothing"""
    os.rename(shop.github, shop.github + "-unreachable")
    code, printed, said = _make(shop, herdr=True)
    assert (code, printed) == (2, "")
    assert said.startswith(
        "sessions: GitHub can't be reached, and a mend starts from the failing branch as GitHub"
        " holds it: "
    )
    assert shop.double.calls() == []
    assert _branches(shop) == ["main"]


def test_remove_with_herdr_has_herdr_remove_the_workspace_then_deletes_the_branch(shop: Bench):
    """Given a mend's worktree that herdr made, whose commit reached GitHub and was merged
    When sessions runs `mend remove` for lovaizu/shop 12-invoice-csv-ci
    Then it exits 0, having had herdr remove the workspace and its worktree, with the branch
    12-invoice-csv-ci gone from the checkout and the mend no longer known here"""
    _make(shop, herdr=True)
    worktree = _herdr_worktree(shop)
    git(worktree, "commit", "--quiet", "--allow-empty", "--message", "mended")
    git(worktree, "push", "--quiet", "origin", MEND)
    assert _remove(shop, herdr=True) == (0, "", "")
    assert _calls(shop)[-1] == ("herdr", ["worktree", "remove", "--workspace", WORKSPACE])
    assert not os.path.exists(worktree)
    assert _branches(shop) == ["main"]
    assert _remove(shop, herdr=True)[0] == 1


def test_remove_with_herdr_of_a_workspace_the_user_closed_removes_its_worktree(shop: Bench):
    """Given a mend's worktree whose workspace the user closed in herdr, leaving the worktree
    When sessions runs `mend remove`
    Then it exits 0, having removed the worktree and the branch"""
    _make(shop, herdr=True)
    shop.double.answer("herdr worktree remove", "worktree remove, of a workspace that isn't there")
    assert _remove(shop, herdr=True) == (0, "", "")
    assert not os.path.exists(_herdr_worktree(shop))
    assert _branches(shop) == ["main"]


def test_remove_without_herdr_removes_the_worktree_and_the_branch(shop: Bench):
    """Given a mend's worktree that sessions made in pair's data folder
    When sessions runs `mend remove`, even in herdr
    Then it exits 0, having removed the worktree and the branch, with no program run but git"""
    _make(shop, herdr=False)
    assert _remove(shop, herdr=True) == (0, "", "")
    assert not os.path.exists(_own_worktree(shop))
    assert _branches(shop) == ["main"]
    assert shop.double.calls() == []


def test_remove_of_a_mend_with_no_worktree_here_is_refused(shop: Bench):
    """Given no mend's worktree of lovaizu/shop 12-invoice-csv-ci on this computer
    When sessions runs `mend remove` for it
    Then it exits 1 saying that none lies here"""
    assert _remove(shop, herdr=True) == (
        1,
        "",
        f"sessions: no worktree of the mend {SHOP} {MEND} lies on this computer.\n",
    )
