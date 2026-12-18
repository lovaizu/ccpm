"""The unit cases of records' `piece` subcommands, by which every computer knows where each piece
of work stands, and a piece runs on one computer at a time."""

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
    record_before_notes,
    record_of,
    records,
    turning_down,
    unreachable,
)

_OUT_OF_FORM = (
    "isn't a piece's record of pair's, which holds computer, waiting, and pushed, with or without"
    " arrangements and progress, and nothing else.\n"
)
_NOTE_FORM = (
    "records: the note must be a JSON object of arrangements, how pair handles the piece as a list"
    " of a sentence each, progress, how far the piece got and what's next as a string, or both,"
    ' such as {"progress": "The CSV export is built; its tests come next."}, as'
    " domain/schemas/piece.schema.json gives them.\n"
)


def _note(arrangements: tuple[str, ...] | None = None, progress: str | None = None) -> str:
    given = {"arrangements": arrangements, "progress": progress}
    return json.dumps({field: value for field, value in given.items() if value is not None})


def test_take_of_a_new_piece_puts_its_record_on_github_at_once(github: str, tmp_path: Any):
    """Given a computer named desktop, and no record of the piece lovaizu/shop 12-invoice-csv
    When records runs `piece take` for it there
    Then it exits 0 printing that its record was sent, and GitHub's record names desktop, not
    waiting on its user, with nothing unpushed"""
    desktop = computer(github, str(tmp_path), "desktop")
    assert records(desktop, "piece", "take", SHOP, BRANCH) == (0, f"sent: {RECORD}\n", "")
    assert on_github(github, RECORD) == record_of("desktop", waiting=False, pushed=True)


def test_take_again_on_the_computer_that_runs_the_piece_leaves_its_record_as_it_was(
    github: str, tmp_path: Any
):
    """Given a piece that the desktop runs, waiting on its user with all it made pushed
    When the desktop's next conversation of pair runs `piece take` for it
    Then it exits 0 printing that its record was sent, and GitHub's record is as it was"""
    desktop = computer(github, str(tmp_path), "desktop")
    records(desktop, "piece", "take", SHOP, BRANCH)
    records(desktop, "piece", "wait", SHOP, BRANCH, "pushed")
    assert records(desktop, "piece", "take", SHOP, BRANCH) == (0, f"sent: {RECORD}\n", "")
    assert on_github(github, RECORD) == record_of("desktop", waiting=True, pushed=True)


def test_wait_records_that_the_piece_waits_on_its_user_with_all_it_made_pushed(
    github: str, tmp_path: Any
):
    """Given a piece that the desktop runs
    When a turn of its session ends there with all it made pushed, and records runs `piece wait`
    with pushed
    Then it exits 0 printing that its record was sent, and GitHub's record says it waits on its
    user with all it made pushed"""
    desktop = computer(github, str(tmp_path), "desktop")
    records(desktop, "piece", "take", SHOP, BRANCH)
    assert records(desktop, "piece", "wait", SHOP, BRANCH, "pushed") == (
        0,
        f"sent: {RECORD}\n",
        "",
    )
    assert on_github(github, RECORD) == record_of("desktop", waiting=True, pushed=True)


def test_take_of_a_piece_that_waits_on_another_computer_with_all_pushed_moves_it_here(
    github: str, tmp_path: Any
):
    """Given a piece that the desktop runs, waiting on its user with all it made pushed
    When the user says to move it, and records runs `piece take` for it on the laptop
    Then it exits 0 printing that its record was sent, and GitHub's record names the laptop, still
    waiting on its user with all it made pushed"""
    desktop = computer(github, str(tmp_path), "desktop")
    laptop = computer(github, str(tmp_path), "laptop")
    records(desktop, "piece", "take", SHOP, BRANCH)
    records(desktop, "piece", "wait", SHOP, BRANCH, "pushed")
    assert records(laptop, "piece", "take", SHOP, BRANCH) == (0, f"sent: {RECORD}\n", "")
    assert on_github(github, RECORD) == record_of("laptop", waiting=True, pushed=True)


