"""The private repository's own README, so that the user who opens it on GitHub knows what it holds
and why."""

from __future__ import annotations

import os

_FILE = "README.md"
# TODO(rn@ccpm): the evaluations for every piece in knowledge.json and each piece's own in its
# record, as dev/dog/architecture.md's concept model gives them, once records keeps them.
TEXT = """# dog's records

This private repository holds what [dog](https://github.com/lovaizu/ccpm/tree/main/plugins/dog)
keeps for its user, so that each of their computers picks up the same knowledge and work.

- `knowledge.json`: the few values of the user's, in their own words, and the arrangements for
  every piece, how each piece's work goes, so that the user says them once.
- `work/`: a record of each piece of work under way, by its repository and branch, so that every
  computer knows which computer runs the piece, its own arrangements apart from every piece's, and
  how far it got and what's next.
- `archive/`: the record of each piece once it ends, for the user to look back on.

Only dog's records script writes here, so that each record keeps its form and holds no secret.
"""


def write_where_missing(clone: str) -> None:
    """Only where missing, so that a README the user wrote stays theirs."""
    path = os.path.join(clone, _FILE)
    if not os.path.exists(path):
        with open(path, "w", encoding="utf-8") as f:
            f.write(TEXT)
