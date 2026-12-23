"""The unit cases of records' `piece` subcommands, by which every computer knows where each piece
of work stands and what the user settled for it, and a piece runs on one computer at a time."""

from __future__ import annotations

import json
import os
import threading
from typing import Any

import pytest
from private_bench import (
    ARRANGEMENTS,
    BRANCH,
    ENDED,
    EVALUATIONS,
    KNOWLEDGE,
    LATER_PROGRESS,
    PROGRESS,
    RECORD,
    SHOP,
    clone_of,
    computer,
    holding_pushes,
    on_github,
    pushed_by_hand,
    record_of,
    records,
    turning_down,
    unreachable,
)

_OUT_OF_FORM = (
    "isn't a piece's record of dog's, which holds computer, with or without active,"
    " evaluations, arrangements, and progress, and nothing else.\n"
)
_NOTE_FORM = (
    "records: the note must be a JSON object of one or more of evaluations, what the user checks"
    " before the piece's merge, and arrangements, how the piece's work goes, each a list of a"
    " sentence each, and progress, how far the piece got and what's next as a string, such as"
    ' {"progress": "The CSV export is built; its tests come next."}, as'
    " domain/schemas/piece.schema.json gives them.\n"
)
_SENT = (0, f"sent: {RECORD}\n", "")


def _note(
    evaluations: tuple[str, ...] | None = None,
    arrangements: tuple[str, ...] | None = None,
    progress: str | None = None,
) -> str:
    given = {"evaluations": evaluations, "arrangements": arrangements, "progress": progress}
    return json.dumps({field: value for field, value in given.items() if value is not None})


def test_take_of_a_new_piece_puts_its_record_on_github_at_once(github: str, tmp_path: Any):
    """Given a computer named desktop, and no record of the piece lovaizu/shop 12-invoice-csv
    When records runs `piece take` for it there
    Then it exits 0 printing that its record was sent, and GitHub's record names desktop, with no
    evaluation, arrangement, or progress"""
    desktop = computer(github, str(tmp_path), "desktop")
    assert records(desktop, "piece", "take", SHOP, BRANCH) == _SENT
    assert on_github(github, RECORD) == record_of("desktop")


def test_take_again_on_the_computer_that_runs_the_piece_leaves_its_record_as_it_was(
    github: str, tmp_path: Any
):
    """Given a piece that the desktop runs, with its evaluations, arrangements, and progress noted
    When the desktop's next /dog:up runs `piece take` for it
    Then it exits 0 printing that its record was sent, and GitHub's record is as it was"""
    desktop = computer(github, str(tmp_path), "desktop")
    records(desktop, "piece", "take", SHOP, BRANCH)
    records(
        desktop, "piece", "note", SHOP, BRANCH, given=_note(EVALUATIONS, ARRANGEMENTS, PROGRESS)
    )
    assert records(desktop, "piece", "take", SHOP, BRANCH) == _SENT
    assert on_github(github, RECORD) == record_of("desktop", EVALUATIONS, ARRANGEMENTS, PROGRESS)


def test_take_of_a_piece_stopped_on_another_computer_moves_it_here_with_what_it_holds(
    github: str, tmp_path: Any
):
    """Given a piece that /dog:dn stopped on the desktop, with its evaluations, arrangements, and
    progress noted
    When the laptop's /dog:up runs `piece take` for it, with no word of the user's
    Then it exits 0, and GitHub's record names the laptop, with what it held as it was"""
    desktop = computer(github, str(tmp_path), "desktop")
    laptop = computer(github, str(tmp_path), "laptop")
    records(desktop, "piece", "take", SHOP, BRANCH)
    records(
        desktop, "piece", "note", SHOP, BRANCH, given=_note(EVALUATIONS, ARRANGEMENTS, PROGRESS)
    )
    records(desktop, "piece", "stop", SHOP, BRANCH)
    assert records(laptop, "piece", "take", SHOP, BRANCH) == _SENT
    assert on_github(github, RECORD) == record_of("laptop", EVALUATIONS, ARRANGEMENTS, PROGRESS)


