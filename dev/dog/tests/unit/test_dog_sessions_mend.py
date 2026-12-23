"""The unit cases of sessions' `mend` subcommands, by which dog's CI agent makes a mend's worktree
on a branch cut from the failing branch, or on the open mend's own, where the user has herdr and
where they don't, and the orchestrator removes it with its branch once the mend is merged, or once
all of an open mend lies on GitHub at /dog:dn."""

from __future__ import annotations

import os
from typing import Any

import pytest
from outside_double import WORKSPACE
from private_bench import BRANCH, SHOP
from sessions_bench import (
    Bench,
    bench,
    branches,
    calls,
    git,
    herdr_worktree,
    own_worktree,
    sessions,
)

MEND = f"{BRANCH}-ci"


@pytest.fixture
def shop(tmp_path: Any, monkeypatch: pytest.MonkeyPatch) -> Bench:
    """lovaizu/shop whose branch 12-invoice-csv, the one that fails, another computer pushed with a
    commit of its own, and that this checkout has yet to fetch."""
    made = bench(str(tmp_path), monkeypatch)
    other = os.path.join(str(tmp_path), "other")
    git(str(tmp_path), "clone", "--quiet", os.path.join(made.github, f"{SHOP}.git"), other)
    git(other, "checkout", "--quiet", "-b", BRANCH)
    git(other, "commit", "--quiet", "--allow-empty", "--message", "fails on CI")
    git(other, "push", "--quiet", "origin", BRANCH)
    return made


def _make(shop: Bench, herdr: bool, checkout: str = "") -> tuple[int, str, str]:
    return sessions(shop, herdr, "mend", "make", SHOP, BRANCH, MEND, checkout or shop.checkout)


def _remove(shop: Bench, herdr: bool) -> tuple[int, str, str]:
    return sessions(shop, herdr, "mend", "remove", SHOP, MEND)


def _stop(shop: Bench, herdr: bool) -> tuple[int, str, str]:
    return sessions(shop, herdr, "mend", "stop", SHOP, MEND)


def _bare(shop: Bench) -> str:
    return os.path.join(shop.github, f"{SHOP}.git")


def _mended(worktree: str) -> str:
    """The CI agent's commit of the mend, pushed for its pull request."""
    git(worktree, "commit", "--quiet", "--allow-empty", "--message", "mended")
    git(worktree, "push", "--quiet", "origin", MEND)
    return git(worktree, "rev-parse", "HEAD")


def _failing(shop: Bench) -> str:
    return git(_bare(shop), "rev-parse", BRANCH)


def test_make_with_herdr_has_herdr_make_the_worktree_on_a_branch_cut_from_githubs_failing_branch(
    shop: Bench,
):
    """Given dog's conversation in herdr, and lovaizu/shop's branch 12-invoice-csv on GitHub
    When sessions runs `mend make` for lovaizu/shop 12-invoice-csv with the mend's branch
    12-invoice-csv-ci
    Then it exits 0 printing herdr's worktree, made by herdr on 12-invoice-csv-ci, which starts at
    GitHub's 12-invoice-csv and tracks nothing"""
    worktree = herdr_worktree(shop, MEND)
    assert _make(shop, herdr=True) == (0, worktree + "\n", "")
    assert calls(shop) == [
        ("herdr", ["worktree", "create", "--cwd", shop.checkout, "--branch", MEND, "--no-focus"]),
    ]
    assert git(worktree, "branch", "--show-current") == MEND
    assert git(worktree, "rev-parse", "HEAD") == _failing(shop)
    assert git(shop.checkout, "for-each-ref", "--format=%(upstream)", f"refs/heads/{MEND}") == ""


