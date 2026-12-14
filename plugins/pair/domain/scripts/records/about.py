"""The private repository's own README, so that the user who opens it on GitHub knows what it holds
and why."""

from __future__ import annotations

import os

_FILE = "README.md"
TEXT = """# pair's records

This private repository holds what [pair](https://github.com/lovaizu/ccpm/tree/main/plugins/pair)
keeps for its user, so that each of their computers picks up the same lessons and work.

- `knowledge/`: the few lessons that pair keeps, in its own words, a file each, listed in
  `knowledge/README.md`, so that a conversation reads the list at its start and a lesson whole
  only when its case comes. pair folds or removes the rest, so that the list stays short enough
  to use.
- `work/`: a record of each piece of work under way, by its repository and branch, so that every
  computer knows where the piece stands and which computer runs it.
- `archive/`: the record of each piece once it ends, for the user to look back on.

Only pair's records script writes here, so that each record keeps its form and holds no secret.
"""


# Each text that an earlier pair wrote, which says what is no longer true, such as that the user
# agreed to each lesson.
_EARLIER = (
    """# pair's records

This private repository holds what [pair](https://github.com/lovaizu/ccpm/tree/main/plugins/pair)
keeps for its user, so that each of their computers picks up the same lessons and work.

- `knowledge/`: the lessons that the user agreed to, a file each, listed in `knowledge/README.md`,
  so that a conversation reads the list at its start and a lesson whole only when its case comes.
- `work/`: a record of each piece of work under way, by its repository and branch, so that every
  computer knows where the piece stands and which computer runs it.
- `archive/`: the record of each piece once it ends, for the user to look back on.

Only pair's records script writes here, so that each record keeps its form and holds no secret.
""",
)


def write_unless_the_users(clone: str) -> None:
    """Only where missing or an earlier pair's, so that a README the user wrote stays theirs."""
    path = os.path.join(clone, _FILE)
    if os.path.exists(path):
        with open(path, encoding="utf-8") as f:
            if f.read() not in _EARLIER:
                return
    with open(path, "w", encoding="utf-8") as f:
        f.write(TEXT)
