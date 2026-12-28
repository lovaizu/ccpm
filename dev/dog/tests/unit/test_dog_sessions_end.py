from __future__ import annotations

import os

import pytest
from outside_double import SHORT_ID, WORKSPACE
from private_bench import BRANCH, SHOP
from sessions_bench import (
    Bench,
    branches,
    calls,
    git,
    github_branches,
    github_deletes,
    github_holds_pull,
    own_worktree,
    pushed_elsewhere,
    ready,
    sessions,
    start_piece_forgetting_calls,
    stopped_and_retaken_piece,
)

MEND = f"{BRANCH}-ci"
NAMED = f"{SHOP} {BRANCH}"
HERDR_REMOVES = ("herdr", ["worktree", "remove", "--workspace", WORKSPACE])
CLAUDE_REMOVES = [
    ("claude", ["agents", "--json", "--all"]),
    ("claude", ["stop", SHORT_ID]),
    ("claude", ["rm", SHORT_ID]),
]
PULLS = {250: "pr list --head, #250 merged", 303: "pr list --head, #303 closed"}
with_each_tool = pytest.mark.parametrize("herdr", [True, False], ids=["herdr", "claude"])


def _end(shop: Bench, herdr: bool, *confirmed: str) -> tuple[int, str, str]:
    return sessions(shop, herdr, "session", "end", SHOP, BRANCH, shop.checkout, *confirmed)


def _acts(shop: Bench) -> list[tuple[str, list[str]]]:
    return [(program, args) for program, args in calls(shop) if program != "gh"]


def _commit(worktree: str, message: str) -> str:
    git(worktree, "commit", "--quiet", "--allow-empty", "--message", message)
    return git(worktree, "log", "-1", "--format=%h %s")


def _pushed(worktree: str, branch: str, message: str) -> str:
    _commit(worktree, message)
    git(worktree, "push", "--quiet", "origin", branch)
    return git(worktree, "rev-parse", "HEAD")


def _with_pull(shop: Bench, worktree: str, number: int = 250) -> None:
    commit = _pushed(worktree, BRANCH, "the CSV export")
    github_holds_pull(shop, BRANCH, PULLS[number], number, commit)


def _open_mend(shop: Bench) -> str:
    made = sessions(shop, False, "mend", "make", SHOP, BRANCH, MEND, shop.checkout)
    worktree = made[1].rstrip("\n")
    commit = _pushed(worktree, MEND, "mended")
    github_holds_pull(shop, MEND, "pr list --head, mend #251 open and passed", 251, commit)
    return worktree


def _refused(*lost: str) -> tuple[int, str, str]:
    named = "".join(f"  {each}\n" for each in lost)
    return (
        1,
        "",
        (
            f"sessions: {NAMED} isn't ended, and nothing of it was removed, as this work would be"
            " lost, which neither a pull request nor a branch that stays on GitHub holds:\n"
            f"{named}"
            "Ask the user whether it may go. Once they confirm it, run the same session end with"
            " loss-confirmed after the checkout.\n"
        ),
    )


def _leave_a_file(worktree: str, name: str) -> None:
    with open(os.path.join(worktree, name), "w", encoding="utf-8") as f:
        f.write("print('invoice')\n")


@with_each_tool
@pytest.mark.parametrize("number", [250, 303], ids=["merged", "closed"])
def test_end_removes_the_session_the_worktree_and_the_branch_here_and_on_github(
    shop: Bench, herdr: bool, number: int
):
    """Given a session with all it made in its pull request, which was merged or closed, its branch
    still on GitHub
    When sessions runs `session end`
    Then it exits 0 with nothing asked, having removed the session, its worktree, and its branch
    here and on GitHub, so that the piece may start anew"""
    worktree = start_piece_forgetting_calls(shop, herdr)
    _with_pull(shop, worktree, number)
    assert _end(shop, herdr) == (0, "", "")
    assert _acts(shop) == ([HERDR_REMOVES] if herdr else CLAUDE_REMOVES)
    assert not os.path.exists(worktree)
    assert (branches(shop), github_branches(shop)) == (["main"], ["main"])
    assert sessions(shop, herdr, "session", "check", SHOP, BRANCH, shop.checkout) == (0, "", "")