def test_make_without_herdr_makes_the_worktree_in_dogs_data_folder(shop: Bench):
    """Given dog's conversation outside herdr
    When sessions runs `mend make`
    Then it exits 0 printing the worktree that it made in dog's data folder, on 12-invoice-csv-ci
    at GitHub's 12-invoice-csv, having run no program but git"""
    worktree = own_worktree(shop, MEND)
    assert _make(shop, herdr=False) == (0, worktree + "\n", "")
    assert git(worktree, "branch", "--show-current") == MEND
    assert git(worktree, "rev-parse", "HEAD") == _failing(shop)
    assert shop.double.calls() == []


def test_make_of_a_mend_whose_branch_github_holds_goes_on_with_it(shop: Bench):
    """Given a mend of 12-invoice-csv whose pull request /dog:dn left open, its commit on GitHub's
    12-invoice-csv-ci, and no worktree of it here
    When sessions runs `mend make` for it again
    Then it exits 0 printing the worktree, which holds the mend's commit on 12-invoice-csv-ci,
    tracking GitHub's"""
    _make(shop, herdr=False)
    mended = _mended(own_worktree(shop, MEND))
    _stop(shop, herdr=False)
    worktree = own_worktree(shop, MEND)
    assert _make(shop, herdr=False) == (0, worktree + "\n", "")
    assert git(worktree, "rev-parse", "HEAD") == mended
    assert git(worktree, "rev-parse", "--abbrev-ref", "@{upstream}") == f"origin/{MEND}"


def test_make_after_a_merged_mend_whose_branch_github_deleted_cuts_a_new_one(shop: Bench):
    """Given a mend of 12-invoice-csv that was merged, its branch deleted on GitHub at the merge,
    and its worktree removed here
    When sessions runs `mend make` for the failing branch's next mend, of the same name
    Then it exits 0, and the new worktree starts at GitHub's 12-invoice-csv, not at the merged
    mend"""
    _make(shop, herdr=False)
    _mended(own_worktree(shop, MEND))
    _remove(shop, herdr=False)
    git(_bare(shop), "branch", "--quiet", "-D", MEND)
    assert _make(shop, herdr=False)[0] == 0
    assert git(own_worktree(shop, MEND), "rev-parse", "HEAD") == _failing(shop)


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
            f" {herdr_worktree(shop, MEND)}: go on with it there.\n"
        ),
    )
    assert len(shop.double.calls()) == before


def test_make_of_a_mend_named_otherwise_than_by_its_failing_branch_is_refused(shop: Bench):
    """Given lovaizu/shop's branch 12-invoice-csv on GitHub
    When sessions runs `mend make` for it with the mend's branch 12-fix-ci
    Then it exits 1 saying the name to give, and makes no branch"""
    assert sessions(shop, False, "mend", "make", SHOP, BRANCH, "12-fix-ci", shop.checkout) == (
        1,
        "",
        (
            f"sessions: the mend of {BRANCH} can't take the branch 12-fix-ci, as dog finds a mend"
            f" by its name: name it {MEND}.\n"
        ),
    )
    assert branches(shop) == ["main"]


def test_make_of_a_failing_branch_that_github_doesnt_hold_is_refused(shop: Bench):
    """Given no branch 13-refunds on GitHub
    When sessions runs `mend make` for lovaizu/shop 13-refunds
    Then it exits 1 saying to name the failing pull request's branch, and makes no branch"""
    assert sessions(
        shop, False, "mend", "make", SHOP, "13-refunds", "13-refunds-ci", shop.checkout
    ) == (
        1,
        "",
        (
            f"sessions: GitHub holds no branch 13-refunds of {SHOP}: name the branch of the pull"
            " request that fails.\n"
        ),
    )
    assert branches(shop) == ["main"]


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
    os.rename(
        os.path.join(shop.github, f"{SHOP}.git"), os.path.join(shop.github, "shop-unreachable")
    )
    code, printed, said = _make(shop, herdr=True)
    assert (code, printed) == (2, "")
    assert said.startswith(
        "sessions: GitHub can't be reached, and a mend starts from the failing branch as GitHub"
        " holds it: "
    )
    assert shop.double.calls() == []
    assert branches(shop) == ["main"]


