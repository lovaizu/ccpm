"""How a notice becomes a point: the notice agent's point, or the notice as it came, with all the
turn's texts, handed to the points store and recorded in the ledger."""

from __future__ import annotations

import words
from points import store
from points.store import PieceRef

from sessions import ledger
from sessions.ledger import Notice
from sessions.point_input import PointInput, text_of


def raise_agents_point(data: str, notice_id: str, point: PointInput, now_ns: int) -> str:
    notice = ledger.open_notice(data, notice_id)
    point_id = _add(data, notice, text_of(point), now_ns)
    ledger.raise_(data, notice_id, point_id)
    return point_id


def raise_as_came(
    data: str, notice_ids: list[str], now_ns: int, language: words.Language
) -> list[str]:
    opened = {notice["id"]: notice for notice in ledger.open_ones(data)}
    point_ids = []
    for notice_id in notice_ids:
        if notice_id in opened:
            point_id = _add(data, opened[notice_id], _as_came(opened[notice_id], language), now_ns)
            ledger.raise_(data, notice_id, point_id)
            point_ids.append(point_id)
    return point_ids


def raise_trouble(data: str, text: str, now_ns: int) -> str:
    return store.add(data, {"piece": None, "text": text, "said": []}, now_ns)


def _add(data: str, notice: Notice, text: str, now_ns: int) -> str:
    said = notice.get("said") or []
    return store.add(data, {"piece": _piece_of(notice), "text": text, "said": said}, now_ns)


def _piece_of(notice: Notice) -> PieceRef | None:
    """The piece whose session the user's answer goes to: that of a turn of a session. A CI
    notice or a role's end holds none, as no session of a piece is theirs."""
    if "turn" not in notice:
        return None
    return {"repository": notice["repository"], "branch": notice["branch"]}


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