def test_take_of_a_piece_that_another_computer_runs_is_refused(github: str, tmp_path: Any):
    """Given a piece that the desktop runs
    When records runs `piece take` for it on the laptop
    Then it exits 1 saying that the desktop runs it until /dog:dn there stops it, and GitHub's
    record still names the desktop"""
    desktop = computer(github, str(tmp_path), "desktop")
    laptop = computer(github, str(tmp_path), "laptop")
    records(desktop, "piece", "take", SHOP, BRANCH)
    assert records(laptop, "piece", "take", SHOP, BRANCH) == (
        1,
        "",
        (
            f"records: {SHOP} {BRANCH} runs on desktop, and moves to this computer only once"
            " /dog:dn there has left all it made on GitHub.\n"
        ),
    )
    assert on_github(github, RECORD) == record_of("desktop")


def test_take_out_of_github_s_reach_is_refused_and_leaves_nothing_to_send(
    github: str, tmp_path: Any
):
    """Given a computer with its clone, and GitHub out of its reach
    When records runs `piece take` there, and later syncs with GitHub in reach
    Then the take exits 2 saying that GitHub can't be reached, and GitHub holds no record of the
    piece after the sync"""
    desktop = computer(github, str(tmp_path), "desktop")
    records(desktop, "repository", "sync")
    with unreachable(github):
        code, printed, said = records(desktop, "piece", "take", SHOP, BRANCH)
    assert (code, printed) == (2, "")
    assert said.startswith(
        "records: GitHub can't be reached, and only GitHub's record says whether another computer"
        " took the piece: "
    )
    records(desktop, "repository", "sync")
    assert on_github(github, RECORD) is None


def test_take_that_github_turns_down_is_refused_and_leaves_nothing_to_send(
    github: str, tmp_path: Any
):
    """Given a computer with its clone, and GitHub turning its pushes down
    When records runs `piece take` there, and later syncs with GitHub taking pushes
    Then the take exits 2 saying that GitHub didn't take the record, and GitHub holds no record of
    the piece after the sync"""
    desktop = computer(github, str(tmp_path), "desktop")
    records(desktop, "repository", "sync")
    with turning_down(github):
        code, printed, said = records(desktop, "piece", "take", SHOP, BRANCH)
    assert (code, printed) == (2, "")
    assert said.startswith(f"records: GitHub didn't take {RECORD}: ")
    records(desktop, "repository", "sync")
    assert on_github(github, RECORD) is None


def test_stop_records_that_the_piece_runs_on_no_computer(github: str, tmp_path: Any):
    """Given a piece that the desktop runs, with its progress noted
    When /dog:dn stops its session there, and records runs `piece stop` for it
    Then it exits 0 printing that its record was sent, and GitHub's record names no computer, with
    the progress as it was"""
    desktop = computer(github, str(tmp_path), "desktop")
    records(desktop, "piece", "take", SHOP, BRANCH)
    records(desktop, "piece", "note", SHOP, BRANCH, given=_note(progress=PROGRESS))
    assert records(desktop, "piece", "stop", SHOP, BRANCH) == _SENT
    assert on_github(github, RECORD) == record_of(None, progress=PROGRESS)


def test_stop_on_a_computer_after_another_took_the_piece_is_refused(github: str, tmp_path: Any):
    """Given a piece that the laptop took once /dog:dn stopped it on the desktop
    When the desktop runs `piece stop` for it
    Then it exits 1 saying that the laptop runs it, and GitHub's record still names the laptop"""
    desktop = computer(github, str(tmp_path), "desktop")
    laptop = computer(github, str(tmp_path), "laptop")
    records(desktop, "piece", "take", SHOP, BRANCH)
    records(desktop, "piece", "stop", SHOP, BRANCH)
    records(laptop, "piece", "take", SHOP, BRANCH)
    assert records(desktop, "piece", "stop", SHOP, BRANCH) == (
        1,
        "",
        f"records: {SHOP} {BRANCH} runs on laptop, not on this computer, desktop.\n",
    )
    assert on_github(github, RECORD) == record_of("laptop")


def test_stop_of_a_piece_that_runs_on_no_computer_is_refused(github: str, tmp_path: Any):
    """Given a piece that /dog:dn stopped on the desktop
    When records runs `piece stop` for it again
    Then it exits 1 saying that it was stopped and to take it first, and GitHub's record still
    names no computer"""
    desktop = computer(github, str(tmp_path), "desktop")
    records(desktop, "piece", "take", SHOP, BRANCH)
    records(desktop, "piece", "stop", SHOP, BRANCH)
    assert records(desktop, "piece", "stop", SHOP, BRANCH) == (
        1,
        "",
        f"records: {SHOP} {BRANCH} was stopped and runs on no computer: take it first.\n",
    )
    assert on_github(github, RECORD) == record_of(None)


