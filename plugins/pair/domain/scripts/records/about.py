"""The private repository's own README, so that the user who opens it on GitHub knows what it holds
and why."""

from __future__ import annotations

import os

_FILE = "README.md"
TEXT = """# pair's records

This private repository holds what [pair](https://github.com/lovaizu/ccpm/tree/main/plugins/pair)
keeps for its user, so that each of their computers picks up the same knowledge and work.

- `knowledge.json`: the few values that pair judges each point by, in the user's own words, so that
  pair judges as the user does, and how pair handles every piece, so that the user says it once.
- `work/`: a record of each piece of work under way, by its repository and branch, so that every
  computer knows which computer runs the piece, how pair handles it apart from every piece, and how
  far it got and what's next.
- `archive/`: the record of each piece once it ends, for the user to look back on.

Only pair's records script writes here, so that each record keeps its form and holds no secret.
"""


def write_where_missing(clone: str) -> None:
    """Only where missing, so that a README the user wrote stays theirs."""
    path = os.path.join(clone, _FILE)
    if not os.path.exists(path):
        with open(path, "w", encoding="utf-8") as f:
            f.write(TEXT)
