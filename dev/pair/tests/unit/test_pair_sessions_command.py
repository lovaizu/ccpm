"""The cases of sessions/command.py, each with its Given, When, and Then."""

from __future__ import annotations

import io
import json
import os
from pathlib import Path
from typing import Any

import pytest
from outside_double import PANE
from points import store
from private_bench import BRANCH, SHOP
from records.command import Clock, Outside
from sessions import ledger, register, turn
from sessions.command import USAGE, main
from sessions.isolation import flags
from sessions.register import Piece, Session
from sessions_bench import Bench, bench, calls, environ, sessions, start


@pytest.fixture
def shop(tmp_path: Path, monkeypatch: pytest.MonkeyPatch) -> Bench:
    return bench(str(tmp_path), monkeypatch)


_PIECE: store.PieceRef = {"repository": SHOP, "branch": BRANCH}
_TURN = {"repository": SHOP, "branch": BRANCH, "turn": "end", "waits": True, "message": "done"}


def _run(
    data: Path | str,
    *argv: str,
    given: str = "",
    clock: Clock | None = None,
) -> tuple[int, str, str]:
    # A folder of its own for Claude Code's settings, so that no case reads the user's.
    config = str(Path(data) / "claude-config")
    outside = Outside({"CLAUDE_PLUGIN_DATA": str(data), "CLAUDE_CONFIG_DIR": config}, "desktop", "")
    ticking = clock or Clock(lambda: 5.0, _no_pause)
    return main(list(argv), io.StringIO(given), outside, ticking)


def _no_pause(seconds: float) -> None:
    raise AssertionError(f"paused {seconds} seconds where a notice was there")


def _lines(printed: str) -> list[dict[str, Any]]:
    return [json.loads(line) for line in printed.splitlines()]


def _open_point(data: Path | str, piece: store.PieceRef | None = _PIECE) -> str:
    point_id = store.add(str(data), {"piece": piece, "text": "q", "said": []}, 1)
    store.next_(str(data), False)
    return point_id


def _closed(data: Path | str) -> list[str]:
    folder = Path(data) / "points" / "closed"
    return sorted(each.name for each in folder.iterdir()) if folder.is_dir() else []


def _state(data: Path | str, state: str) -> list[str]:
    folder = Path(data) / "notices" / state
    return sorted(each.name for each in folder.iterdir()) if folder.is_dir() else []


def test_notice_wait_two_kept_notices_and_a_clock_that(
    tmp_path: Path, monkeypatch: pytest.MonkeyPatch
) -> None:
    r"""Given two kept notices and a clock that records its pauses.
    When notice wait runs.
    Then it prints two JSON lines, each in the form of notice.schema.json with its id, exits 0, both
        notices lie in handed, locks/wait.pid held this process's id while it ran, and no pause was
        taken.
    """
    first = ledger.keep(str(tmp_path), {**_TURN, "branch": "a"}, 1)
    second = ledger.keep(str(tmp_path), {**_TURN, "branch": "b"}, 2)
    held: list[str] = []
    hand = ledger.hand

    def hand_while_held(data: str) -> list[dict[str, Any]]:
        held.append((tmp_path / "locks" / "wait.pid").read_text())
        return hand(data)

    monkeypatch.setattr(ledger, "hand", hand_while_held)
    code, printed, said = _run(tmp_path, "notice", "wait")
    assert (code, said) == (0, "")
    assert [each["id"] for each in _lines(printed)] == [first, second]
    assert len(_state(tmp_path, "handed")) == 2
    assert held == [str(os.getpid())]


def test_notice_wait_nothing_kept_two_notices_handed_before_and(tmp_path: Path) -> None:
    r"""Given nothing kept, two notices handed before, and a third kept at the second pause.
    When notice wait runs.
    Then it pauses twice by 0.2 seconds of the faked clock, prints the third alone, and exits 0.
    """
    ledger.keep(str(tmp_path), {**_TURN, "branch": "a"}, 1)
    ledger.keep(str(tmp_path), {**_TURN, "branch": "b"}, 2)
    ledger.hand(str(tmp_path))
    pauses: list[float] = []

    def pause(seconds: float) -> None:
        pauses.append(seconds)
        if len(pauses) == 2:
            ledger.keep(str(tmp_path), {**_TURN, "branch": "c"}, 3)

    code, printed, said = _run(tmp_path, "notice", "wait", clock=Clock(lambda: 5.0, pause))
    assert (code, said, pauses) == (0, "", [0.2, 0.2])
    assert [each["branch"] for each in _lines(printed)] == ["c"]


