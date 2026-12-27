from __future__ import annotations

import os
import subprocess
import sys
from pathlib import Path

import pytest

CHECK = Path(__file__).resolve().parents[2] / "comments"
GIT_WITHOUT_THE_MACHINES_SETTINGS = {
    "GIT_CONFIG_GLOBAL": os.devnull,
    "GIT_CONFIG_SYSTEM": os.devnull,
}


class Repository:
    def __init__(self, folder: Path) -> None:
        self.folder = folder
        subprocess.run(
            ["git", "init", "-q"],
            cwd=folder,
            env=dict(os.environ, **GIT_WITHOUT_THE_MACHINES_SETTINGS),
            check=True,
        )

    def write(self, path: str, text: str) -> None:
        file = self.folder / path
        file.parent.mkdir(parents=True, exist_ok=True)
        file.write_text(text, encoding="utf-8")

    def check(self, *paths: str, **env: str) -> subprocess.CompletedProcess:
        return subprocess.run(
            [sys.executable, str(CHECK), *paths],
            cwd=self.folder,
            env=dict(os.environ, **GIT_WITHOUT_THE_MACHINES_SETTINGS, **env),
            check=False,
            capture_output=True,
            text=True,
            timeout=60,
        )


@pytest.fixture
def repository(tmp_path: Path) -> Repository:
    return Repository(tmp_path)


def places_found(done: subprocess.CompletedProcess) -> list[str]:
    return sorted(
        {
            ":".join(line.split(":")[:2])
            for line in done.stdout.splitlines()
            if "error[" in line or "would hide" in line
        }
    )


def assert_passes(done: subprocess.CompletedProcess) -> None:
    assert (done.returncode, places_found(done)) == (0, []), done.stdout + done.stderr


def assert_refuses(done: subprocess.CompletedProcess, *places: str) -> None:
    assert (done.returncode, places_found(done)) == (1, sorted(places)), done.stdout + done.stderr


@pytest.mark.parametrize(
    "name, text",
    [
        ("a.py", "x = 1  # why\n"),
        ("a.ts", "const a = 1; // why\n"),
        ("a.mts", "const a = 1; // why\n"),
        ("a.tsx", "const a = <div>{/* why */}</div>;\n"),
        ("a.mjs", "const a = 1; // why\n"),
        ("a.js", "const a = 1; // why\n"),
        ("a.sh", "echo a # why\n"),
        ("bin/overnight", "#!/bin/sh\n# why\n"),
        ("a.css", "a { color: red; } /* why */\n"),
    ],
)
def test_refuses_a_comment_in_each_language(repository, name: str, text: str) -> None:
    """Given a file that holds a comment, in each language of the repository's code
    When the check takes its folder
    Then it refuses the comment at its file and line."""
    repository.write(f"code/{name}", text)
    line = 2 if text.startswith("#!") else 1
    assert_refuses(repository.check("code"), f"code/{name}:{line}")


@pytest.mark.parametrize(
    "text",
    [
        pytest.param('"""What the module does."""\n', id="module"),
        pytest.param('def f():\n    """What f does."""\n', id="function"),
        pytest.param('x = 1\n"""What x is."""\n', id="after a statement"),
        pytest.param('def f():\n    ("""What f does.""")\n', id="in parentheses"),
    ],
)
def test_refuses_a_docstring(repository, text: str) -> None:
    """Given Python whose string stands alone as a docstring does
    When the check takes it
    Then it refuses that string."""
    repository.write("code/a.py", text)
    assert repository.check("code").returncode == 1


def test_passes_a_string_that_holds_what_looks_like_a_comment(repository) -> None:
    """Given strings that hold comment signs and the word that silences ast-grep
    When the check takes them
    Then it passes."""
    repository.write("code/a.py", 'x = "# why ast-grep-ignore"\n')
    repository.write("code/a.ts", 'const a = "// why /* why */";\n')
    assert_passes(repository.check("code"))


def test_passes_code_without_comments_and_says_nothing(repository) -> None:
    """Given code without comments
    When the check takes it
    Then it passes and prints nothing."""
    repository.write("code/a.py", "x = 1\n")
    done = repository.check("code")
    assert (done.returncode, done.stdout, done.stderr) == (0, "", "")


@pytest.mark.parametrize(
    "name, directive",
    [
        ("a.py", "# noqa"),
        ("a.py", "# noqa: E501, F401"),
        ("a.py", "# type: ignore[arg-type]"),
        ("a.py", "# pragma: no cover"),
        ("a.py", "# pyrefly: ignore[bad-return]"),
        ("a.py", "# pylint: disable=duplicate-code"),
        ("a.py", "# fmt: off"),
        ("a.ts", '/// <reference types="vite/client" />'),
        ("a.ts", "/* istanbul ignore next */"),
        ("a.ts", "// oxlint-disable-next-line no-console"),
        ("a.ts", "/* eslint-disable */"),
        ("a.ts", "// @ts-expect-error"),
        ("a.ts", "/* @vite-ignore */"),
        ("a.ts", "// oxfmt-ignore"),
        ("a.ts", "// jscpd:ignore-start"),
        ("a.tsx", "// @ts-ignore"),
        ("a.sh", "# shellcheck disable=SC2016,SC2086"),
        ("a.css", "/* stylelint-disable-next-line */"),
    ],
)
def test_passes_a_directive_to_a_tool(repository, name: str, directive: str) -> None:
    """Given a directive to a tool, alone
    When the check takes it
    Then it passes."""
    repository.write(f"code/{name}", f"{directive}\n")
    assert_passes(repository.check("code"))


