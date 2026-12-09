// GitHub CLI as a script of spot's runs it to name the pull request's base branch: a program named
// gh in a folder of the test's own, put first on the PATH of the script, that answers
// `gh pr view --json baseRefName` as the real gh did, from a record of recorded/gh-2.105.0.json,
// which says how it was recorded, or with a field of the case's own where its Given names it.
import { chmodSync, symlinkSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { newFolder } from "../folders";
import recorded from "./recorded/gh-2.105.0.json";

/** The name of a recorded answer of gh. */
export type GhAnswer = keyof typeof recorded.calls;

// The environment whose PATH finds the program `script` as gh before any other.
function pathWithGh(script: string): Record<string, string> {
  const folder = newFolder();
  writeFileSync(join(folder, "gh"), script);
  chmodSync(join(folder, "gh"), 0o755);
  return { PATH: `${folder}:${process.env.PATH}` };
}

/**
 * Gives the environment in which gh answers as the record `name`, with the fields of `more` in its
 * place, and refuses, exiting with 2, any call other than `gh pr view --json baseRefName`.
 */
export function ghAnswering(
  name: GhAnswer,
  more: Partial<(typeof recorded.calls)[GhAnswer]> = {},
): Record<string, string> {
  const { exitCode, stdout, stderr } = { ...recorded.calls[name], ...more };
  const folder = newFolder();
  writeFileSync(join(folder, "stdout"), stdout);
  writeFileSync(join(folder, "stderr"), stderr);
  return pathWithGh(
    [
      "#!/bin/sh",
      '[ "$*" = "pr view --json baseRefName" ] || { echo "gh double: no record of gh $*" >&2; exit 2; }',
      `cat '${folder}/stdout'`,
      `cat '${folder}/stderr' >&2`,
      `exit ${exitCode}`,
    ].join("\n"),
  );
}

/** Gives the environment in which gh answers nothing for a minute, as when GitHub hangs. */
export function ghHanging(): Record<string, string> {
  return pathWithGh("#!/bin/sh\nexec sleep 60\n");
}

/** Gives the environment whose PATH finds Bun and git but no gh, as where gh isn't installed. */
export function ghMissing(): Record<string, string> {
  const folder = newFolder();
  symlinkSync(process.execPath, join(folder, "bun"));
  symlinkSync(Bun.which("git") ?? "git", join(folder, "git"));
  return { PATH: folder };
}