def test_notice_reopen_two_handed_notices(tmp_path: Path) -> None:
    r"""Given two handed notices.
    When notice reopen runs.
    Then it prints 2, exits 0, and both lie in kept.
    """
    ledger.keep(str(tmp_path), {**_TURN, "branch": "a"}, 1)
    ledger.keep(str(tmp_path), {**_TURN, "branch": "b"}, 2)
    ledger.hand(str(tmp_path))
    assert _run(tmp_path, "notice", "reopen") == (0, "2\n", "")
    assert len(_state(tmp_path, "kept")) == 2


def test_notice_list_a_kept_and_a_handed_notice(tmp_path: Path) -> None:
    r"""Given a kept and a handed notice.
    When notice list runs.
    Then it prints each as one JSON line, oldest first, and moves none.
    """
    handed = ledger.keep(str(tmp_path), {**_TURN, "branch": "a"}, 1)
    ledger.hand(str(tmp_path))
    kept = ledger.keep(str(tmp_path), {**_TURN, "branch": "b"}, 2)
    code, printed, said = _run(tmp_path, "notice", "list")
    assert (code, said) == (0, "")
    assert [each["id"] for each in _lines(printed)] == [handed, kept]
    assert len(_state(tmp_path, "handed")) == 1 and len(_state(tmp_path, "kept")) == 1


def test_notice_settle_an_open_notice_and_its_reason_on(tmp_path: Path) -> None:
    r"""Given an open notice and its reason on stdin.
    When notice settle runs with its id.
    Then it exits 0 and prints nothing, and the notice lies in settled with the reason.
    """
    notice_id = ledger.keep(str(tmp_path), _TURN, 1)
    assert _run(tmp_path, "notice", "settle", notice_id, given="it needs nothing\n") == (0, "", "")
    [settled] = ledger.settled(str(tmp_path), None)
    assert (settled["id"], settled["reason"], settled["settledAt"]) == (
        notice_id,
        "it needs nothing",
        5_000_000_000,
    )


def test_notice_settle_an_unknown_id_an_id_that_is(tmp_path: Path) -> None:
    r"""Given an unknown id, an id that is settled, and an open id with an empty reason.
    When notice settle runs for each.
    Then each exits 1, naming the id, its state, and the reason in turn, and changes nothing.
    """
    settled = ledger.keep(str(tmp_path), _TURN, 1)
    ledger.settle(str(tmp_path), settled, "earlier", 2)
    open_one = ledger.keep(str(tmp_path), {**_TURN, "branch": "b"}, 3)
    outcomes = [
        _run(tmp_path, "notice", "settle", "unknown-id", given="why"),
        _run(tmp_path, "notice", "settle", settled, given="why"),
        _run(tmp_path, "notice", "settle", open_one, given="\n"),
    ]
    assert [code for code, _, _ in outcomes] == [1, 1, 1]
    for (_, printed, said), named in zip(outcomes, ("unknown-id", "settled", "reason")):
        assert printed == "" and named in said
    assert [each["id"] for each in ledger.open_ones(str(tmp_path))] == [open_one]


def test_notice_raise_an_open_notice_of_a_piece_and(tmp_path: Path) -> None:
    r"""Given an open notice of a piece and a whole point's JSON on stdin.
    When notice raise runs with its id.
    Then it exits 0, prints the point's id, a waiting point holds the composed text and the turn's
        texts, and the notice lies in raised.
    """
    notice_id = ledger.keep(str(tmp_path), {**_TURN, "said": ["one", "two"]}, 1)
    form = {
        "question": "Merge?",
        "options": [{"label": "Yes", "leadsTo": "merged"}, {"label": "No", "leadsTo": "open"}],
        "recommendedFrom1": 1,
        "grounds": "CI passed.",
    }
    code, printed, said = _run(tmp_path, "notice", "raise", notice_id, given=json.dumps(form))
    assert (code, said) == (0, "")
    [waiting] = store.listing(str(tmp_path))
    assert printed == waiting["id"] + "\n"
    assert waiting["text"].startswith("Merge?\n\n1. Yes: merged ★")
    assert (waiting["piece"], waiting["said"]) == (_PIECE, ["one", "two"])
    assert _state(tmp_path, "raised") == [f"{notice_id}.json"]