@pytest.mark.parametrize(
    "name, comment",
    [
        ("a.py", "# noqa: E501 because the URL is long"),
        ("a.ts", "/* istanbul ignore if -- fetch() throws TypeError alone */"),
        ("a.sh", "# shellcheck disable=SC2086 # one argument for each package"),
    ],
)
def test_refuses_prose_after_a_directive(repository, name: str, comment: str) -> None:
    """Given a directive with prose after it, which would go out of date as any comment does
    When the check takes it
    Then it refuses the comment."""
    repository.write(f"code/{name}", f"{comment}\n")
    assert_refuses(repository.check("code"), f"code/{name}:1")


@pytest.mark.parametrize(
    "name, notice",
    [
        ("a.py", "# SPDX-License-Identifier: MIT"),
        ("a.sh", "# Copyright (c) 2026 Somebody"),
        ("a.ts", "/*! @license MIT */"),
        ("a.css", "/* SPDX-License-Identifier: MIT */"),
    ],
)
def test_passes_a_license_notice(repository, name: str, notice: str) -> None:
    """Given a license notice
    When the check takes it
    Then it passes."""
    repository.write(f"code/{name}", f"{notice}\n")
    assert_passes(repository.check("code"))


@pytest.mark.parametrize("name", ["a.py", "a.sh", "bin/overnight"])
def test_passes_the_shebang_on_the_first_line(repository, name: str) -> None:
    """Given a script that opens with its shebang
    When the check takes it
    Then it passes."""
    repository.write(f"code/{name}", "#!/usr/bin/env sh\n")
    assert_passes(repository.check("code"))


def test_refuses_a_shebang_below_the_first_line(repository) -> None:
    """Given a line like a shebang that doesn't open the file
    When the check takes it
    Then it refuses it, as it's a comment there."""
    repository.write("code/a.sh", "echo a\n#!/bin/sh\n")
    assert_refuses(repository.check("code"), "code/a.sh:2")


def test_passes_a_test_docstring_of_given_when_then(repository) -> None:
    """Given a test whose docstring states its Given, When, and Then
    When the check takes it
    Then it passes."""
    repository.write(
        "tests/test_a.py",
        'def test_a():\n    """Given a\n    When b\n    Then c."""\n',
    )
    assert_passes(repository.check("tests"))


@pytest.mark.parametrize(
    "path, text",
    [
        pytest.param(
            "tests/test_a.py", 'def test_a():\n    """Given a, when b."""\n', id="no When and Then"
        ),
        pytest.param(
            "tests/test_a.py",
            'def helper():\n    """Given a\n    When b\n    Then c."""\n',
            id="no test",
        ),
        pytest.param(
            "code/test_a.py",
            'def test_a():\n    """Given a\n    When b\n    Then c."""\n',
            id="outside tests",
        ),
    ],
)
def test_refuses_any_other_docstring(repository, path: str, text: str) -> None:
    """Given a docstring that isn't the Given, When, and Then of a test
    When the check takes it
    Then it refuses it."""
    repository.write(path, text)
    assert_refuses(repository.check(path), f"{path}:2")


@pytest.mark.parametrize(
    "name, text",
    [
        ("a.py", "# Given a\n# that goes on\n# When b\n# Then c\n"),
        ("a.ts", "// Given a\n// When b\n// Then c\n"),
        ("a.ts", "/** Given a, When b, Then c */\n"),
    ],
)
def test_passes_the_given_when_then_comments_of_a_test(repository, name: str, text: str) -> None:
    """Given a test whose comments state its Given, When, and Then
    When the check takes it
    Then it passes."""
    repository.write(f"tests/{name}", text)
    assert_passes(repository.check("tests"))


def test_refuses_any_other_comment_of_a_test(repository) -> None:
    """Given a comment in a test that no Given, When, or Then leads
    When the check takes it
    Then it refuses it."""
    repository.write("tests/a.py", "x = 1  # why\n")
    assert_refuses(repository.check("tests"), "tests/a.py:1")


def test_refuses_given_when_then_comments_outside_tests(repository) -> None:
    """Given a comment that opens with Given, outside the tests
    When the check takes it
    Then it refuses it."""
    repository.write("code/a.py", "# Given a\n")
    assert_refuses(repository.check("code"), "code/a.py:1")