def test_stop_of_a_piece_with_no_record_is_refused(github: str, tmp_path: Any):
    """Given a computer, and no record of the piece
    When records runs `piece stop` for it
    Then it exits 1 saying that the piece isn't under way, and GitHub holds no record of it"""
    desktop = computer(github, str(tmp_path), "desktop")
    assert records(desktop, "piece", "stop", SHOP, BRANCH) == (
        1,
        "",
        f"records: {SHOP} {BRANCH} isn't under way: take it first.\n",
    )
    assert on_github(github, RECORD) is None


def test_the_computer_keeps_its_first_name_while_the_network_renames_its_host(
    github: str, tmp_path: Any
):
    """Given a piece that the desktop took while its host was named desktop.local
    When its host is named desktop-2.lan, and records runs `piece stop` for it there
    Then it exits 0, as the record still names this computer"""
    desktop = computer(github, str(tmp_path), "desktop")
    records(desktop, "piece", "take", SHOP, BRANCH)
    renamed = desktop._replace(hostname="desktop-2.lan")
    assert records(renamed, "piece", "stop", SHOP, BRANCH) == _SENT


@pytest.mark.parametrize(
    "stopped",
    [pytest.param(False, id="it runs here"), pytest.param(True, id="it was stopped")],
)
def test_deactivate_records_the_piece_inactive_on_no_computer(
    github: str, tmp_path: Any, stopped: bool
):
    """Given a piece whose session the user had stopped to set it aside, or that /dog:dn stopped
    before, with its progress noted
    When records runs `piece deactivate` for it
    Then it exits 0 printing that its record was sent, and GitHub's record says that it's inactive
    and names no computer, with the progress as it was"""
    desktop = computer(github, str(tmp_path), "desktop")
    records(desktop, "piece", "take", SHOP, BRANCH)
    records(desktop, "piece", "note", SHOP, BRANCH, given=_note(progress=PROGRESS))
    if stopped:
        records(desktop, "piece", "stop", SHOP, BRANCH)
    assert records(desktop, "piece", "deactivate", SHOP, BRANCH) == _SENT
    assert on_github(github, RECORD) == record_of(None, progress=PROGRESS, active=False)


@pytest.mark.parametrize("act", ["deactivate", "activate"])
def test_a_piece_that_another_computer_runs_is_set_aside_or_taken_up_only_there(
    github: str, tmp_path: Any, act: str
):
    """Given a piece that the desktop runs
    When records runs `piece deactivate` or `piece activate` for it on the laptop
    Then it exits 1 naming the desktop, and GitHub's record is as it was"""
    desktop = computer(github, str(tmp_path), "desktop")
    laptop = computer(github, str(tmp_path), "laptop")
    records(desktop, "piece", "take", SHOP, BRANCH)
    assert records(laptop, "piece", act, SHOP, BRANCH) == (
        1,
        "",
        f"records: {SHOP} {BRANCH} runs on desktop, not on this computer, laptop.\n",
    )
    assert on_github(github, RECORD) == record_of("desktop")


def test_deactivate_out_of_github_s_reach_leaves_the_piece_active(github: str, tmp_path: Any):
    """Given a piece that /dog:dn stopped on the desktop, and GitHub out of its reach
    When records runs `piece deactivate` for it, and later syncs with GitHub in reach
    Then the deactivate exits 2, and GitHub's record is still an active piece's"""
    desktop = computer(github, str(tmp_path), "desktop")
    records(desktop, "piece", "take", SHOP, BRANCH)
    records(desktop, "piece", "stop", SHOP, BRANCH)
    with unreachable(github):
        code, printed, _ = records(desktop, "piece", "deactivate", SHOP, BRANCH)
    assert (code, printed) == (2, "")
    records(desktop, "repository", "sync")
    assert on_github(github, RECORD) == record_of(None)


