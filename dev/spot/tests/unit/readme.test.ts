// The README asks for the Claude Code version that spot was last tried on, which the test records
// name, so that a user on an older one updates before they meet a failure. Recording again on a
// newer Claude Code fails this test until the README asks for that version.
import { expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { basename, join } from "node:path";
import { PLUGIN } from "./processes";

const TESTS = join(import.meta.dir, "..");
const RECORDS = [
  { folder: join(TESTS, "e2e", "recorded"), files: "*/claude-code-*.json" },
  { folder: join(TESTS, "unit", "hooks", "recorded"), files: "claude-code-*.json" },
];

function versionsRecorded(): string[] {
  return RECORDS.flatMap(({ folder, files }) =>
    [...new Bun.Glob(files).scanSync(folder)].map(versionNamedBy),
  );
}

function versionNamedBy(file: string): string {
  const version = /^claude-code-(\d+\.\d+\.\d+)/.exec(basename(file))?.[1];
  if (version === undefined) throw new Error(`${file} names no Claude Code version`);
  return version;
}

function newest(versions: string[]): string {
  return versions.reduce((newer, version) =>
    Bun.semver.order(version, newer) > 0 ? version : newer,
  );
}

function versionAskedByReadme(): string | undefined {
  const readme = readFileSync(join(PLUGIN, "README.md"), "utf-8");
  return /Claude Code (\d+\.\d+\.\d+) or later/.exec(readme)?.[1];
}

test("Given spot's test records, when the README's Claude Code version is read, then it's the newest version that the records name", () => {
  expect(versionAskedByReadme()).toBe(newest(versionsRecorded()));
});