@with_each_tool
def test_end_removes_the_open_mend_with_its_piece(shop: Bench, herdr: bool):
    """Given a piece whose pull request was merged while its mend's was open, the mend's worktree
    here
    When sessions runs `session end`
    Then it exits 0, having removed the mend's worktree and its branch here and on GitHub too, and
    the mend is no longer known here"""
    _with_pull(shop, start_piece_forgetting_calls(shop, herdr))
    worktree = _open_mend(shop)
    assert _end(shop, herdr) == (0, "", "")
    assert not os.path.exists(worktree)
    assert (branches(shop), github_branches(shop)) == (["main"], ["main"])
    assert sessions(shop, herdr, "mend", "remove", SHOP, MEND)[0] == 1


def test_end_deletes_the_mend_s_branch_on_github_before_the_piece_s(shop: Bench):
    """Given a merged piece with an open mend, and GitHub noting each branch as it goes
    When sessions runs `session end`
    Then GitHub lost the mend's branch first, as GitHub would else move the mend's open pull
    request onto the branch that the merge went into"""
    _with_pull(shop, start_piece_forgetting_calls(shop, herdr=False))
    _open_mend(shop)
    gone = os.path.join(shop.folder, "gone")
    hook = os.path.join(shop.github, f"{SHOP}.git", "hooks", "update")
    with open(hook, "w", encoding="utf-8") as f:
        f.write(f"#!/bin/sh\necho \"$1\" >>'{gone}'\n")
    os.chmod(hook, 0o755)
    _end(shop, herdr=False)
    with open(gone, encoding="utf-8") as f:
        assert f.read() == f"refs/heads/{MEND}\nrefs/heads/{BRANCH}\n"


def test_end_removes_a_mend_that_another_computer_made(shop: Bench):
    """Given a closed piece whose mend another computer made, so that only GitHub holds the mend's
    branch
    When sessions runs `session end`
    Then it exits 0, and GitHub holds neither branch"""
    _with_pull(shop, start_piece_forgetting_calls(shop, herdr=False), 303)
    other = os.path.join(shop.folder, "other")
    git(shop.folder, "clone", "--quiet", os.path.join(shop.github, f"{SHOP}.git"), other)
    git(other, "checkout", "--quiet", "-b", MEND)
    commit = _pushed(other, MEND, "mended")
    github_holds_pull(shop, MEND, "pr list --head, mend #251 open and passed", 251, commit)
    assert _end(shop, herdr=False) == (0, "", "")
    assert github_branches(shop) == ["main"]


def test_end_after_a_squash_merge_whose_branch_github_deleted_isn_t_refused(shop: Bench):
    """Given a piece squash merged, its branch deleted on GitHub at the merge, so that only its
    pull request holds its commits
    When sessions runs `session end`
    Then it exits 0, with its worktree and branch gone"""
    worktree = start_piece_forgetting_calls(shop, herdr=False)
    _with_pull(shop, worktree)
    github_deletes(shop, BRANCH)
    assert _end(shop, herdr=False) == (0, "", "")
    assert not os.path.exists(worktree)
    assert branches(shop) == ["main"]


@with_each_tool
def test_end_of_what_a_piece_that_ended_on_another_computer_left_here_isn_t_refused(
    shop: Bench, herdr: bool
):
    """Given a piece whose worktree a stop kept here, which went on on another computer and was
    squash merged there, its branch deleted, so that its pull request holds commits unknown here
    When sessions runs `session end`
    Then it exits 0, with the worktree and the branch gone"""
    worktree = stopped_and_retaken_piece(shop, herdr)
    commit = pushed_elsewhere(shop, shop.folder)
    github_holds_pull(shop, BRANCH, PULLS[250], 250, commit)
    github_deletes(shop, BRANCH)
    assert _end(shop, herdr) == (0, "", "")
    assert not os.path.exists(worktree)
    assert branches(shop) == ["main"]