def test_take_of_an_inactive_piece_is_refused_on_any_computer(github: str, tmp_path: Any):
    """Given a piece that the user set aside on the desktop
    When the laptop runs `piece take` for it
    Then it exits 1 saying to activate it once the user takes it up again, and GitHub's record is
    still an inactive piece's, on no computer"""
    desktop = computer(github, str(tmp_path), "desktop")
    laptop = computer(github, str(tmp_path), "laptop")
    records(desktop, "piece", "take", SHOP, BRANCH)
    records(desktop, "piece", "deactivate", SHOP, BRANCH)
    assert records(laptop, "piece", "take", SHOP, BRANCH) == (
        1,
        "",
        (
            f"records: {SHOP} {BRANCH} is inactive, and runs on no computer until the user takes it"
            " up again: once they do, run records piece activate first.\n"
        ),
    )
    assert on_github(github, RECORD) == record_of(None, active=False)


def test_activate_of_a_piece_set_aside_on_another_computer_lets_this_one_take_it(
    github: str, tmp_path: Any
):
    """Given a piece that the user set aside on the desktop, with its progress noted
    When the user takes it up again on the laptop, which runs `piece activate`, then `piece take`
    Then both exit 0, and GitHub's record is an active piece's that the laptop runs, with the
    progress as it was"""
    desktop = computer(github, str(tmp_path), "desktop")
    laptop = computer(github, str(tmp_path), "laptop")
    records(desktop, "piece", "take", SHOP, BRANCH)
    records(desktop, "piece", "note", SHOP, BRANCH, given=_note(progress=PROGRESS))
    records(desktop, "piece", "deactivate", SHOP, BRANCH)
    assert records(laptop, "piece", "activate", SHOP, BRANCH) == _SENT
    assert on_github(github, RECORD) == record_of(None, progress=PROGRESS)
    assert records(laptop, "piece", "take", SHOP, BRANCH) == _SENT
    assert on_github(github, RECORD) == record_of("laptop", progress=PROGRESS)


def test_a_record_that_says_nothing_of_being_active_is_an_active_piece_s(
    github: str, tmp_path: Any
):
    """Given a piece's record as dog kept it before it set pieces aside, on no computer
    When records runs `piece take` for it
    Then it exits 0, and GitHub's record is an active piece's that this computer runs"""
    pushed_by_hand(github, str(tmp_path), RECORD, '{"computer": null}')
    desktop = computer(github, str(tmp_path), "desktop")
    assert records(desktop, "piece", "take", SHOP, BRANCH) == _SENT
    assert on_github(github, RECORD) == record_of("desktop")


def test_has_ended_tells_a_piece_that_ended_on_another_computer(github: str, tmp_path: Any):
    """Given a piece that ended on the desktop, and the laptop, which synced since
    When records runs `piece has-ended` for it on the laptop
    Then it exits 0 printing that it ended"""
    desktop = computer(github, str(tmp_path), "desktop")
    laptop = computer(github, str(tmp_path), "laptop")
    records(desktop, "piece", "take", SHOP, BRANCH)
    records(desktop, "piece", "end", SHOP, BRANCH)
    records(laptop, "repository", "sync")
    assert records(laptop, "piece", "has-ended", SHOP, BRANCH) == (
        0,
        f"ended: {SHOP} {BRANCH}\n",
        "",
    )


def test_has_ended_tells_a_piece_that_never_started(github: str, tmp_path: Any):
    """Given no record of the piece, under way or ended
    When records runs `piece has-ended` for it
    Then it exits 0 printing that it hasn't ended"""
    desktop = computer(github, str(tmp_path), "desktop")
    assert records(desktop, "piece", "has-ended", SHOP, BRANCH) == (
        0,
        f"not ended: {SHOP} {BRANCH}\n",
        "",
    )


@pytest.mark.parametrize(
    "stopped",
    [pytest.param(False, id="it runs here"), pytest.param(True, id="it runs on no computer")],
)
def test_end_moves_the_piece_s_record_to_archive(github: str, tmp_path: Any, stopped: bool):
    """Given a piece that the desktop runs, or that /dog:dn stopped, with its progress noted
    When its pull request is merged, and records runs `piece end` for it on the desktop
    Then it exits 0 printing that its record was sent to archive/, and GitHub holds the record in
    archive/ alone, as it was"""
    desktop = computer(github, str(tmp_path), "desktop")
    records(desktop, "piece", "take", SHOP, BRANCH)
    records(desktop, "piece", "note", SHOP, BRANCH, given=_note(progress=PROGRESS))
    if stopped:
        records(desktop, "piece", "stop", SHOP, BRANCH)
    assert records(desktop, "piece", "end", SHOP, BRANCH) == (0, f"sent: {ENDED}\n", "")
    held = record_of(None if stopped else "desktop", progress=PROGRESS)
    assert (on_github(github, RECORD), on_github(github, ENDED)) == (None, held)