def test_remove_with_herdr_has_herdr_remove_the_workspace_then_deletes_the_branch(shop: Bench):
    """Given a mend's worktree that herdr made, whose commit reached GitHub and was merged
    When sessions runs `mend remove` for lovaizu/shop 12-invoice-csv-ci
    Then it exits 0, having had herdr remove the workspace and its worktree, with the branch
    12-invoice-csv-ci gone from the checkout and the mend no longer known here"""
    _make(shop, herdr=True)
    worktree = herdr_worktree(shop, MEND)
    git(worktree, "commit", "--quiet", "--allow-empty", "--message", "mended")
    git(worktree, "push", "--quiet", "origin", MEND)
    assert _remove(shop, herdr=True) == (0, "", "")
    assert calls(shop)[-1] == ("herdr", ["worktree", "remove", "--workspace", WORKSPACE])
    assert not os.path.exists(worktree)
    assert branches(shop) == ["main"]
    assert _remove(shop, herdr=True)[0] == 1


def test_remove_with_herdr_of_a_workspace_the_user_closed_removes_its_worktree(shop: Bench):
    """Given a mend's worktree whose workspace the user closed in herdr, leaving the worktree
    When sessions runs `mend remove`
    Then it exits 0, having removed the worktree and the branch"""
    _make(shop, herdr=True)
    shop.double.answer("herdr worktree remove", "worktree remove, of a workspace that isn't there")
    assert _remove(shop, herdr=True) == (0, "", "")
    assert not os.path.exists(herdr_worktree(shop, MEND))
    assert branches(shop) == ["main"]


def test_remove_without_herdr_removes_the_worktree_and_the_branch(shop: Bench):
    """Given a mend's worktree that sessions made in dog's data folder
    When sessions runs `mend remove`, even in herdr
    Then it exits 0, having removed the worktree and the branch, with no program run but git"""
    _make(shop, herdr=False)
    assert _remove(shop, herdr=True) == (0, "", "")
    assert not os.path.exists(own_worktree(shop, MEND))
    assert branches(shop) == ["main"]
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


def test_stop_with_herdr_of_a_mend_whole_on_github_removes_it_here_and_keeps_its_branch_there(
    shop: Bench,
):
    """Given a mend's worktree that herdr made, whose commit lies on GitHub's 12-invoice-csv-ci,
    with its pull request open
    When sessions runs `mend stop` for it at /dog:dn
    Then it exits 0, having had herdr remove the workspace and its worktree, with the branch gone
    from the checkout, GitHub's branch as it was, and the mend no longer known here"""
    _make(shop, herdr=True)
    mended = _mended(herdr_worktree(shop, MEND))
    assert _stop(shop, herdr=True) == (0, "", "")
    assert calls(shop)[-1] == ("herdr", ["worktree", "remove", "--workspace", WORKSPACE])
    assert not os.path.exists(herdr_worktree(shop, MEND))
    assert branches(shop) == ["main"]
    assert git(_bare(shop), "rev-parse", MEND) == mended
    assert _stop(shop, herdr=True)[0] == 1


def test_stop_of_a_mend_with_commits_not_on_github_is_refused_leaving_its_worktree(shop: Bench):
    """Given a mend's worktree whose branch holds a commit that its CI agent hasn't pushed
    When sessions runs `mend stop` for it
    Then it exits 1 saying that the mend isn't whole on GitHub, and the worktree and branch stay"""
    _make(shop, herdr=False)
    worktree = own_worktree(shop, MEND)
    git(worktree, "commit", "--quiet", "--allow-empty", "--message", "not pushed")
    assert _stop(shop, herdr=False) == (
        1,
        "",
        (
            f"sessions: the mend {SHOP} {MEND} isn't whole on GitHub, as {worktree} holds 1"
            " commits not on GitHub: stop it once its CI agent has pushed them to the mend's"
            " branch.\n"
        ),
    )
    assert os.path.isdir(worktree)
    assert branches(shop) == [BRANCH + "-ci", "main"]
