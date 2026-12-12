"""Where Claude Code keeps pair's setting of the private repository on this computer, so that the
name the user gave at /pair:up reaches pair from the next start, where the user sets every
plugin."""

from __future__ import annotations

import json
import os
import tempfile
from typing import Any

# Claude Code names a plugin's data folder by its plugin's ID, pair@<marketplace>, with the @ made
# a -, and names pair loaded by --plugin-dir pair@inline.
_DATA_PREFIX = "pair-"


def path_of(home: str) -> str:
    return os.path.join(home, ".claude", "settings.json")


def plugin_of(data: str) -> str:
    return f"pair@{os.path.basename(os.path.normpath(data))[len(_DATA_PREFIX) :]}"


def keep(path: str, plugin: str, repository: str) -> None:
    """Written whole by a rename, so that a Claude Code that reads the settings meanwhile never
    meets half of them."""
    settings = _read(path)
    entry = settings.setdefault("pluginConfigs", {}).setdefault(plugin, {})
    entry.setdefault("options", {})["repository"] = repository
    folder = os.path.dirname(path)
    with tempfile.NamedTemporaryFile(
        "w", encoding="utf-8", dir=folder, prefix=".settings.", delete=False
    ) as written:
        json.dump(settings, written, indent=2, ensure_ascii=False)
        written.write("\n")
    os.replace(written.name, path)


def _read(path: str) -> dict[str, Any]:
    if not os.path.exists(path):
        return {}
    with open(path, encoding="utf-8") as file:
        return json.load(file)
