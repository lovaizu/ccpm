"""A state kept as a folder of JSON files, one folder for each state of what is kept, so that no
two writers clash and nothing is lost between them."""

from __future__ import annotations

import json
import os
from typing import Any


class FolderStore:
    def __init__(self, folder: str) -> None:
        self._folder = folder

    def path(self, data: str, state: str, name: str, make: bool = False) -> str:
        folder = os.path.join(data, self._folder, state)
        if make:
            os.makedirs(folder, exist_ok=True)
        return os.path.join(folder, f"{name}.json")

    def names(self, data: str, state: str) -> list[str]:
        folder = os.path.join(data, self._folder, state)
        if not os.path.isdir(folder):
            return []
        return sorted(
            name[: -len(".json")] for name in os.listdir(folder) if name.endswith(".json")
        )

    def read(self, data: str, state: str, name: str) -> dict[str, Any]:
        with open(self.path(data, state, name), encoding="utf-8") as f:
            kept: dict[str, Any] = json.load(f)
        return kept

    def write(self, data: str, state: str, kept: dict[str, Any]) -> None:
        """Renamed into place whole, so that no reader sees one half written."""
        path = self.path(data, state, kept["id"], make=True)
        writing = f"{path}.writing"
        with open(writing, "w", encoding="utf-8") as f:
            f.write(json.dumps(kept) + "\n")
        os.replace(writing, path)
