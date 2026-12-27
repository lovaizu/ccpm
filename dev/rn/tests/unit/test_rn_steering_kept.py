from __future__ import annotations

import fcntl
import json
import os
from typing import Any

import pytest
from place import WorkPlace
from steering.kept import one_writer_at_a_time, replaced_whole


def test_a_writer_locks_the_works_folder_and_adds_no_file_to_it(tmp_path: Any) -> None:
    """Given the work's folder.
    When a writer holds it.
    Then no other can lock the folder, even to share it, and it holds no new file, as a lock file
    in it would go into the pull request with the work."""
    work = WorkPlace(str(tmp_path), "20261126-invoice-from-statement")
    os.makedirs(work.folder)
    with one_writer_at_a_time(work):
        other = os.open(work.folder, os.O_RDONLY)
        try:
            with pytest.raises(BlockingIOError):
                fcntl.flock(other, fcntl.LOCK_SH | fcntl.LOCK_NB)
        finally:
            os.close(other)
        assert os.listdir(work.folder) == []


def test_a_read_under_way_as_a_record_is_written_gets_the_record_whole(tmp_path: Any) -> None:
    """Given a record that a read has open, as `steering due` reads with no lock.
    When the record is written anew.
    Then the read gets the old record whole, a later read the new one, and no other file is
    left."""
    folder = tmp_path / "work"
    folder.mkdir()
    path = str(folder / "record.json")
    replaced_whole(path, {"word": "awaited"})
    with open(path, encoding="utf-8") as under_way:
        replaced_whole(path, {"word": "handed"})
        assert json.load(under_way) == {"word": "awaited"}
    with open(path, encoding="utf-8") as later:
        assert json.load(later) == {"word": "handed"}
    assert os.listdir(folder) == ["record.json"]