def test_notice_raise_an_open_notice_and_a_form_with(tmp_path: Path) -> None:
    r"""Given an open notice and a form with one option, and a form for a notice that is not open.
    When notice raise runs for each.
    Then each exits 1, naming options and the state, and no point is made.
    """
    open_one = ledger.keep(str(tmp_path), _TURN, 1)
    settled = ledger.keep(str(tmp_path), {**_TURN, "branch": "b"}, 2)
    ledger.settle(str(tmp_path), settled, "why", 3)
    one = {"question": "q", "options": [{"label": "a", "leadsTo": "b"}], "recommendedFrom1": 1}
    whole = {**one, "grounds": "g", "options": one["options"] * 2}
    cut = _run(tmp_path, "notice", "raise", open_one, given=json.dumps({**one, "grounds": "g"}))
    late = _run(tmp_path, "notice", "raise", settled, given=json.dumps(whole))
    assert (cut[0], late[0]) == (1, 1)
    assert "options" in cut[2] and "settled" in late[2]
    assert store.listing(str(tmp_path)) == []


def test_notice_raiseopen_one_open_notice_and_one_settled(tmp_path: Path) -> None:
    r"""Given one open notice and one settled.
    When notice raise-open runs with both ids.
    Then it prints the id of one point, which holds the notice's own message and the turn's texts,
        and the settled one is left as it is.
    """
    open_one = ledger.keep(str(tmp_path), {**_TURN, "said": ["a", "b"]}, 1)
    settled = ledger.keep(str(tmp_path), {**_TURN, "branch": "b"}, 2)
    ledger.settle(str(tmp_path), settled, "why", 3)
    code, printed, said = _run(tmp_path, "notice", "raise-open", open_one, settled)
    assert (code, said) == (0, "")
    [waiting] = store.listing(str(tmp_path))
    assert printed == waiting["id"] + "\n"
    assert (waiting["text"], waiting["said"]) == ("done", ["a", "b"])
    assert [each["id"] for each in ledger.settled(str(tmp_path), None)] == [settled]


def test_notice_raiseopen_a_notice_with_no_word_and_a_language_setting_of_japanese(
    tmp_path: Path,
) -> None:
    r"""Given an open notice of a turn with no word of its own, and Claude Code's settings that
        name Japanese.
    When notice raise-open runs with its id.
    Then the point's text is Japanese.
    """
    (tmp_path / "claude-config").mkdir()
    (tmp_path / "claude-config" / "settings.json").write_text('{"language": "日本語"}')
    quiet = ledger.keep(str(tmp_path), {**_TURN, "message": None}, 1)
    assert _run(tmp_path, "notice", "raise-open", quiet)[0] == 0
    [waiting] = store.listing(str(tmp_path))
    assert waiting["text"].endswith("があなたを待っています。")


def test_notice_trouble_a_troubles_text_on_stdin_and_an(tmp_path: Path) -> None:
    r"""Given a trouble's text on stdin, and an empty text.
    When notice trouble runs for each.
    Then the first prints the point's id and exits 0 with a waiting point of no piece, and the
        second exits 1 and makes none.
    """
    code, printed, said = _run(tmp_path, "notice", "trouble", given="the wait failed\n")
    assert (code, said) == (0, "")
    [waiting] = store.listing(str(tmp_path))
    assert (printed, waiting["piece"], waiting["text"]) == (
        waiting["id"] + "\n",
        None,
        "the wait failed",
    )
    assert _run(tmp_path, "notice", "trouble", given="  \n")[0] == 1
    assert len(store.listing(str(tmp_path))) == 1


def test_notice_settled_settled_notices_at_the_nanoseconds_100_and(tmp_path: Path) -> None:
    r"""Given settled notices at the nanoseconds 100 and 300.
    When notice settled runs with none, and with --since 200.
    Then the first prints both with their reasons and the second prints the one at 300.
    """
    for at in (100, 300):
        ledger.settle(str(tmp_path), ledger.keep(str(tmp_path), _TURN, at), f"reason {at}", at)
    both = _lines(_run(tmp_path, "notice", "settled")[1])
    late = _lines(_run(tmp_path, "notice", "settled", "--since", "200")[1])
    assert [each["reason"] for each in both] == ["reason 100", "reason 300"]
    assert [each["reason"] for each in late] == ["reason 300"]


