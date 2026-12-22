from __future__ import annotations

import os
from typing import Any

import pytest
from private_bench import github as _github
from sessions_bench import Bench, bench


@pytest.fixture(autouse=True)
def git_of_the_case(tmp_path: Any, monkeypatch: pytest.MonkeyPatch) -> None:
    """git reads the machine's settings and runs upkeep of its own, so that each case's git reads
    only the case's settings and does only what the case asks."""
    settings = os.path.join(str(tmp_path), "gitconfig")
    with open(settings, "w", encoding="utf-8"):
        pass
    monkeypatch.setenv("GIT_CONFIG_GLOBAL", settings)
    monkeypatch.setenv("GIT_CONFIG_NOSYSTEM", "1")
    for index, (key, value) in enumerate([("gc.auto", "0"), ("maintenance.auto", "false")]):
        monkeypatch.setenv(f"GIT_CONFIG_KEY_{index}", key)
        monkeypatch.setenv(f"GIT_CONFIG_VALUE_{index}", value)
    monkeypatch.setenv("GIT_CONFIG_COUNT", "2")
    for who in ("AUTHOR", "COMMITTER"):
        monkeypatch.setenv(f"GIT_{who}_NAME", "Kiyo")
        monkeypatch.setenv(f"GIT_{who}_EMAIL", "kiyo@example.com")


@pytest.fixture
def github(tmp_path: Any) -> str:
    return _github(str(tmp_path))


@pytest.fixture
def shop(tmp_path: Any, monkeypatch: pytest.MonkeyPatch) -> Bench:
    return bench(str(tmp_path), monkeypatch)
