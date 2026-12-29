from __future__ import annotations

import os
import tempfile
from collections.abc import Iterator
from typing import Any

import pytest
import rn_files
from host import run
from place import WorkPlace


@pytest.fixture(autouse=True)
def temp(tmp_path: Any, monkeypatch: pytest.MonkeyPatch) -> Iterator[str]:
    folder = os.path.join(str(tmp_path), "system-temp")
    os.makedirs(folder)
    monkeypatch.setattr(tempfile, "tempdir", folder)
    yield folder


@pytest.fixture
def made(tmp_path: Any) -> WorkPlace:
    return rn_files.work_with_origin(str(tmp_path), rn_files.NAME)


@pytest.fixture
def host() -> Any:
    return run
