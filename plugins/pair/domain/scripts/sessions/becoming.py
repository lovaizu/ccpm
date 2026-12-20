"""How a notice becomes a point: the notice agent's point, or the notice as it came, with all the
turn's texts, handed to the points store and recorded in the ledger."""

from __future__ import annotations

import words
from points import store
from points.store import PieceRef
from records.fault import Refused

from sessions import glance, ledger, register
from sessions.ledger import Notice
from sessions.point_input import PointInput, text_of


def raise_agents_point(data: str, notice_id: str, point: PointInput, now_ns: int) -> str:
    notice = ledger.open_notice(data, notice_id)
    _refuse_a_ci_point_the_rule_settles(data, notice)
    point_id = _add(data, notice, text_of(point), notice.get("said") or [], now_ns)
    ledger.raise_(data, notice_id, point_id)
    return point_id


def _refuse_a_ci_point_the_rule_settles(data: str, notice: Notice) -> None:
    """Every CI failure gets its mend with nothing asked, so a point of a CI notice is for one
    thing only: a failure that waits with a piece that runs on no computer, which starts again
    on the user's word."""
    if "ci" not in notice:
        return
    waits = notice["ci"] == "failed" and glance.runs_on_no_computer(
        data, notice["repository"], notice["branch"]
    )
    if not waits:
        raise Refused(
            f"notice {notice['id']} is a CI notice whose piece runs on a computer or on none that"
            " waits: every failure gets its mend by a CI agent with nothing asked, so settle it"
            " by its rule instead of raising a point."
        )


def raise_as_came(
    data: str, notice_ids: list[str], now_ns: int, language: words.Language
) -> list[str]:
    opened = {notice["id"]: notice for notice in ledger.open_ones(data)}
    point_ids = []
    for notice_id in notice_ids:
        if notice_id in opened:
            notice = opened[notice_id]
            said = [each for each in notice.get("said") or [] if each != notice.get("message")]
            point_id = _add(data, notice, _as_came(notice, language), said, now_ns)
            ledger.raise_(data, notice_id, point_id)
            point_ids.append(point_id)
    return point_ids


def raise_trouble(data: str, text: str, now_ns: int) -> str:
    return store.add(data, {"piece": None, "text": text, "said": []}, now_ns)


def _add(data: str, notice: Notice, text: str, said: list[str], now_ns: int) -> str:
    return store.add(data, {"piece": _piece_of(data, notice), "text": text, "said": said}, now_ns)


def _piece_of(data: str, notice: Notice) -> PieceRef | None:
    """The piece whose session the user's answer goes to: that of a turn of a session, or the one
    that a role was started for. A CI notice belongs to the piece whose session runs here on its
    branch, or, where the branch is a mend's, to the failing branch that the mend goes into, whose
    session takes the mend in. Any other CI notice holds none, as no session here is its."""
    if "turn" in notice or "role" in notice:
        return {"repository": notice["repository"], "branch": notice["branch"]}
    if register.read(data, notice["repository"], notice["branch"]):
        return {"repository": notice["repository"], "branch": notice["branch"]}
    if register.read(data, notice["repository"], notice["branch"], register.MENDS):
        return {"repository": notice["repository"], "branch": notice["into"]}
    return None


def _as_came(notice: Notice, language: words.Language) -> str:
    own = [str(notice[each]) for each in ("trouble", "message") if notice.get(each)]
    if own:
        return "\n\n".join(own)
    if "pull" in notice:
        return words.pull_request(
            language, notice["repository"], notice["pull"], notice["branch"], notice["ci"]
        )
    if "turn" in notice:
        return words.needs_you(language, notice["repository"], notice["branch"])
    return words.ended_with_no_word(language, notice["role"])