def test_end_of_a_piece_that_another_computer_runs_is_refused(github: str, tmp_path: Any):
    """Given a piece that the desktop runs
    When records runs `piece end` for it on the laptop
    Then it exits 1 saying that the desktop runs it, and GitHub's record stays under way"""
    desktop = computer(github, str(tmp_path), "desktop")
    laptop = computer(github, str(tmp_path), "laptop")
    records(desktop, "piece", "take", SHOP, BRANCH)
    assert records(laptop, "piece", "end", SHOP, BRANCH) == (
        1,
        "",
        f"records: {SHOP} {BRANCH} runs on desktop, not on this computer, laptop.\n",
    )
    assert (on_github(github, RECORD), on_github(github, ENDED)) == (record_of("desktop"), None)


def test_end_of_a_piece_with_no_record_is_refused(github: str, tmp_path: Any):
    """Given a computer, and no record of the piece
    When records runs `piece end` for it
    Then it exits 1 saying that the piece isn't under way"""
    desktop = computer(github, str(tmp_path), "desktop")
    assert records(desktop, "piece", "end", SHOP, BRANCH) == (
        1,
        "",
        f"records: {SHOP} {BRANCH} isn't under way: take it first.\n",
    )


@pytest.mark.parametrize(
    ("repository", "branch", "wrong"),
    [
        pytest.param(
            "shop",
            BRANCH,
            "'shop' isn't a repository of GitHub's, as <owner>/<name>, such as lovaizu/shop",
            id="a repository without its owner",
        ),
        pytest.param(
            SHOP,
            "../../x",
            "'../../x' isn't a branch's name, such as 12-invoice-csv",
            id="a branch that leads out of work/",
        ),
    ],
)
def test_a_piece_named_out_of_form_is_refused(
    github: str, tmp_path: Any, repository: str, branch: str, wrong: str
):
    """Given a repository without its owner, or a branch whose name leads out of work/
    When records runs `piece take` for it
    Then it exits 1 saying what's wrong"""
    desktop = computer(github, str(tmp_path), "desktop")
    assert records(desktop, "piece", "take", repository, branch) == (1, "", f"records: {wrong}.\n")


@pytest.mark.parametrize(
    "held",
    [
        pytest.param("{", id="not JSON"),
        pytest.param('{"progress": null}', id="no computer"),
        pytest.param('{"computer": null, "said": "直して"}', id="a field that the form hasn't"),
        pytest.param('{"computer": ""}', id="an empty computer"),
        pytest.param('{"computer": null, "active": "no"}', id="active as a word"),
        pytest.param('{"computer": null, "evaluations": "Opens."}', id="evaluations as one string"),
        pytest.param('{"computer": null, "arrangements": [""]}', id="an empty arrangement"),
        pytest.param('{"computer": null, "progress": ""}', id="empty progress"),
    ],
)
def test_a_record_out_of_form_on_github_stops_the_take(github: str, tmp_path: Any, held: str):
    """Given GitHub holding a record of the piece out of the form that records writes, as another
    writer put it
    When records runs `piece take` for it
    Then it exits 2 saying that the record isn't one of dog's, and where it lies"""
    pushed_by_hand(github, str(tmp_path), RECORD, held)
    desktop = computer(github, str(tmp_path), "desktop")
    path = os.path.join(clone_of(desktop), RECORD)
    assert records(desktop, "piece", "take", SHOP, BRANCH) == (
        2,
        "",
        f"records: {path} {_OUT_OF_FORM}",
    )


def test_list_with_no_piece_under_way_prints_nothing(github: str, tmp_path: Any):
    """Given a computer, and no piece under way
    When records runs `piece list` there
    Then it exits 0 printing nothing"""
    desktop = computer(github, str(tmp_path), "desktop")
    assert records(desktop, "piece", "list") == (0, "", "")