@pytest.mark.parametrize(
    ("ended", "record"),
    [
        pytest.param((), record_of("desktop", waiting=False, pushed=True), id="its turn runs"),
        pytest.param(
            ("unpushed",),
            record_of("desktop", waiting=True, pushed=False),
            id="it waits with what it made unpushed",
        ),
    ],
)
def test_take_of_a_piece_that_another_computer_hasn_t_left_whole_is_refused(
    github: str, tmp_path: Any, ended: tuple[str, ...], record: str
):
    """Given a piece that the desktop runs, whose turn runs, or that waits on its user with what it
    made unpushed
    When records runs `piece take` for it on the laptop
    Then it exits 1 saying that the desktop runs it, and GitHub's record is as it was"""
    desktop = computer(github, str(tmp_path), "desktop")
    laptop = computer(github, str(tmp_path), "laptop")
    records(desktop, "piece", "take", SHOP, BRANCH)
    for pushed in ended:
        records(desktop, "piece", "wait", SHOP, BRANCH, pushed)
    assert records(laptop, "piece", "take", SHOP, BRANCH) == (
        1,
        "",
        (
            f"records: {SHOP} {BRANCH} runs on desktop, and moves only once it waits on its user"
            " with all it made pushed.\n"
        ),
    )
    assert on_github(github, RECORD) == record


def test_stop_records_that_the_piece_runs_on_no_computer_with_all_it_made_pushed(
    github: str, tmp_path: Any
):
    """Given a piece whose turn runs on the desktop
    When /pair:dn stops its session there once all it made is pushed, and records runs
    `piece stop` for it
    Then it exits 0 printing that its record was sent, and GitHub's record names no computer, not
    waiting on its user, with all it made pushed"""
    desktop = computer(github, str(tmp_path), "desktop")
    records(desktop, "piece", "take", SHOP, BRANCH)
    records(desktop, "piece", "run", SHOP, BRANCH)
    assert records(desktop, "piece", "stop", SHOP, BRANCH) == (0, f"sent: {RECORD}\n", "")
    assert on_github(github, RECORD) == record_of(None, waiting=False, pushed=True)


def test_take_of_a_piece_stopped_on_another_computer_moves_it_here(github: str, tmp_path: Any):
    """Given a piece whose turn ran on the desktop until /pair:dn stopped it there
    When the laptop's /pair:up runs `piece take` for it, with no word of the user's
    Then it exits 0 printing that its record was sent, and GitHub's record names the laptop, not
    waiting on its user, with all it made pushed"""
    desktop = computer(github, str(tmp_path), "desktop")
    laptop = computer(github, str(tmp_path), "laptop")
    records(desktop, "piece", "take", SHOP, BRANCH)
    records(desktop, "piece", "run", SHOP, BRANCH)
    records(desktop, "piece", "stop", SHOP, BRANCH)
    assert records(laptop, "piece", "take", SHOP, BRANCH) == (0, f"sent: {RECORD}\n", "")
    assert on_github(github, RECORD) == record_of("laptop", waiting=False, pushed=True)


def test_stop_on_a_computer_after_another_took_the_piece_is_refused(github: str, tmp_path: Any):
    """Given a piece that the laptop took from the desktop
    When the desktop's /pair:dn runs `piece stop` for it there
    Then it exits 1 saying that the laptop runs it, and GitHub's record still names the laptop"""
    desktop = computer(github, str(tmp_path), "desktop")
    laptop = computer(github, str(tmp_path), "laptop")
    records(desktop, "piece", "take", SHOP, BRANCH)
    records(desktop, "piece", "wait", SHOP, BRANCH, "pushed")
    records(laptop, "piece", "take", SHOP, BRANCH)
    assert records(desktop, "piece", "stop", SHOP, BRANCH) == (
        1,
        "",
        f"records: {SHOP} {BRANCH} runs on laptop, not on this computer, desktop.\n",
    )
    assert on_github(github, RECORD) == record_of("laptop", waiting=True, pushed=True)


def test_run_of_a_stopped_piece_before_its_take_is_refused(github: str, tmp_path: Any):
    """Given a piece that /pair:dn stopped on the desktop
    When records runs `piece run` for it there before any computer takes it
    Then it exits 1 saying that it was stopped and runs on no computer, and GitHub's record still
    names no computer"""
    desktop = computer(github, str(tmp_path), "desktop")
    records(desktop, "piece", "take", SHOP, BRANCH)
    records(desktop, "piece", "stop", SHOP, BRANCH)
    assert records(desktop, "piece", "run", SHOP, BRANCH) == (
        1,
        "",
        f"records: {SHOP} {BRANCH} was stopped and runs on no computer: take it first.\n",
    )
    assert on_github(github, RECORD) == record_of(None, waiting=False, pushed=True)


