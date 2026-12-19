"""What a case carries while the body that it reaches is a later task's to build."""

from __future__ import annotations

import pytest

# TODO(rn@ccpm): task 003 builds each body that these cases reach, and removes this mark and each
# use of it. Until then each case fails as expected, so a push and CI pass, and strict fails the
# run once a case passes, until its mark is gone.
NOT_BUILT = pytest.mark.xfail(strict=True, reason="the body is task 003's to build")