def test_list_prints_each_piece_under_way_with_where_it_stands(github: str, tmp_path: Any):
    """Given lovaizu/shop 12-invoice-csv that the desktop runs, its evaluations, arrangements, and
    progress noted, and lovaizu/blog feature/rss, whose branch holds a slash, stopped by /dog:dn
    When records runs `piece list` on the laptop
    Then it exits 0 printing a JSON line for each piece, by repository and branch, with the
    computer that runs it or null, that it's active, and its evaluations, arrangements, and
    progress, none for the piece that has none noted"""
    desktop = computer(github, str(tmp_path), "desktop")
    laptop = computer(github, str(tmp_path), "laptop")
    records(desktop, "piece", "take", SHOP, BRANCH)
    records(
        desktop,
        "piece",
        "note",
        SHOP,
        BRANCH,
        given=_note(EVALUATIONS, ARRANGEMENTS[:1], PROGRESS),
    )
    records(desktop, "piece", "take", "lovaizu/blog", "feature/rss")
    records(desktop, "piece", "stop", "lovaizu/blog", "feature/rss")
    assert records(laptop, "piece", "list") == (
        0,
        (
            '{"repository": "lovaizu/blog", "branch": "feature/rss", "computer": null,'
            ' "active": true, "evaluations": [], "arrangements": [], "progress": null}\n'
            f'{{"repository": "{SHOP}", "branch": "{BRANCH}", "computer": "desktop",'
            f' "active": true, "evaluations": {json.dumps(list(EVALUATIONS))},'
            f' "arrangements": ["{ARRANGEMENTS[0]}"], "progress": "{PROGRESS}"}}\n'
        ),
        "",
    )


def test_list_says_that_a_piece_set_aside_on_another_computer_is_inactive(
    github: str, tmp_path: Any
):
    """Given a piece that the user set aside on the desktop, with its progress noted
    When records runs `piece list` on the laptop, which synced since
    Then it exits 0 printing the piece as inactive, on no computer, with its progress"""
    desktop = computer(github, str(tmp_path), "desktop")
    laptop = computer(github, str(tmp_path), "laptop")
    records(desktop, "piece", "take", SHOP, BRANCH)
    records(desktop, "piece", "note", SHOP, BRANCH, given=_note(progress=PROGRESS))
    records(desktop, "piece", "deactivate", SHOP, BRANCH)
    records(laptop, "repository", "sync")
    assert records(laptop, "piece", "list") == (
        0,
        (
            f'{{"repository": "{SHOP}", "branch": "{BRANCH}", "computer": null,'
            f' "active": false, "evaluations": [], "arrangements": [], "progress": "{PROGRESS}"}}\n'
        ),
        "",
    )


def test_list_leaves_out_each_ended_piece(github: str, tmp_path: Any):
    """Given a piece that ended on the desktop
    When records runs `piece list` there
    Then it exits 0 printing nothing"""
    desktop = computer(github, str(tmp_path), "desktop")
    records(desktop, "piece", "take", SHOP, BRANCH)
    records(desktop, "piece", "end", SHOP, BRANCH)
    assert records(desktop, "piece", "list") == (0, "", "")


def test_a_record_out_of_form_on_github_stops_the_list(github: str, tmp_path: Any):
    """Given GitHub holding a record of the piece that isn't JSON, as another writer put it
    When records runs `piece list` on a computer that synced with GitHub
    Then it exits 2 saying that the record isn't one of dog's, and where it lies"""
    pushed_by_hand(github, str(tmp_path), RECORD, "{")
    desktop = computer(github, str(tmp_path), "desktop")
    records(desktop, "repository", "sync")
    path = os.path.join(clone_of(desktop), RECORD)
    assert records(desktop, "piece", "list") == (2, "", f"records: {path} {_OUT_OF_FORM}")


def test_a_file_in_work_named_by_no_repository_and_branch_stops_the_list(
    github: str, tmp_path: Any
):
    """Given GitHub holding work/lovaizu/notes.md, as another writer put it
    When records runs `piece list` on a computer that synced with GitHub
    Then it exits 2 saying that the file isn't named as a piece's record, and where it lies"""
    pushed_by_hand(github, str(tmp_path), "work/lovaizu/notes.md", "notes\n")
    desktop = computer(github, str(tmp_path), "desktop")
    records(desktop, "repository", "sync")
    path = os.path.join(clone_of(desktop), "work", "lovaizu", "notes.md")
    assert records(desktop, "piece", "list") == (
        2,
        "",
        (
            f"records: {path} isn't a piece's record of dog's, which lies at"
            " work/<owner>/<repository>/<branch>.json.\n"
        ),
    )


