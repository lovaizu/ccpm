from __future__ import annotations

import rn_files
from steering.ost import aimed


def test_a_target_deep_in_the_tree_is_found() -> None:
    """Given a tree whose target lies under a smaller opportunity.
    When the target is asked.
    Then it's that solution."""
    tree = rn_files.ost()["opportunities"]
    picked = tree.pop(0)
    tree[0]["children"] = [picked]
    assert aimed(tree) == rn_files.target_of({"ost": rn_files.ost()})


def test_a_tree_with_no_target_has_none() -> None:
    """Given a tree whose one solution isn't the target.
    When the target is asked.
    Then there's none."""
    assert aimed(rn_files.ost(target=False)["opportunities"]) is None
