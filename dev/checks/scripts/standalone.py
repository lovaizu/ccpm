from __future__ import annotations

import json
import os
import re
import subprocess
import sys
from typing import Any

PLUGINS = "plugins"
LINK = re.compile(r"(!?)(\[[^\]]*\]\()([^)\s]+)(\))")
FENCED_CODE = re.compile(r"(?ms)(^```.*?^```)")
OTHER_SITE_OR_SAME_PAGE = re.compile(r"^(?:[a-z][a-z0-9+.-]*:|#)")
PLUGIN_PATH = re.compile(r"(?:^|/)plugins/([a-z0-9-]+)/")


def texts(value: Any) -> list[str]:
    if isinstance(value, str):
        return [value]
    if isinstance(value, list):
        return [t for item in value for t in texts(item)]
    if isinstance(value, dict):
        return [t for v in value.values() for t in texts(v)]
    return []


def held(folder: str) -> list[str]:
    listed = subprocess.run(
        ["git", "ls-files", folder], capture_output=True, text=True, check=True
    ).stdout
    return listed.split()


def outside(plugin: str, start: str, target: str) -> str | None:
    reached = os.path.normpath(os.path.join(os.path.dirname(start), target.split("#")[0]))
    return reached if not (reached + "/").startswith(plugin + "/") else None


def dependencies(plugin: str) -> list[str]:
    with open(os.path.join(plugin, ".claude-plugin", "plugin.json"), encoding="utf-8") as f:
        named = json.load(f).get("dependencies", [])
    return [(each["name"] if isinstance(each, dict) else each).split("@")[0] for each in named]


def faults_of(plugin: str, uses: list[str]) -> list[str]:
    found = []
    for path in held(plugin):
        if os.path.islink(path):
            found += link_faults(plugin, path, uses)
            continue
        if path.endswith(".json"):
            found += json_faults(plugin, path)
        if path.endswith((".md", ".json")):
            found += text_faults(plugin, path, uses)
    return found + license_faults(plugin)


def link_faults(plugin: str, path: str, uses: list[str]) -> list[str]:
    gone = outside(plugin, path, os.readlink(path))
    into = PLUGIN_PATH.match(gone + "/") if gone else None
    comes_with_the_install = into and into.group(1) in uses
    if gone and not comes_with_the_install:
        return [f"{path}: links to {gone}, outside the plugin"]
    return []


def json_faults(plugin: str, path: str) -> list[str]:
    with open(path, encoding="utf-8") as f:
        named = [value for value in texts(json.load(f)) if value.startswith(".")]
    gone = [outside(plugin, path, value) for value in named]
    return [f"{path}: names {each}, outside the plugin" for each in gone if each]


def text_faults(plugin: str, path: str, uses: list[str]) -> list[str]:
    with open(path, encoding="utf-8") as f:
        text = f.read()
    outside_fences = "".join(
        p if n % 2 == 0 else "\n" * p.count("\n") for n, p in enumerate(FENCED_CODE.split(text))
    )
    found = []
    for number, line in enumerate(outside_fences.split("\n"), 1):
        if path.endswith(".md"):
            targets = [link.group(3) for link in LINK.finditer(line)]
            gone = [
                outside(plugin, path, t) for t in targets if not OTHER_SITE_OR_SAME_PAGE.match(t)
            ]
            found += [
                f"{path}:{number}: links to {each}, outside the plugin" for each in gone if each
            ]
        for other in PLUGIN_PATH.findall(line):
            if other != os.path.basename(plugin) and other not in uses:
                found.append(
                    f"{path}:{number}: uses {other}, which {plugin}/.claude-plugin/plugin.json"
                    " doesn't name in dependencies"
                )
    return found


def license_faults(plugin: str) -> list[str]:
    licensed = os.path.join(plugin, "LICENSE")
    if not os.path.isfile(licensed):
        return [f"{licensed}: missing; copy the repository's LICENSE there"]
    with open("LICENSE", "rb") as top, open(licensed, "rb") as own:
        if top.read() != own.read():
            return [f"{licensed}: differs from the repository's LICENSE"]
    return []


def main(argv: list[str]) -> int:
    if argv != ["check"]:
        print("usage: standalone.py check", file=sys.stderr)
        return 2
    plugins = sorted(
        os.path.join(PLUGINS, name)
        for name in os.listdir(PLUGINS)
        if os.path.isfile(os.path.join(PLUGINS, name, ".claude-plugin", "plugin.json"))
    )
    uses = {os.path.basename(p): dependencies(p) for p in plugins}
    found = []
    for name, used in sorted(uses.items()):
        for other in used:
            if name < other and name in uses.get(other, []):
                found.append(f"{name} and {other} depend on each other; keep one direction")
    for plugin in plugins:
        found += faults_of(plugin, uses[os.path.basename(plugin)])
    for line in found:
        print(f"standalone.py: {line}", file=sys.stderr)
    return 1 if found else 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