def test_run_on_the_computer_that_runs_the_piece_puts_its_turn_on_github_at_once(
    github: str, tmp_path: Any
):
    """Given a piece that the desktop runs, waiting on its user with all it made pushed
    When a turn of its session starts there, and records runs `piece run` for it
    Then it exits 0 printing that its record was sent, and GitHub's record says that it doesn't
    wait on its user, and that what it makes isn't pushed"""
    desktop = computer(github, str(tmp_path), "desktop")
    records(desktop, "piece", "take", SHOP, BRANCH)
    records(desktop, "piece", "wait", SHOP, BRANCH, "pushed")
    assert records(desktop, "piece", "run", SHOP, BRANCH) == (0, f"sent: {RECORD}\n", "")
    assert on_github(github, RECORD) == record_of("desktop", waiting=False, pushed=False)


def test_run_on_a_computer_after_another_took_the_piece_is_refused(github: str, tmp_path: Any):
    """Given a piece that the laptop took from the desktop
    When a turn of its session on the desktop starts, and records runs `piece run` for it there
    Then it exits 1 saying that the laptop runs it, and GitHub's record still names the laptop"""
    desktop = computer(github, str(tmp_path), "desktop")
    laptop = computer(github, str(tmp_path), "laptop")
    records(desktop, "piece", "take", SHOP, BRANCH)
    records(desktop, "piece", "wait", SHOP, BRANCH, "pushed")
    records(laptop, "piece", "take", SHOP, BRANCH)
    assert records(desktop, "piece", "run", SHOP, BRANCH) == (
        1,
        "",
        f"records: {SHOP} {BRANCH} runs on laptop, not on this computer, desktop.\n",
    )
    assert on_github(github, RECORD) == record_of("laptop", waiting=True, pushed=True)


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


def test_end_moves_the_piece_s_record_to_archive(github: str, tmp_path: Any):
    """Given a piece that the desktop runs, waiting on its user with all it made pushed
    When it merges, and records runs `piece end` for it there
    Then it exits 0 printing that its record was sent to archive/, and GitHub holds the record in
    archive/ alone"""
    desktop = computer(github, str(tmp_path), "desktop")
    records(desktop, "piece", "take", SHOP, BRANCH)
    records(desktop, "piece", "wait", SHOP, BRANCH, "pushed")
    assert records(desktop, "piece", "end", SHOP, BRANCH) == (0, f"sent: {ENDED}\n", "")
    assert (on_github(github, RECORD), on_github(github, ENDED)) == (
        None,
        record_of("desktop", waiting=True, pushed=True),
    )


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
        pytest.param(
            '{"computer": null, "waiting": false, "pushed": true, "arrangements": "Rebuilds."}',
            id="arrangements as one string",
        ),
    ],
)
def test_a_record_out_of_form_on_github_stops_the_take(github: str, tmp_path: Any, held: str):
    """Given GitHub holding a record of the piece that isn't JSON, or whose arrangements aren't a
    list, as another writer put it
    When records runs `piece take` for it
    Then it exits 2 saying that the record isn't one of pair's, and where it lies"""
    pushed_by_hand(github, str(tmp_path), RECORD, held)
    desktop = computer(github, str(tmp_path), "desktop")
    path = os.path.join(clone_of(desktop), RECORD)
    assert records(desktop, "piece", "take", SHOP, BRANCH) == (
        2,
        "",
        f"records: {path} {_OUT_OF_FORM}",
    )


def test_the_computer_keeps_its_first_name_while_the_network_renames_its_host(
    github: str, tmp_path: Any
):
    """Given a piece that the desktop took while its host was named desktop.local
    When its host is named desktop-2.lan, and records runs `piece run` for it there
    Then it exits 0, as the record still names this computer"""
    desktop = computer(github, str(tmp_path), "desktop")
    records(desktop, "piece", "take", SHOP, BRANCH)
    renamed = desktop._replace(hostname="desktop-2.lan")
    assert records(renamed, "piece", "run", SHOP, BRANCH) == (0, f"sent: {RECORD}\n", "")


def test_list_with_no_piece_under_way_prints_nothing(github: str, tmp_path: Any):
    """Given a computer, and no piece under way
    When records runs `piece list` there
    Then it exits 0 printing nothing"""
    desktop = computer(github, str(tmp_path), "desktop")
    assert records(desktop, "piece", "list") == (0, "", "")


