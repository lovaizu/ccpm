#!/bin/sh
# Makes tidy, the walkthrough's demo project, a small Python tool, as a git repository in the
# folder given, which must not exist yet.
#
#   sh dev/spot/video/demo.sh <folder>
set -e
[ -n "$1" ] && [ ! -e "$1" ] || { echo "demo.sh: give a folder that doesn't exist yet" >&2; exit 2; }
mkdir -p "$1/src/tidy"
cd "$1"
git init -q -b main

cat > README.md <<'EOF'
# tidy

tidy trims the spaces at the ends of lines and the blank lines at the end of your text files.

## Installation

Install tidy with pip:

```console
pip install tidy
```

## Usage

Give tidy the files to trim:

```console
tidy notes.txt
```

## Options

| Option | What it does |
| --- | --- |
| `--check` | Lists the files that tidy would change, and changes none |
| `--tabs` | Turns the tabs at the start of each line into four spaces |
EOF

cat > pyproject.toml <<'EOF'
[project]
name = "tidy"
version = "0.1.0"
description = "Trims the spaces at the ends of lines and the blank lines at the end of text files."

[project.scripts]
tidy = "tidy.cli:main"
EOF

cat > src/tidy/__init__.py <<'EOF'
"""tidy trims the spaces at the ends of lines and the blank lines at the end of text files."""
EOF

cat > src/tidy/cli.py <<'EOF'
"""The command line of tidy: which files to trim, and how."""

import argparse
import sys
from pathlib import Path

TAB_WIDTH = 4


def parse_args(argv):
    """Gives the options and the files of the command line."""
    parser = argparse.ArgumentParser(prog="tidy", description=__doc__)
    parser.add_argument("files", nargs="+", type=Path, help="the files to trim")
    parser.add_argument(
        "--check",
        action="store_true",
        help="list the files that tidy would change, and change none",
    )
    parser.add_argument(
        "--tabs",
        action="store_true",
        help="turn the tabs at the start of each line into spaces",
    )
    return parser.parse_args(argv)


def expand_tabs(line):
    """Gives the line with each tab at its start turned into spaces."""
    stripped = line.lstrip("\t")
    tabs = len(line) - len(stripped)
    return " " * (tabs * TAB_WIDTH) + stripped


def trim_lines(lines, tabs):
    """Gives the lines without the spaces at their ends."""
    trimmed = []
    for line in lines:
        line = line.rstrip()
        if tabs:
            line = expand_tabs(line)
        trimmed.append(line)
    return trimmed


def trim_end(lines):
    """Gives the lines without the blank lines at their end."""
    while lines and lines[-1] == "":
        lines.pop()
    return lines


def tidy_text(text, tabs=False):
    """Gives the text trimmed, ending with one line break."""
    lines = trim_end(trim_lines(text.splitlines(), tabs))
    return "\n".join(lines) + "\n" if lines else ""


def tidy_file(path, check, tabs):
    """Trims the file at `path`, or only tells whether it would, and gives whether it changes."""
    text = open(path).read()
    tidied = tidy_text(text, tabs)
    if tidied == text:
        return False
    if check:
        print(path)
    else:
        path.write_text(tidied)
    return True


def main(argv=None):
    """Runs tidy on the files of the command line."""
    args = parse_args(sys.argv[1:] if argv is None else argv)
    changed = [path for path in args.files if tidy_file(path, args.check, args.tabs)]
    return 1 if args.check and changed else 0


if __name__ == "__main__":
    sys.exit(main())
EOF

git add -A
git -c user.name=tidy -c user.email=tidy@example.invalid commit -q -m "tidy trims text files"