@with_each_tool
def test_end_of_changes_not_committed_is_refused_naming_them(shop: Bench, herdr: bool):
    """Given a merged piece whose worktree holds a file not committed
    When sessions runs `session end`
    Then it exits 1 naming the file, having removed nothing here or on GitHub"""
    worktree = start_piece_forgetting_calls(shop, herdr)
    _with_pull(shop, worktree)
    _leave_a_file(worktree, "invoice.py")
    assert _end(shop, herdr) == _refused(f"changes not committed in {worktree}: invoice.py")
    assert _acts(shop) == []
    assert os.path.isfile(os.path.join(worktree, "invoice.py"))
    assert (branches(shop), github_branches(shop)) == ([BRANCH, "main"], [BRANCH, "main"])


def test_end_names_a_changed_file_as_the_user_wrote_its_name(shop: Bench):
    """Given a merged piece whose worktree holds a file not committed, with a Japanese name that
    has a space
    When sessions runs `session end`
    Then it exits 1 with the name as it stands, neither escaped nor quoted"""
    worktree = start_piece_forgetting_calls(shop, herdr=False)
    _with_pull(shop, worktree)
    _leave_a_file(worktree, "請求書 12月.csv")
    assert _end(shop, herdr=False) == _refused(
        f"changes not committed in {worktree}: 請求書 12月.csv"
    )


def test_end_of_a_renamed_file_not_committed_is_refused_naming_both_names(shop: Bench):
    """Given a merged piece in whose worktree a file was renamed, with the rename not committed
    When sessions runs `session end`
    Then it exits 1 naming the file by its old name and its new one"""
    worktree = start_piece_forgetting_calls(shop, herdr=False)
    _leave_a_file(worktree, "bill.py")
    git(worktree, "add", "bill.py")
    _with_pull(shop, worktree)
    git(worktree, "mv", "bill.py", "invoice.py")
    assert _end(shop, herdr=False) == _refused(
        f"changes not committed in {worktree}: bill.py, invoice.py"
    )


def test_end_of_commits_never_pushed_is_refused_naming_each(shop: Bench):
    """Given a merged piece whose worktree holds two commits that it didn't push
    When sessions runs `session end`
    Then it exits 1 naming the two alone, having removed nothing"""
    worktree = start_piece_forgetting_calls(shop, herdr=False)
    _with_pull(shop, worktree)
    one, two = _commit(worktree, "one"), _commit(worktree, "two")
    assert _end(shop, herdr=False) == _refused(f"commits of {BRANCH}: {two}, {one}")
    assert _acts(shop) == []
    assert (branches(shop), github_branches(shop)) == ([BRANCH, "main"], [BRANCH, "main"])


def test_end_of_a_commit_pushed_after_the_pull_request_closed_is_refused_naming_it(shop: Bench):
    """Given a closed piece onto whose branch another computer pushed a commit since, so that only
    the branch on GitHub, which goes, holds it
    When sessions runs `session end`
    Then it exits 1 naming the commit, and GitHub's branch stays"""
    _with_pull(shop, start_piece_forgetting_calls(shop, herdr=False), 303)
    late = pushed_elsewhere(shop, shop.folder)[:7]
    assert _end(shop, herdr=False) == _refused(f"commits of {BRANCH}: {late} made on the laptop")
    assert github_branches(shop) == [BRANCH, "main"]


def test_end_of_a_commit_that_only_the_piece_s_and_the_mend_s_branches_hold_is_refused(
    shop: Bench,
):
    """Given a closed piece onto whose branch another computer pushed a commit since, and a mend
    made from that branch and pushed with no pull request, so that only the two branches on GitHub,
    which both go, hold the commit
    When sessions runs `session end`
    Then it exits 1 naming the commit for each branch, and both stay on GitHub"""
    _with_pull(shop, start_piece_forgetting_calls(shop, herdr=False), 303)
    late = pushed_elsewhere(shop, shop.folder)[:7]
    git(os.path.join(shop.folder, "other"), "push", "--quiet", "origin", f"{BRANCH}:{MEND}")
    assert _end(shop, herdr=False) == _refused(
        f"commits of {MEND}: {late} made on the laptop",
        f"commits of {BRANCH}: {late} made on the laptop",
    )
    assert github_branches(shop) == [BRANCH, MEND, "main"]