def test_list_prints_each_piece_under_way_with_where_it_stands(github: str, tmp_path: Any):
    """Given lovaizu/shop 12-invoice-csv waiting on its user on the desktop with all it made
    pushed, its arrangements and progress noted, and lovaizu/blog feature/rss, whose branch holds a
    slash, stopped by /pair:dn
    When records runs `piece list` on the laptop
    Then it exits 0 printing a JSON line for each piece, by repository and branch, with the
    computer that runs it or null, whether it waits on its user, whether all it made is pushed,
    and its arrangements and progress, none for the piece that has none noted"""
    desktop = computer(github, str(tmp_path), "desktop")
    laptop = computer(github, str(tmp_path), "laptop")
    records(desktop, "piece", "take", SHOP, BRANCH)
    records(desktop, "piece", "wait", SHOP, BRANCH, "pushed")
    records(desktop, "piece", "note", SHOP, BRANCH, given=_note(ARRANGEMENTS[:1], PROGRESS))
    records(desktop, "piece", "take", "lovaizu/blog", "feature/rss")
    records(desktop, "piece", "stop", "lovaizu/blog", "feature/rss")
    assert records(laptop, "piece", "list") == (
        0,
        (
            '{"repository": "lovaizu/blog", "branch": "feature/rss", "computer": null,'
            ' "waiting": false, "pushed": true, "arrangements": [], "progress": null}\n'
            f'{{"repository": "{SHOP}", "branch": "{BRANCH}", "computer": "desktop",'
            f' "waiting": true, "pushed": true, "arrangements": ["{ARRANGEMENTS[0]}"],'
            f' "progress": "{PROGRESS}"}}\n'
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
    Then it exits 2 saying that the record isn't one of pair's, and where it lies"""
    pushed_by_hand(github, str(tmp_path), RECORD, "{")
    desktop = computer(github, str(tmp_path), "desktop")
    records(desktop, "repository", "sync")
    path = os.path.join(clone_of(desktop), RECORD)
    assert records(desktop, "piece", "list") == (
        2,
        "",
        f"records: {path} {_OUT_OF_FORM}",
    )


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
            f"records: {path} isn't a piece's record of pair's, which lies at"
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
    assert answers == [
        (0, "sent: knowledge.json\n", ""),
        (0, f"sent: {RECORD}\n", ""),
    ]


def test_note_puts_the_piece_s_arrangements_and_progress_on_github(github: str, tmp_path: Any):
    """Given a piece that the desktop runs
    When pair notes its arrangements and progress by `piece note` there
    Then it exits 0 printing that its record was sent, and GitHub's record holds them, the rest as
    it was"""
    desktop = computer(github, str(tmp_path), "desktop")
    records(desktop, "piece", "take", SHOP, BRANCH)
    assert records(desktop, "piece", "note", SHOP, BRANCH, given=_note(ARRANGEMENTS, PROGRESS)) == (
        0,
        f"sent: {RECORD}\n",
        "",
    )
    assert on_github(github, RECORD) == record_of(
        "desktop", waiting=False, pushed=True, arrangements=ARRANGEMENTS, progress=PROGRESS
    )


def test_note_of_progress_alone_replaces_the_progress_and_keeps_the_arrangements(
    github: str, tmp_path: Any
):
    """Given a piece that the desktop runs, with its arrangements and progress noted
    When a turn of its session ends, and pair notes its progress alone
    Then it exits 0, and GitHub's record holds the new progress with the arrangements as they
    were"""
    desktop = computer(github, str(tmp_path), "desktop")
    records(desktop, "piece", "take", SHOP, BRANCH)
    records(desktop, "piece", "note", SHOP, BRANCH, given=_note(ARRANGEMENTS, PROGRESS))
    assert records(
        desktop, "piece", "note", SHOP, BRANCH, given=_note(progress=LATER_PROGRESS)
    ) == (0, f"sent: {RECORD}\n", "")
    assert on_github(github, RECORD) == record_of(
        "desktop", waiting=False, pushed=True, arrangements=ARRANGEMENTS, progress=LATER_PROGRESS
    )


def test_note_of_arrangements_alone_replaces_the_arrangements_and_keeps_the_progress(
    github: str, tmp_path: Any
):
    """Given a piece that the desktop runs, with its arrangements and progress noted
    When an arrangement changes, and pair notes the arrangements alone, one fewer
    Then it exits 0, and GitHub's record holds the new arrangements with the progress as it was"""
    desktop = computer(github, str(tmp_path), "desktop")
    records(desktop, "piece", "take", SHOP, BRANCH)
    records(desktop, "piece", "note", SHOP, BRANCH, given=_note(ARRANGEMENTS, PROGRESS))
    assert records(desktop, "piece", "note", SHOP, BRANCH, given=_note(ARRANGEMENTS[1:])) == (
        0,
        f"sent: {RECORD}\n",
        "",
    )
    assert on_github(github, RECORD) == record_of(
        "desktop", waiting=False, pushed=True, arrangements=ARRANGEMENTS[1:], progress=PROGRESS
    )


def test_note_of_a_stopped_piece_keeps_it_on_no_computer(github: str, tmp_path: Any):
    """Given a piece that /pair:dn stopped on the desktop
    When the user settles a new arrangement, and pair notes it by `piece note` on the laptop
    Then it exits 0, and GitHub's record holds the arrangement and still names no computer"""
    desktop = computer(github, str(tmp_path), "desktop")
    laptop = computer(github, str(tmp_path), "laptop")
    records(desktop, "piece", "take", SHOP, BRANCH)
    records(desktop, "piece", "stop", SHOP, BRANCH)
    assert records(laptop, "piece", "note", SHOP, BRANCH, given=_note(ARRANGEMENTS)) == (
        0,
        f"sent: {RECORD}\n",
        "",
    )
    assert on_github(github, RECORD) == record_of(
        None, waiting=False, pushed=True, arrangements=ARRANGEMENTS
    )


def test_note_on_a_computer_after_another_took_the_piece_is_refused(github: str, tmp_path: Any):
    """Given a piece that /pair:dn stopped on the desktop, which the laptop took since
    When pair notes its progress by `piece note` on the desktop, whose clone last saw it stopped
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
    assert on_github(github, RECORD) == record_of("laptop", waiting=False, pushed=True)


def test_note_of_a_piece_with_no_record_is_refused(github: str, tmp_path: Any):
    """Given a computer, and no record of the piece
    When pair notes its progress by `piece note`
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
        pytest.param("{}", id="neither arrangements nor progress"),
        pytest.param(
            f'{{"progress": "{PROGRESS}", "said": "直して"}}', id="a field that the form hasn't"
        ),
        pytest.param(f'{{"arrangements": "{ARRANGEMENTS[0]}"}}', id="arrangements as one string"),
        pytest.param(f'{{"arrangements": ["{ARRANGEMENTS[0]}", ""]}}', id="an empty arrangement"),
        pytest.param(
            f'{{"arrangements": ["{ARRANGEMENTS[0]}", 1]}}', id="an arrangement that isn't a string"
        ),
        pytest.param('{"progress": ""}', id="empty progress"),
        pytest.param('{"progress": null}', id="progress of null"),
        pytest.param(f'{{"progress": ["{PROGRESS}"]}}', id="progress as a list"),
    ],
)
def test_note_out_of_its_form_is_refused(github: str, tmp_path: Any, given: str):
    """Given a piece that the desktop runs, and a note that isn't an object of arrangements as a
    list of non-empty strings, progress as a non-empty string, or both, alone
    When pair notes it by `piece note`
    Then it exits 1 saying the form, and GitHub's record is as it was"""
    desktop = computer(github, str(tmp_path), "desktop")
    records(desktop, "piece", "take", SHOP, BRANCH)
    assert records(desktop, "piece", "note", SHOP, BRANCH, given=given) == (1, "", _NOTE_FORM)
    assert on_github(github, RECORD) == record_of("desktop", waiting=False, pushed=True)


