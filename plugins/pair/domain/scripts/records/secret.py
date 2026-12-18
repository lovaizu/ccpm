"""What records takes for a secret, a token, a key, or a password, by the forms that their makers
give them, so that none enters the private repository."""

from __future__ import annotations

import re

_SECRETS = (
    ("a GitHub token", re.compile(r"\b(?:gh[opsur]_[A-Za-z0-9]{36,}|github_pat_\w{22,})")),
    (
        "an API key",
        re.compile(
            r"\b(?:sk-[\w-]{20,}|AKIA[0-9A-Z]{16}|AIza[\w-]{35}|xox[abposr]-[A-Za-z0-9-]{10,})"
        ),
    ),
    ("a private key", re.compile(r"-----BEGIN [A-Z ]*PRIVATE KEY-----")),
    # A value of eight characters or more, as a shorter one, such as "password: ask", is more
    # likely the words of a value than a password.
    (
        "a password",
        re.compile(
            r"(?i)\b(?:password|passwd|secret|token|api[_-]?key)\b[\"']?\s*[:=]\s*[\"']?"
            r"[^\s\"'<>]{8,}"
        ),
    ),
)


def found_in(text: str) -> str | None:
    for number, line in enumerate(text.splitlines(), 1):
        for kind, form in _SECRETS:
            if form.search(line):
                return f"{kind} on line {number}"
    return None
