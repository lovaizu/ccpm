from __future__ import annotations

import json
import subprocess
import sys
from pathlib import Path

import pytest
from checks_doubles import REPOSITORY, isolated_git_env, make_repository, run


class Plugins:
    def __init__(self, root: Path) -> None:
        self.root = root
        (root / "LICENSE").write_text("the license")

    def plugin(self, name: str, *dependencies: str) -> Path:
        folder = self.root / "plugins" / name
        (folder / ".claude-plugin").mkdir(parents=True)
        manifest = {"name": name, "dependencies": list(dependencies)}
        (folder / ".claude-plugin/plugin.json").write_text(json.dumps(manifest))
        (folder / "LICENSE").write_text("the license")
        return folder

    def check(self) -> subprocess.CompletedProcess[str]:
        make_repository(self.root)
        script = str(REPOSITORY / "dev/checks/scripts/standalone.py")
        return run([sys.executable, script, "check"], self.root, isolated_git_env())


@pytest.fixture
def plugins(tmp_path: Path) -> Plugins:
    return Plugins(tmp_path)


@pytest.mark.parametrize(
    ("file", "text"),
    [
        pytest.param("README.md", "[a](../../README.md)", id="a link of a document"),
        pytest.param("hooks.json", '{"run": "../shared.sh"}', id="a path of a JSON file"),
    ],
)
def test_what_leads_out_of_a_plugins_folder_is_refused(
    plugins: Plugins, file: str, text: str
) -> None:
    """Given a plugin, of which Claude Code installs only its folder
    When a file of it leads out of the folder, where the install finds nothing
    Then it is refused."""
    (plugins.plugin("one") / file).write_text(text)
    result = plugins.check()
    assert result.returncode == 1
    assert "outside the plugin" in result.stderr


@pytest.mark.parametrize(
    "text",
    [
        pytest.param("```\n[a](../../x)\n```", id="in a fenced code block"),
        pytest.param("[a](https://example.com/x)", id="to another site"),
        pytest.param("[a](#here)", id="to a place in the same page"),
    ],
)
def test_what_links_to_no_file_of_the_repository_passes(plugins: Plugins, text: str) -> None:
    """Given a document whose link names no file of the repository
    When standalone.py checks it
    Then it passes."""
    (plugins.plugin("one") / "README.md").write_text(text)
    assert plugins.check().returncode == 0


@pytest.mark.parametrize(("dependencies", "code"), [(["two"], 0), ([], 1)])
def test_a_symbolic_link_into_another_plugin_passes_only_into_a_dependency(
    plugins: Plugins, dependencies: list[str], code: int
) -> None:
    """Given a symbolic link into another plugin, which comes with the install only where the
    plugin depends on that one
    When standalone.py checks it
    Then it passes only for a dependency."""
    (plugins.plugin("two") / "shared.md").write_text("")
    (plugins.plugin("one", *dependencies) / "shared.md").symlink_to("../two/shared.md")
    assert plugins.check().returncode == code


def test_two_plugins_that_depend_on_each_other_are_refused(plugins: Plugins) -> None:
    """Given two plugins that depend on each other, so that neither could change or install alone
    When standalone.py checks them
    Then they are refused."""
    plugins.plugin("one", "two")
    plugins.plugin("two", "one")
    result = plugins.check()
    assert result.returncode == 1
    assert "one and two depend on each other" in result.stderr


@pytest.mark.parametrize("own", [None, "another license"])
def test_a_plugin_without_the_repositorys_license_is_refused(
    plugins: Plugins, own: str | None
) -> None:
    """Given a plugin whose folder, given to a person alone, doesn't give them the repository's
    license
    When standalone.py checks it
    Then it is refused."""
    licensed = plugins.plugin("one") / "LICENSE"
    licensed.unlink()
    if own:
        licensed.write_text(own)
    result = plugins.check()
    assert result.returncode == 1
    assert "plugins/one/LICENSE" in result.stderr


@pytest.mark.parametrize(("dependencies", "code"), [(["two"], 0), ([], 1)])
def test_a_plugin_uses_another_only_as_its_dependency(
    plugins: Plugins, dependencies: list[str], code: int
) -> None:
    """Given a document of a plugin that names a file of another plugin
    When standalone.py checks it
    Then it passes only where the plugin names that one in its dependencies."""
    plugins.plugin("two")
    (plugins.plugin("one", *dependencies) / "README.md").write_text("plugins/two/run.py does it.")
    assert plugins.check().returncode == code