def test_a_write_waits_for_the_one_under_way_on_the_same_computer(github: str, tmp_path: Any):
    """Given a computer whose keep of the knowledge is under way, held in its push to GitHub
    When records runs `piece take` there meanwhile
    Then the take waits until the keep ends, and then exits 0 too"""
    desktop = computer(github, str(tmp_path), "desktop")
    records(desktop, "repository", "sync")
    answers: list[tuple[int, str, str]] = []
    with holding_pushes(github) as release:
        keep = threading.Thread(
            target=lambda: answers.append(records(desktop, "knowledge", "keep", given=KNOWLEDGE))
        )
        keep.start()
        release.wait_for_push()
        take = threading.Thread(
            target=lambda: answers.append(records(desktop, "piece", "take", SHOP, BRANCH))
        )
        take.start()
        take.join(0.5)
        assert answers == []
        release()
        keep.join()
        take.join()
    assert answers == [(0, "sent: knowledge.json\n", ""), _SENT]


def test_note_puts_the_piece_s_evaluations_arrangements_and_progress_on_github(
    github: str, tmp_path: Any
):
    """Given a piece that the desktop runs
    When dog notes its evaluations, arrangements, and progress by `piece note` there
    Then it exits 0 printing that its record was sent, and GitHub's record holds them"""
    desktop = computer(github, str(tmp_path), "desktop")
    records(desktop, "piece", "take", SHOP, BRANCH)
    note = _note(EVALUATIONS, ARRANGEMENTS, PROGRESS)
    assert records(desktop, "piece", "note", SHOP, BRANCH, given=note) == _SENT
    assert on_github(github, RECORD) == record_of("desktop", EVALUATIONS, ARRANGEMENTS, PROGRESS)


@pytest.mark.parametrize(
    ("note", "record"),
    [
        pytest.param(
            _note(progress=LATER_PROGRESS),
            record_of("desktop", EVALUATIONS, ARRANGEMENTS, LATER_PROGRESS),
            id="progress",
        ),
        pytest.param(
            _note(arrangements=ARRANGEMENTS[1:]),
            record_of("desktop", EVALUATIONS, ARRANGEMENTS[1:], PROGRESS),
            id="arrangements",
        ),
        pytest.param(
            _note(evaluations=()),
            record_of("desktop", (), ARRANGEMENTS, PROGRESS),
            id="evaluations",
        ),
    ],
)
def test_note_of_one_field_replaces_it_and_keeps_the_others(
    github: str, tmp_path: Any, note: str, record: str
):
    """Given a piece that the desktop runs, with its evaluations, arrangements, and progress noted
    When dog notes its progress alone, its arrangements alone, one fewer, or its evaluations alone,
    none, as the user dropped the one
    Then it exits 0, and GitHub's record holds the field noted, with the others as they were"""
    desktop = computer(github, str(tmp_path), "desktop")
    records(desktop, "piece", "take", SHOP, BRANCH)
    records(
        desktop, "piece", "note", SHOP, BRANCH, given=_note(EVALUATIONS, ARRANGEMENTS, PROGRESS)
    )
    assert records(desktop, "piece", "note", SHOP, BRANCH, given=note) == _SENT
    assert on_github(github, RECORD) == record


def test_note_of_a_stopped_piece_keeps_it_on_no_computer(github: str, tmp_path: Any):
    """Given a piece that /dog:dn stopped on the desktop
    When the user settles a new evaluation, and dog notes it by `piece note` on the laptop
    Then it exits 0, and GitHub's record holds the evaluation and still names no computer"""
    desktop = computer(github, str(tmp_path), "desktop")
    laptop = computer(github, str(tmp_path), "laptop")
    records(desktop, "piece", "take", SHOP, BRANCH)
    records(desktop, "piece", "stop", SHOP, BRANCH)
    assert records(laptop, "piece", "note", SHOP, BRANCH, given=_note(EVALUATIONS)) == _SENT
    assert on_github(github, RECORD) == record_of(None, EVALUATIONS)


def test_note_on_a_computer_after_another_took_the_piece_is_refused(github: str, tmp_path: Any):
    """Given a piece that /dog:dn stopped on the desktop, which the laptop took since
    When dog notes its progress by `piece note` on the desktop, whose clone last saw it stopped
    Then it exits 1 saying that the laptop runs it, and GitHub's record is as the laptop left it"""
    desktop = computer(github, str(tmp_path), "desktop")
    laptop = computer(github, str(tmp_path), "laptop")
    records(desktop, "piece", "take", SHOP, BRANCH)
    records(desktop, "piece", "stop", SHOP, BRANCH)
    records(laptop, "piece", "take", SHOP, BRANCH)
    assert records(desktop, "piece", "note", SHOP, BRANCH, given=_note(progress=PROGRESS)) == (
        1,
        "",
        f"records: {SHOP} {BRANCH} runs on laptop, not on this computer, desktop.\n",
    )
    assert on_github(github, RECORD) == record_of("laptop")