def test_end_of_a_commit_on_no_branch_is_refused_naming_it(shop: Bench):
    """Given a merged piece whose worktree left its branch for a commit on none
    When sessions runs `session end`
    Then it exits 1 naming the commit"""
    worktree = start_piece_forgetting_calls(shop, herdr=False)
    _with_pull(shop, worktree)
    git(worktree, "checkout", "--quiet", "--detach")
    tried = _commit(worktree, "tried")
    assert _end(shop, herdr=False) == _refused(f"commits of {BRANCH}: {tried}")


def test_end_of_a_mend_s_work_that_github_lacks_is_refused_naming_it(shop: Bench):
    """Given a merged piece whose mend's worktree holds a commit not pushed and a file not
    committed
    When sessions runs `session end`
    Then it exits 1 naming both, having removed nothing of the piece or its mend"""
    _with_pull(shop, start_piece_forgetting_calls(shop, herdr=False))
    worktree = _open_mend(shop)
    again = _commit(worktree, "mended again")
    _leave_a_file(worktree, "invoice.py")
    assert _end(shop, herdr=False) == _refused(
        f"changes not committed in {worktree}: invoice.py", f"commits of {MEND}: {again}"
    )
    assert branches(shop) == [BRANCH, MEND, "main"]
    assert github_branches(shop) == [BRANCH, MEND, "main"]


@with_each_tool
def test_end_with_the_loss_confirmed_removes_the_work_that_github_lacks(shop: Bench, herdr: bool):
    """Given a closed piece whose worktree holds a commit not pushed and a file not committed, and
    the user's word that they may go
    When sessions runs `session end` with loss-confirmed
    Then it exits 0, with the session, the worktree, and the branch here and on GitHub gone"""
    worktree = start_piece_forgetting_calls(shop, herdr)
    _with_pull(shop, worktree)
    _commit(worktree, "one")
    _leave_a_file(worktree, "invoice.py")
    assert _end(shop, herdr, "loss-confirmed") == (0, "", "")
    program, args = HERDR_REMOVES
    assert _acts(shop) == ([(program, [*args, "--force"])] if herdr else CLAUDE_REMOVES)
    assert not os.path.exists(worktree)
    assert (branches(shop), github_branches(shop)) == (["main"], ["main"])


def test_end_of_a_worktree_with_files_that_git_ignores_isn_t_refused(shop: Bench):
    """Given a merged piece whose worktree holds a file that git ignores, as each setup leaves
    When sessions runs `session end`
    Then it exits 0, with the worktree gone"""
    worktree = start_piece_forgetting_calls(shop, herdr=False)
    _leave_a_file(worktree, ".gitignore")
    with open(os.path.join(worktree, ".gitignore"), "w", encoding="utf-8") as f:
        f.write("installed\n")
    git(worktree, "add", ".gitignore")
    _with_pull(shop, worktree)
    _leave_a_file(worktree, "installed")
    assert _end(shop, herdr=False) == (0, "", "")
    assert not os.path.exists(worktree)


@pytest.mark.parametrize("confirmed", [(), ("loss-confirmed",)], ids=["unasked", "confirmed"])
def test_end_where_git_can_t_reach_github_removes_nothing(shop: Bench, confirmed: tuple[str, ...]):
    """Given a session, and GitHub out of the network's reach
    When sessions runs `session end`, with the loss confirmed or not
    Then it exits 2 saying to end the piece again once GitHub is reached, having removed nothing"""
    worktree = start_piece_forgetting_calls(shop, herdr=False)
    os.rename(os.path.join(shop.github, f"{SHOP}.git"), os.path.join(shop.folder, "away"))
    code, printed, said = _end(shop, False, *confirmed)
    assert (code, printed) == (2, "")
    assert said.startswith(
        "sessions: GitHub can't be reached, and nothing of the piece was removed, as only GitHub"
        " says what it would still hold of it: end it again once GitHub is reached: "
    )
    assert _acts(shop) == []
    assert os.path.isdir(worktree)
    assert branches(shop) == [BRANCH, "main"]


