"""What records checks of any JSON that it's given for the private repository, whatever its form."""

from __future__ import annotations

import json
from typing import Any

from fault import Refused

from records import secret


def read(text: str, what: str) -> Any:
    try:
        return json.loads(text)
    except ValueError as error:
        raise Refused(f"the {what} isn't JSON: {error}.") from None


def refuse_secret(text: str, what: str, instead: str) -> None:
    found = secret.found_in(text)
    if found:
        raise Refused(
            f"the {what} holds what looks like {found}, and dog keeps no secret in the private"
            f" repository. {instead}"
        )