def test_note_that_isn_t_json_is_refused(github: str, tmp_path: Any):
    """Given a piece that the desktop runs, and its progress as plain words, not JSON
    When pair notes it by `piece note`
    Then it exits 1 saying the note isn't JSON, and GitHub's record is as it was"""
    desktop = computer(github, str(tmp_path), "desktop")
    records(desktop, "piece", "take", SHOP, BRANCH)
    code, printed, said = records(desktop, "piece", "note", SHOP, BRANCH, given=PROGRESS)
    assert (code, printed) == (1, "")
    assert said.startswith("records: the note isn't JSON: ")
    assert on_github(github, RECORD) == record_of("desktop", waiting=False, pushed=True)


def test_note_that_holds_a_secret_is_refused(github: str, tmp_path: Any):
    """Given a piece that the desktop runs, and progress on the note's third line that holds a
    GitHub token
    When pair notes it by `piece note`
    Then it exits 1 naming the kind of secret and its line, without the secret, and GitHub's
    record is as it was"""
    desktop = computer(github, str(tmp_path), "desktop")
    records(desktop, "piece", "take", SHOP, BRANCH)
    given = (
        '{\n  "arrangements": [],\n'
        '  "progress": "Pushed with GH_TOKEN=ghp_0123456789abcdefghijABCDEFGHIJ012345."\n}\n'
    )
    assert records(desktop, "piece", "note", SHOP, BRANCH, given=given) == (
        1,
        "",
        (
            "records: the note holds what looks like a GitHub token on line 3, and pair keeps no"
            " secret in the private repository. Write the note without it.\n"
        ),
    )
    assert on_github(github, RECORD) == record_of("desktop", waiting=False, pushed=True)