def test_end_where_gh_can_t_reach_github_removes_nothing(shop: Bench):
    """Given a session, and gh out of GitHub's reach
    When sessions runs `session end`
    Then it exits 2 with gh's words, saying to end the piece again once GitHub is reached, having
    removed nothing"""
    worktree = start_piece_forgetting_calls(shop, herdr=False)
    shop.double.answer("gh pr list", "pr list --head, offline")
    assert _end(shop, herdr=False) == (
        2,
        "",
        (
            "sessions: GitHub can't be reached, and nothing of the piece was removed, as only"
            " GitHub says what it would still hold of it: end it again once GitHub is reached:"
            ' Post "https://api.github.com/graphql": proxyconnect tcp: dial tcp 127.0.0.1:9:'
            " connect: connection refused\n"
        ),
    )
    assert _acts(shop) == []
    assert os.path.isdir(worktree)


def test_end_where_github_doesn_t_delete_the_branch_leaves_all_that_lies_here(shop: Bench):
    """Given a merged piece whose branch GitHub is set to let no one delete
    When sessions runs `session end`
    Then it exits 2 with GitHub's words, and the session, its worktree, and its branch stay"""
    worktree = start_piece_forgetting_calls(shop, herdr=False)
    _with_pull(shop, worktree)
    git(os.path.join(shop.github, f"{SHOP}.git"), "config", "receive.denyDeletes", "true")
    code, printed, said = _end(shop, herdr=False)
    assert (code, printed) == (2, "")
    assert said.startswith(
        f"sessions: GitHub didn't delete the branch {BRANCH}, so what the piece left on this"
        " computer stays: "
    )
    assert _acts(shop) == []
    assert os.path.isdir(worktree)
    assert branches(shop) == [BRANCH, "main"]


def test_end_deletes_the_branch_on_github_whatever_the_checkout_s_pre_push_hook_says(shop: Bench):
    """Given a merged piece, and a pre-push hook in the user's checkout that fails, as one that
    checks what the checkout holds does
    When sessions runs `session end`
    Then it exits 0, with the branch gone on GitHub"""
    _with_pull(shop, start_piece_forgetting_calls(shop, herdr=False))
    hook = os.path.join(shop.checkout, ".git", "hooks", "pre-push")
    os.makedirs(os.path.dirname(hook), exist_ok=True)
    with open(hook, "w", encoding="utf-8") as f:
        f.write("#!/bin/sh\nexit 1\n")
    os.chmod(hook, 0o755)
    assert _end(shop, herdr=False) == (0, "", "")
    assert github_branches(shop) == ["main"]


def test_end_of_a_branch_that_the_user_s_checkout_holds_is_refused(shop: Bench):
    """Given a merged piece that runs on no computer, whose branch the user checked out in their
    own checkout
    When sessions runs `session end`
    Then it exits 1 saying to have them switch it, having removed nothing here or on GitHub"""
    git(shop.checkout, "checkout", "--quiet", "-b", BRANCH)
    _with_pull(shop, shop.checkout)
    assert _end(shop, herdr=False) == (
        1,
        "",
        (
            f"sessions: {NAMED} isn't ended, and nothing of it was removed, as {shop.checkout},"
            f" which dog didn't make, has the branch {BRANCH} checked out, and git deletes no such"
            " branch: have the user switch that folder to another branch, then end the piece"
            " again.\n"
        ),
    )
    assert (branches(shop), github_branches(shop)) == ([BRANCH, "main"], [BRANCH, "main"])


def test_end_of_a_piece_with_no_worktree_here_deletes_its_branch(shop: Bench):
    """Given a merged piece that runs on no computer, whose branch alone the checkout and GitHub
    still hold
    When sessions runs `session end`
    Then it exits 0, with both branches gone"""
    git(shop.checkout, "checkout", "--quiet", "-b", BRANCH)
    _with_pull(shop, shop.checkout)
    git(shop.checkout, "checkout", "--quiet", "main")
    assert _end(shop, herdr=False) == (0, "", "")
    assert _acts(shop) == []
    assert (branches(shop), github_branches(shop)) == (["main"], ["main"])


