"""The cases of words.py, each with its Given, When, and Then."""

from __future__ import annotations

from pathlib import Path

import pytest
import words


def _settings(folder: Path, text: str) -> dict[str, str]:
    folder.mkdir(parents=True, exist_ok=True)
    (folder / "settings.json").write_text(text, encoding="utf-8")
    return {"CLAUDE_CONFIG_DIR": str(folder)}


@pytest.mark.parametrize("value", ["日本語", "Japanese", "japanese", "ja", "ja-JP"])
def test_isjapanese_a_value_that_names_japanese(value: str) -> None:
    r"""Given a value of the language setting that names Japanese.
    When is_japanese reads it.
    Then it is true.
    """
    assert words.is_japanese(value)


@pytest.mark.parametrize("value", ["English", "français", "", "jam"])
def test_isjapanese_a_value_that_names_another_language(value: str) -> None:
    r"""Given a value of the language setting that names another language, or none.
    When is_japanese reads it.
    Then it is false.
    """
    assert not words.is_japanese(value)


def test_languageof_a_setting_that_names_japanese_and_one_that_names_english(
    tmp_path: Path,
) -> None:
    r"""Given a settings.json whose language is "日本語", and another whose language is "English".
    When language_of reads each folder as CLAUDE_CONFIG_DIR.
    Then the first is "ja" and the second is "en".
    """
    japanese = _settings(tmp_path / "a", '{"language": "日本語"}')
    english = _settings(tmp_path / "b", '{"language": "English"}')
    assert (words.language_of(japanese), words.language_of(english)) == ("ja", "en")


def test_languageof_no_language_key_no_file_and_a_file_that_is_no_json(tmp_path: Path) -> None:
    r"""Given a settings.json with no language key, a folder with no settings.json, and one whose
        settings.json is not JSON, and one whose settings.json holds a list.
    When language_of reads each.
    Then each is "en".
    """
    folders = [
        _settings(tmp_path / "none", "{}"),
        {"CLAUDE_CONFIG_DIR": str(tmp_path / "missing")},
        _settings(tmp_path / "broken", "{"),
        _settings(tmp_path / "list", "[]"),
    ]
    assert [words.language_of(each) for each in folders] == ["en"] * 4


def test_languageof_no_config_folder_given_and_a_home(tmp_path: Path) -> None:
    r"""Given no CLAUDE_CONFIG_DIR and a HOME whose .claude/settings.json names Japanese.
    When language_of reads the environment.
    Then it is "ja".
    """
    _settings(tmp_path / ".claude", '{"language": "ja"}')
    assert words.language_of({"HOME": str(tmp_path)}) == "ja"