@pytest.mark.parametrize(
    "name, text, line",
    [
        ("a.py", "# ast-grep-ignore\nx = 1  # why\n", 1),
        ("a.py", "# ast-grep-ignore\n\nx = 1  # why\n", 1),
        ("a.py", "x = 1  # ast-grep-ignore\n", 1),
        ("a.ts", "// ast-grep-ignore: typescript-comment\n// why\n", 1),
        ("a.tsx", "/* ast-grep-ignore */\n", 1),
        ("a.sh", "# ast-grep-ignore\n\necho a\n", 1),
        ("a.css", "/* ast-grep-ignore */\n", 1),
    ],
)
def test_refuses_what_would_silence_a_finding(repository, name: str, text: str, line: int) -> None:
    """Given a comment that has ast-grep pass over the lines beside it or the whole file
    When the check takes it
    Then it refuses that comment at its line."""
    repository.write(f"code/{name}", text)
    done = repository.check("code")
    assert done.returncode == 1
    assert f"code/{name}:{line}: ast-grep-ignore" in done.stdout


@pytest.mark.parametrize(
    "name, text",
    [
        ("a.py", "x = (1\n"),
        ("a.ts", "const a = `never closed;\n"),
        ("a.tsx", "const a = <div>;\n"),
        ("a.sh", 'echo "never closed\n'),
    ],
)
def test_refuses_a_file_that_it_cannot_parse(repository, name: str, text: str) -> None:
    """Given code that the parser makes an error node of
    When the check takes it
    Then it refuses the file, as a comment there could pass unseen."""
    repository.write(f"code/{name}", text)
    done = repository.check("code")
    assert done.returncode == 1
    assert "unparsed" in done.stdout


def test_passes_css_that_only_its_parser_takes_as_an_error(repository) -> None:
    """Given CSS of Tailwind, which the parser makes error nodes of
    When the check takes it
    Then it passes."""
    repository.write(
        "code/a.css", '@import "tailwindcss" source(".");\n@theme { --a-*: initial; }\n'
    )
    assert_passes(repository.check("code"))


@pytest.mark.parametrize(
    "path",
    [
        "plugins/a/dist/a.ts",
        "plugins/a/packages/a/a.ts",
        "dev/spot/file-routes.d.ts",
        ".claude/hooks/check-texts.sh",
    ],
)
def test_passes_over_what_a_tool_writes(repository, path: str) -> None:
    """Given a comment in a file that a tool writes
    When the check takes the folder above it
    Then it passes."""
    repository.write(
        path, "# written by a tool\n" if path.endswith(".sh") else "// written by a tool\n"
    )
    assert_passes(repository.check("."))


def test_passes_over_what_git_ignores(repository) -> None:
    """Given a comment in a folder that .gitignore names, such as installed packages
    When the check takes the folder above it
    Then it passes."""
    repository.write(".gitignore", "node_modules/\n")
    repository.write("code/node_modules/a.ts", "// why\n")
    assert_passes(repository.check("code"))


def test_checks_hidden_folders(repository) -> None:
    """Given a comment in a hidden folder, such as .claude/hooks
    When the check takes the folder above it
    Then it refuses it."""
    repository.write(".claude/a.sh", "# why\n")
    assert_refuses(repository.check("."), ".claude/a.sh:1")


def test_checks_each_folder_and_file_that_it_is_given_and_no_other(repository) -> None:
    """Given comments in a folder and a file that the check is given, and in one that it isn't
    When the check takes them
    Then it refuses those of the given ones alone."""
    for path in ["one/a.py", "setup.sh", "other/a.py"]:
        repository.write(path, "# why\n")
    assert_refuses(repository.check("one", "setup.sh"), "one/a.py:1", "setup.sh:1")


def test_given_nothing_to_check_says_how_to_name_it(repository) -> None:
    """Given no folder or file
    When the check runs
    Then it exits 2 and shows how to name one."""
    done = repository.check()
    assert done.returncode == 2
    assert "python3 dev/checks/comments plugins/rn" in done.stderr


def test_given_a_path_that_is_not_there_names_it(repository) -> None:
    """Given a path where nothing lies, beside one that holds code
    When the check takes them
    Then it exits 2 and names that path, so that a mistyped one never passes."""
    repository.write("code/a.py", "x = 1\n")
    done = repository.check("code", "cdoe")
    assert done.returncode == 2
    assert "cdoe" in done.stderr


def test_without_ast_grep_says_how_to_install_it(repository, tmp_path: Path) -> None:
    """Given a machine without ast-grep
    When the check takes a folder
    Then it exits 2 and names the command that installs it."""
    repository.write("code/a.py", "x = 1\n")
    done = repository.check("code", PATH=str(tmp_path / "empty"))
    assert done.returncode == 2
    assert "sh setup.sh" in done.stderr


def test_says_that_it_could_not_check_where_ast_grep_fails(repository, tmp_path: Path) -> None:
    """Given an ast-grep that fails
    When the check takes a folder
    Then it exits 2, not as though it found no comment."""
    repository.write("code/a.py", "x = 1\n")
    repository.write("tools/ast-grep", "#!/bin/sh\nexit 8\n")
    (tmp_path / "tools/ast-grep").chmod(0o755)
    done = repository.check("code", PATH=str(tmp_path / "tools"))
    assert done.returncode == 2
    assert "scan failed" in done.stderr