def test_note_of_a_piece_with_no_record_is_refused(github: str, tmp_path: Any):
    """Given a computer, and no record of the piece
    When dog notes its progress by `piece note`
    Then it exits 1 saying that the piece isn't under way, and GitHub holds no record of it"""
    desktop = computer(github, str(tmp_path), "desktop")
    assert records(desktop, "piece", "note", SHOP, BRANCH, given=_note(progress=PROGRESS)) == (
        1,
        "",
        f"records: {SHOP} {BRANCH} isn't under way: take it first.\n",
    )
    assert on_github(github, RECORD) is None


@pytest.mark.parametrize(
    "given",
    [
        pytest.param(f'["{PROGRESS}"]', id="a list, not an object"),
        pytest.param("{}", id="no field"),
        pytest.param(
            f'{{"progress": "{PROGRESS}", "said": "直して"}}', id="a field that the form hasn't"
        ),
        pytest.param(f'{{"evaluations": "{EVALUATIONS[0]}"}}', id="evaluations as one string"),
        pytest.param('{"evaluations": [1]}', id="an evaluation that isn't a string"),
        pytest.param(f'{{"arrangements": "{ARRANGEMENTS[0]}"}}', id="arrangements as one string"),
        pytest.param(f'{{"arrangements": ["{ARRANGEMENTS[0]}", ""]}}', id="an empty arrangement"),
        pytest.param('{"progress": ""}', id="empty progress"),
        pytest.param('{"progress": null}', id="progress of null"),
        pytest.param(f'{{"progress": ["{PROGRESS}"]}}', id="progress as a list"),
    ],
)
def test_note_out_of_its_form_is_refused(github: str, tmp_path: Any, given: str):
    """Given a piece that the desktop runs, and a note that isn't an object of one or more of
    evaluations and arrangements as lists of non-empty strings and progress as a non-empty string,
    alone
    When dog notes it by `piece note`
    Then it exits 1 saying the form, and GitHub's record is as it was"""
    desktop = computer(github, str(tmp_path), "desktop")
    records(desktop, "piece", "take", SHOP, BRANCH)
    assert records(desktop, "piece", "note", SHOP, BRANCH, given=given) == (1, "", _NOTE_FORM)
    assert on_github(github, RECORD) == record_of("desktop")


def test_note_that_isn_t_json_is_refused(github: str, tmp_path: Any):
    """Given a piece that the desktop runs, and its progress as plain words, not JSON
    When dog notes it by `piece note`
    Then it exits 1 saying the note isn't JSON, and GitHub's record is as it was"""
    desktop = computer(github, str(tmp_path), "desktop")
    records(desktop, "piece", "take", SHOP, BRANCH)
    code, printed, said = records(desktop, "piece", "note", SHOP, BRANCH, given=PROGRESS)
    assert (code, printed) == (1, "")
    assert said.startswith("records: the note isn't JSON: ")
    assert on_github(github, RECORD) == record_of("desktop")


def test_note_that_holds_a_secret_is_refused(github: str, tmp_path: Any):
    """Given a piece that the desktop runs, and an evaluation on the note's third line that holds a
    GitHub token
    When dog notes it by `piece note`
    Then it exits 1 naming the kind of secret and its line, without the secret, and GitHub's
    record is as it was"""
    desktop = computer(github, str(tmp_path), "desktop")
    records(desktop, "piece", "take", SHOP, BRANCH)
    given = (
        '{\n  "evaluations": [\n'
        '    "Pushes with GH_TOKEN=ghp_0123456789abcdefghijABCDEFGHIJ012345."\n  ]\n}\n'
    )
    assert records(desktop, "piece", "note", SHOP, BRANCH, given=given) == (
        1,
        "",
        (
            "records: the note holds what looks like a GitHub token on line 3, and dog keeps no"
            " secret in the private repository. Write the note without it.\n"
        ),
    )
    assert on_github(github, RECORD) == record_of("desktop")