def test_notice_settled_since_that_is_no_number_refuses(tmp_path: Path) -> None:
    r"""Given no settled notice.
    When notice settled runs with --since x.
    Then it exits 1 and says to give the nanoseconds as digits, with no traceback.
    """
    code, out, said = _run(tmp_path, "notice", "settled", "--since", "x")
    assert (code, out) == (1, "")
    assert "--since takes the nanoseconds as digits" in said


def test_notice_keep_a_stdin_that_is_not_json_refuses(tmp_path: Path) -> None:
    r"""Given a stdin that is not JSON.
    When notice keep runs.
    Then it exits 1 and says that it takes the hook input as JSON, and keeps nothing.
    """
    code, out, said = _run(tmp_path, "notice", "keep", given="not json")
    assert (code, out) == (1, "")
    assert "takes Claude Code's hook input as JSON" in said
    assert ledger.open_ones(str(tmp_path)) == []


def test_notice_keep_a_hook_input_of_a_turns_end(
    tmp_path: Path, monkeypatch: pytest.MonkeyPatch
) -> None:
    r"""Given a hook input of a turn's end that waits, one of a turn's start with no trouble, and
        one of a turn's start with a trouble.
    When notice keep runs for each.
    Then the first and the third lie in kept, each with an id, and the second leaves nothing.
    """
    worktree = tmp_path / "worktree"
    worktree.mkdir()
    piece = Piece(SHOP, BRANCH, "/checkout")
    register.write(str(tmp_path), Session(piece, str(worktree), "claude", {}))
    transcript = tmp_path / "transcript.jsonl"
    reply = {"role": "assistant", "content": [{"type": "text", "text": "done"}]}
    usage = {"input_tokens": 1, "cache_creation_input_tokens": 1, "cache_read_input_tokens": 1}
    entry = {"type": "assistant", "message": {**reply, "usage": {**usage, "output_tokens": 1}}}
    transcript.write_text(json.dumps(entry) + "\n")
    base = {"cwd": str(worktree), "transcript_path": str(transcript)}
    ends = {**base, "hook_event_name": "Stop", "last_assistant_message": "done"}
    starts = {**base, "hook_event_name": "UserPromptSubmit"}
    refusals = iter([(0, "", ""), (0, "", ""), (1, "", "taken by laptop")])
    monkeypatch.setattr(turn.records, "main", lambda *_: next(refusals))
    monkeypatch.setattr(turn.checkout, "unpushed", lambda _: None)
    for hook in (ends, starts):
        assert _run(tmp_path, "notice", "keep", given=json.dumps(hook))[0] == 0
    assert [each["turn"] for each in ledger.open_ones(str(tmp_path))] == ["end"]
    _run(tmp_path, "notice", "keep", given=json.dumps(starts))
    kept = ledger.open_ones(str(tmp_path))
    assert [(each["turn"], each.get("trouble")) for each in kept] == [
        ("end", None),
        ("start", "taken by laptop"),
    ]
    assert all(each["id"] for each in kept)


def test_session_say_an_open_point_of_this_piece_and(shop: Bench) -> None:
    r"""Given an open point of this piece and the word on stdin.
    When session say runs with --answers <point id>.
    Then the word reaches the session first, then the point lies in closed, and it exits 0.
    """
    start(shop, herdr=True)
    point_id = _open_point(shop.data)
    outcome = sessions(
        environ(shop, True), "session", "say", SHOP, BRANCH, "--answers", point_id, given="1"
    )
    assert outcome == (0, "", "")
    assert calls(shop)[-1] == ("herdr", ["agent", "prompt", PANE, "1"])
    assert _closed(shop.data) == [f"{point_id}.json"]


def test_session_say_a_point_that_is_not_open_and(shop: Bench) -> None:
    r"""Given a point that is not open, and a point of another piece.
    When session say runs with --answers for each.
    Then each exits 1 and delivers nothing.
    """
    start(shop, herdr=True)
    other = _open_point(shop.data, {"repository": SHOP, "branch": "other"})
    waiting = store.add(shop.data, {"piece": _PIECE, "text": "q", "said": []}, 2)
    before = calls(shop)
    for point_id in (other, waiting):
        code, printed, _ = sessions(
            environ(shop, True), "session", "say", SHOP, BRANCH, "--answers", point_id, given="1"
        )
        assert (code, printed) == (1, "")
    assert calls(shop) == before
    assert _closed(shop.data) == []


