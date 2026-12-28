"""Where rn's work and its records lie, what the work is called, and which rn writes them."""

from __future__ import annotations

import hashlib
import json
import os
import re
import tempfile
from dataclasses import dataclass
from datetime import date

from fault import Wrong

# The work's slug, at most five words, so that its folder's name stays short enough to read.
_SLUG = re.compile(r"[a-z0-9]+(-[a-z0-9]+){0,4}")
_FOLDER = re.compile(r"(.+)/\.rn/([0-9]{8}-[a-z0-9]+(?:-[a-z0-9]+){0,4})")


@dataclass(frozen=True)
class WorkPlace:
    worktree: str
    name: str

    @property
    def folder(self) -> str:
        return os.path.join(self.worktree, ".rn", self.name)

    @property
    def steering(self) -> str:
        return os.path.join(self.folder, "steering.json")

    @property
    def closed(self) -> str:
        return os.path.join(self.folder, "closed.json")

    @property
    def tasks(self) -> str:
        return os.path.join(self.folder, "tasks")

    @property
    def design(self) -> str:
        return os.path.join(self.folder, "design", "design.json")

    @property
    def plan(self) -> str:
        return os.path.join(self.folder, "plan", "plan.json")


def temporary(work: WorkPlace, prefix: str) -> str:
    """The work's own folder in the system's temporary folder, the same after a stop. Works of two
    repositories can share a name, and removing one's folder would take the other's with it, so the
    name tells where the work lies too."""
    where = hashlib.sha256(os.path.realpath(work.folder).encode()).hexdigest()[:16]
    return os.path.join(tempfile.gettempdir(), f"{prefix}-{work.name}-{where}")


def version(plugin_root: str) -> str:
    with open(os.path.join(plugin_root, ".claude-plugin", "plugin.json"), encoding="utf-8") as f:
        return str(json.load(f)["version"])


def named(today: date, slug: str) -> str:
    if not _SLUG.fullmatch(slug):
        raise Wrong(
            f"the slug {slug!r} isn't the name of rn's work; give one to five lower-case English"
            " words joined by -, such as see-it-work-early"
        )
    return f"{today:%Y%m%d}-{slug}"


def of_folder(cwd: str, folder: str) -> WorkPlace:
    path = os.path.normpath(os.path.join(cwd, folder))
    found = _FOLDER.fullmatch(path)
    if not found:
        raise Wrong(
            f"{folder}: isn't the folder of rn's work, which takes the form <worktree>/.rn/<name>"
        )
    if not os.path.isdir(path):
        raise Wrong(f"{folder}: no such folder; give the work's folder as made")
    return WorkPlace(found[1], found[2])
