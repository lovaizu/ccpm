from __future__ import annotations

import json
import os
from typing import Any

import pytest
import rn_files
from building import NOT_BUILT
from fault import Wrong
from place import WorkPlace
from steering.journal import added, shown

NAME = "20261126-invoice-from-statement"
# The walkthrough's user's words as they said them, a line break and all, and a turn of its course.
SAID = "README を先に見せて。\n明細ファイルはそのままで。\n"
COURSE = "Dropped: show the README before the code, as the user saw it on 2026-11-26."
EARLIER = [
    {"kind": "said", "words": "請求書は月末に一度だけ。"},
    {"kind": "course", "words": "Dropped: a second page, as the invoice rules allow one."},
]
# The flow in development and tests, where the user tries the work and says what to change.
GOING = rn_files.standing_at("development-and-tests")


@pytest.fixture
def work(tmp_path: Any) -> WorkPlace:
    made = WorkPlace(str(tmp_path), NAME)
    os.makedirs(made.folder)
    return made


def journal_of(work: WorkPlace) -> str:
    return os.path.join(work.folder, "journal.json")


def read(work: WorkPlace) -> Any:
    with open(journal_of(work), encoding="utf-8") as f:
        return json.load(f)


def files_of(work: WorkPlace) -> dict[str, str]:
    found = {}
    for name in sorted(os.listdir(work.folder)):
        with open(os.path.join(work.folder, name), encoding="utf-8") as f:
            found[name] = f.read()
    return found


@NOT_BUILT
def test_the_first_entry_makes_the_journal_with_the_words_as_said(work: WorkPlace) -> None:
    """Given the work in development and tests with no journal.
    When the user's words of two lines are added as said.
    Then the journal's path is given, and the journal holds that one entry, its words as given,
    the line breaks and all."""
    path = added(work, GOING, "said", SAID, rn_files.SCHEMAS)
    assert (path, read(work)) == (
        journal_of(work),
        {"entries": [{"kind": "said", "words": SAID}]},
    )


@NOT_BUILT
def test_an_entry_goes_after_those_before(work: WorkPlace) -> None:
    """Given the work in development and tests whose journal holds the user's words, then a turn
    of the course.
    When a turn of the course is added.
    Then the journal's path is given, and the journal holds the two before as they were, then the
    new one."""
    rn_files.write_json(journal_of(work), {"entries": EARLIER})
    path = added(work, GOING, "course", COURSE, rn_files.SCHEMAS)
    assert (path, read(work)) == (
        journal_of(work),
        {"entries": [*EARLIER, {"kind": "course", "words": COURSE}]},
    )


@NOT_BUILT
@pytest.mark.parametrize("kind", ["", "decision", "Said"])
def test_an_entry_of_another_kind_is_refused(work: WorkPlace, kind: str) -> None:
    """Given the work whose journal holds two entries.
    When words are added as an entry of no kind, of a kind that the journal doesn't keep, or of
    said in a capital.
    Then Wrong is raised naming said and course, and the journal stays as it was."""
    rn_files.write_json(journal_of(work), {"entries": EARLIER})
    before = files_of(work)
    with pytest.raises(Wrong, match="said or course"):
        added(work, GOING, kind, SAID, rn_files.SCHEMAS)
    assert files_of(work) == before


@NOT_BUILT
@pytest.mark.parametrize("words", ["", "\n", " \t\n"])
def test_empty_words_are_refused(work: WorkPlace, words: str) -> None:
    """Given the work with no journal.
    When no words, a line break alone, or blanks alone are added as said.
    Then Wrong is raised saying that the words are empty, and no journal is made."""
    with pytest.raises(Wrong, match="the words are empty"):
        added(work, GOING, "said", words, rn_files.SCHEMAS)
    assert files_of(work) == {}


@NOT_BUILT
@pytest.mark.parametrize(
    ("held", "says"),
    [('{"entries": [', "isn't JSON"), ('{"entries": [{"kind": "said"}]}', "/entries/0/words")],
    ids=["not-json", "out-of-its-schema"],
)
def test_a_journal_that_can_not_be_read_is_refused_on_adding(
    work: WorkPlace, held: str, says: str
) -> None:
    """Given the work whose journal isn't JSON, or holds an entry with no words.
    When the user's words are added as said.
    Then Wrong is raised naming the journal and what's wrong in it, and the journal stays as it
    was."""
    with open(journal_of(work), "w", encoding="utf-8") as f:
        f.write(held)
    with pytest.raises(Wrong, match=says) as raised:
        added(work, GOING, "said", SAID, rn_files.SCHEMAS)
    assert (journal_of(work) in str(raised.value), files_of(work)) == (
        True,
        {"journal.json": held},
    )


@NOT_BUILT
def test_the_work_with_no_journal_shows_no_entry(work: WorkPlace) -> None:
    """Given the work with no journal.
    When the journal is shown.
    Then it's a journal of no entries, and no journal is made."""
    assert (json.loads(shown(work, rn_files.SCHEMAS)), files_of(work)) == ({"entries": []}, {})


@NOT_BUILT
def test_the_journal_is_shown_with_the_words_as_said(work: WorkPlace) -> None:
    """Given the work whose journal holds the user's words in Japanese, then a turn of the course.
    When the journal is shown.
    Then it's the journal as held, the Japanese as written, not escaped, so the orchestrator reads
    the words as said."""
    rn_files.write_json(journal_of(work), {"entries": EARLIER})
    out = shown(work, rn_files.SCHEMAS)
    assert (json.loads(out), EARLIER[0]["words"] in out) == ({"entries": EARLIER}, True)


@NOT_BUILT
@pytest.mark.parametrize(
    ("held", "says"),
    [('{"entries": [', "isn't JSON"), ('{"entries": [{"kind": "heard", "words": "x"}]}', "kind")],
    ids=["not-json", "out-of-its-schema"],
)
def test_a_journal_that_can_not_be_read_is_refused_on_showing(
    work: WorkPlace, held: str, says: str
) -> None:
    """Given the work whose journal isn't JSON, or holds an entry of a kind it doesn't keep.
    When the journal is shown.
    Then Wrong is raised naming the journal and what's wrong in it."""
    with open(journal_of(work), "w", encoding="utf-8") as f:
        f.write(held)
    with pytest.raises(Wrong, match=says) as raised:
        shown(work, rn_files.SCHEMAS)
    assert journal_of(work) in str(raised.value)