def test_session_say_an_open_point_and_a_delivery_that(shop: Bench) -> None:
    r"""Given an open point and a delivery that fails.
    When session say runs with --answers.
    Then it exits 2 and the point stays open.
    """
    start(shop, herdr=True)
    shop.double.answer(
        "herdr agent prompt", "agent prompt, while the agent waits at a question of its interface"
    )
    point_id = _open_point(shop.data)
    code, _, _ = sessions(
        environ(shop, True), "session", "say", SHOP, BRANCH, "--answers", point_id, given="1"
    )
    assert code == 2
    assert _closed(shop.data) == []
    assert store.opened(shop.data) is not None


def test_session_say_an_open_point(shop: Bench) -> None:
    r"""Given an open point.
    When session say runs without --answers.
    Then the word is delivered and the point stays open.
    """
    start(shop, herdr=True)
    _open_point(shop.data)
    assert sessions(environ(shop, True), "session", "say", SHOP, BRANCH, given="1") == (0, "", "")
    assert calls(shop)[-1] == ("herdr", ["agent", "prompt", PANE, "1"])
    assert store.opened(shop.data) is not None


def test_session_glance_two_pieces_on_this_computer(tmp_path: Path) -> None:
    r"""Given two pieces on this computer.
    When session glance runs.
    Then it prints two JSON lines, each in the form of glance.schema.json, and exits 0.
    """
    for branch in ("b", "a"):
        piece = Piece(SHOP, branch, "/checkout")
        register.write(str(tmp_path), Session(piece, f"/worktree/{branch}", "claude", {}))
    code, printed, said = _run(tmp_path, "session", "glance")
    assert (code, said) == (0, "")
    assert _lines(printed) == [
        {"name": "a", "stage": "working", "minutesInStage": 0, "progress": None},
        {"name": "b", "stage": "working", "minutesInStage": 0, "progress": None},
    ]


def test_it_runs_each_new_subcommand_with_one_argument_too(tmp_path: Path) -> None:
    r"""Given each new subcommand with one argument too many.
    When it runs.
    Then it exits 2 with the usage, and changes nothing.
    """
    for argv in (
        ("session", "glance"),
        ("notice", "reopen"),
        ("notice", "list"),
        ("notice", "settle", "id"),
        ("notice", "raise", "id"),
        ("notice", "trouble"),
        ("notice", "settled"),
    ):
        assert _run(tmp_path, *argv, "extra", "extra") == (2, "", USAGE)
    assert _run(tmp_path, "notice", "raise-open") == (2, "", USAGE)
    assert _run(tmp_path, "session", "say", SHOP, BRANCH, "--nope", "id") == (2, "", USAGE)
    assert _run(tmp_path, "notice", "settled", "--oops", "1") == (2, "", USAGE)
    assert not (tmp_path / "notices").exists() and not (tmp_path / "points").exists()


def test_session_start_a_piece_started_under_herdr(shop: Bench) -> None:
    r"""Given a piece started under herdr.
    When session start runs.
    Then the argv of the agent holds isolation.flags() after --.
    """
    start(shop, herdr=True)
    [_, started, _] = calls(shop)
    assert started[1][-3:] == ["--", *flags()]


def test_session_start_a_piece_started_without_herdr(shop: Bench) -> None:
    r"""Given a piece started without herdr.
    When session start runs.
    Then the argv of claude --bg holds isolation.flags().
    """
    start(shop, herdr=False)
    argv = calls(shop)[0][1]
    assert argv[argv.index("--bg") + 3 : argv.index("--")] == list(flags())


def test_role_start_a_ci_agent_and_an_evaluator_each(shop: Bench) -> None:
    r"""Given a CI agent and an evaluator, each with herdr and without.
    When role start runs for each.
    Then each argv holds isolation.flags().
    """
    piece = ("lovaizu/shop", "feat-x")
    for role in ("ci-agent", "evaluator"):
        for herdr in (True, False):
            before = len(calls(shop))
            outcome = sessions(
                environ(shop, herdr), "role", "start", role, shop.checkout, *piece, given="the word"
            )
            assert outcome[0] == 0
            argv = calls(shop)[before][1]
            assert argv[argv.index("--name") + 2 : argv.index("--")] == list(flags())