def test_end_of_a_piece_that_left_nothing_exits_0(shop: Bench):
    """Given a piece that ran on another computer alone, whose branch GitHub deleted at its merge
    When sessions runs `session end`
    Then it exits 0, having run no program but git"""
    assert _end(shop, herdr=True) == (0, "", "")
    assert (shop.double.calls(), branches(shop)) == ([], ["main"])


def test_end_of_a_worktree_whose_session_never_started_removes_it(shop: Bench):
    """Given a piece whose worktree session ready made outside herdr, with no session started in
    it, which the user has removed
    When sessions runs `session end`
    Then it exits 0, having run no claude, with the worktree and the branch gone"""
    ready(shop, herdr=False)
    assert _end(shop, herdr=False) == (0, "", "")
    assert _acts(shop) == []
    assert not os.path.exists(own_worktree(shop, BRANCH))
    assert branches(shop) == ["main"]


def test_end_of_a_kept_worktree_whose_workspace_the_user_closed_removes_it(shop: Bench):
    """Given a piece whose worktree a stop kept, whose workspace the user closed in herdr, leaving
    the worktree
    When sessions runs `session end`
    Then it exits 0, having removed the worktree and the branch, and the next `session ready` makes
    a worktree anew"""
    worktree = stopped_and_retaken_piece(shop, herdr=True)
    _with_pull(shop, worktree)
    shop.double.answer("herdr worktree remove", "worktree remove, of a workspace that isn't there")
    assert _end(shop, herdr=True) == (0, "", "")
    assert not os.path.exists(worktree)
    assert branches(shop) == ["main"]
    code, printed, _ = ready(shop, herdr=True)
    assert (code, os.path.isdir(printed.rstrip("\n"))) == (0, True)


@with_each_tool
def test_end_of_a_worktree_that_the_user_removed_by_hand_clears_the_rest(shop: Bench, herdr: bool):
    """Given a merged piece whose worktree the user removed by hand, with its workspace in herdr
    When sessions runs `session end`
    Then it exits 0, with the branch gone here and on GitHub"""
    worktree = start_piece_forgetting_calls(shop, herdr)
    _with_pull(shop, worktree)
    git(shop.checkout, "worktree", "remove", worktree)
    shop.double.answer("herdr worktree remove", "worktree remove, of a workspace that isn't there")
    assert _end(shop, herdr) == (0, "", "")
    assert (branches(shop), github_branches(shop)) == (["main"], ["main"])
    assert sessions(shop, herdr, "session", "check", SHOP, BRANCH, shop.checkout) == (0, "", "")


def test_end_with_another_word_than_loss_confirmed_is_refused(shop: Bench):
    """Given a session, and `session end` as it was before, with the parts that go
    When sessions runs it with session after the checkout
    Then it exits 1 saying the one word it takes, having removed nothing"""
    worktree = start_piece_forgetting_calls(shop, herdr=False)
    assert _end(shop, False, "session") == (
        1,
        "",
        (
            "sessions: 'session' isn't loss-confirmed, the one word that session end takes after"
            " the checkout, once the user confirmed that the work it named may be lost.\n"
        ),
    )
    assert shop.double.calls() == []
    assert os.path.isdir(worktree)


def test_end_leaves_the_fetch_head_of_the_user_s_checkout_as_it_was(shop: Bench):
    """Given a merged piece, and the user's checkout whose last fetch of their own was of main
    When sessions runs `session end`, which fetches the pull request's commits
    Then FETCH_HEAD there still names what the user fetched"""
    _with_pull(shop, start_piece_forgetting_calls(shop, herdr=False))
    git(shop.checkout, "fetch", "--quiet", "origin", "main")
    fetched = git(shop.checkout, "rev-parse", "FETCH_HEAD")
    assert _end(shop, herdr=False) == (0, "", "")
    assert git(shop.checkout, "rev-parse", "FETCH_HEAD") == fetched