@pytest.mark.parametrize(
    ("turn", "record"),
    [
        pytest.param(
            ("run",),
            record_of(
                "desktop", waiting=False, pushed=False, arrangements=ARRANGEMENTS, progress=PROGRESS
            ),
            id="a turn starts",
        ),
        pytest.param(
            ("wait", "pushed"),
            record_of(
                "desktop", waiting=True, pushed=True, arrangements=ARRANGEMENTS, progress=PROGRESS
            ),
            id="a turn ends",
        ),
    ],
)
def test_a_turn_of_the_piece_keeps_its_arrangements_and_progress(
    github: str, tmp_path: Any, turn: tuple[str, ...], record: str
):
    """Given a piece that the desktop runs, with its arrangements and progress noted
    When a turn of its session starts or ends there, and records runs `piece run` or `piece wait`
    Then GitHub's record holds the arrangements and progress as they were"""
    desktop = computer(github, str(tmp_path), "desktop")
    records(desktop, "piece", "take", SHOP, BRANCH)
    records(desktop, "piece", "note", SHOP, BRANCH, given=_note(ARRANGEMENTS, PROGRESS))
    records(desktop, "piece", turn[0], SHOP, BRANCH, *turn[1:])
    assert on_github(github, RECORD) == record


def test_take_on_another_computer_keeps_the_piece_s_arrangements_and_progress(
    github: str, tmp_path: Any
):
    """Given a piece that /pair:dn stopped on the desktop, with its arrangements and progress noted
    When the user says to start it again on the laptop, and records runs `piece take` there
    Then GitHub's record names the laptop, with the arrangements and progress as they were"""
    desktop = computer(github, str(tmp_path), "desktop")
    laptop = computer(github, str(tmp_path), "laptop")
    records(desktop, "piece", "take", SHOP, BRANCH)
    records(desktop, "piece", "note", SHOP, BRANCH, given=_note(ARRANGEMENTS, PROGRESS))
    records(desktop, "piece", "stop", SHOP, BRANCH)
    records(laptop, "piece", "take", SHOP, BRANCH)
    assert on_github(github, RECORD) == record_of(
        "laptop", waiting=False, pushed=True, arrangements=ARRANGEMENTS, progress=PROGRESS
    )


def test_list_reads_a_record_that_an_earlier_pair_wrote_as_one_with_none_noted(
    github: str, tmp_path: Any
):
    """Given GitHub holding a record of the piece that a pair before arrangements and progress
    wrote, waiting on its user on the desktop with all it made pushed
    When records runs `piece list` on the laptop
    Then it exits 0 printing the piece as that record holds it, with no arrangements and no
    progress"""
    pushed_by_hand(
        github, str(tmp_path), RECORD, record_before_notes("desktop", waiting=True, pushed=True)
    )
    laptop = computer(github, str(tmp_path), "laptop")
    assert records(laptop, "piece", "list") == (
        0,
        (
            f'{{"repository": "{SHOP}", "branch": "{BRANCH}", "computer": "desktop",'
            ' "waiting": true, "pushed": true, "arrangements": [], "progress": null}\n'
        ),
        "",
    )


def test_note_of_a_record_that_an_earlier_pair_wrote_keeps_what_it_held(github: str, tmp_path: Any):
    """Given GitHub holding a record of a stopped piece that a pair before arrangements and
    progress wrote
    When pair notes its progress by `piece note` on the desktop
    Then it exits 0, and GitHub's record holds the progress, with no computer, not waiting on its
    user, all it made pushed, and no arrangements"""
    pushed_by_hand(
        github, str(tmp_path), RECORD, record_before_notes(None, waiting=False, pushed=True)
    )
    desktop = computer(github, str(tmp_path), "desktop")
    assert records(desktop, "piece", "note", SHOP, BRANCH, given=_note(progress=PROGRESS)) == (
        0,
        f"sent: {RECORD}\n",
        "",
    )
    assert on_github(github, RECORD) == record_of(
        None, waiting=False, pushed=True, progress=PROGRESS
    )
