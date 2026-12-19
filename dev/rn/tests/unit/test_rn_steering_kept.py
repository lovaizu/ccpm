from __future__ import annotations

import json
import os
from typing import Any

import rn_files
from building import NOT_BUILT
from place import WorkPlace
from steering.kept import written

NAME = "20261126-invoice-from-statement"


@NOT_BUILT
def test_a_write_that_ends_the_flow_removes_the_journal(tmp_path: Any) -> None:
    """Given the work in the inspection, its pass given and a mend left, with a journal.
    When the steering is written with its flow ended, as the mend's end moves it there.
    Then the steering holds the ended flow, and the journal is gone, as each write that ends the
    flow passes here, whether an aim's, a mark's, or a role's end."""
    work = WorkPlace(str(tmp_path), NAME)
    rn_files.write_json(work.steering, rn_files.flowing([], rn_files.standing_at("inspection")))
    journal = os.path.join(work.folder, "journal.json")
    rn_files.write_json(journal, {"entries": [{"kind": "said", "words": "これで十分。"}]})
    ended = rn_files.flowing([], rn_files.standing_at(None))
    written(work, ended)
    with open(work.steering, encoding="utf-8") as f:
        assert (json.load(f), os.path.exists(journal)) == (ended, False)
