// The double of GitHub CLI answers only as the real gh did, so that a case checks the server against
// the real thing.
import { chmodSync, readFileSync, symlinkSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { newFolder } from "../folders";
import recorded from "./recorded/gh-2.108.0.json";

export type GhAnswer = keyof typeof recorded.calls;

export type Call = (typeof recorded.calls)[GhAnswer];

function recordedCall(name: GhAnswer): Call {
  return recorded.calls[name];
}

const ASKED = "pr view --json baseRefName,number,url,state";

/** A `gh` that a case puts on the PATH, and the number of times it ran. */
export type Gh = { PATH: string; runs: () => number };

function pathWithGh(script: string): Gh {
  const folder = newFolder();
  const log = join(folder, "log");
  writeFileSync(log, "");
  writeFileSync(join(folder, "gh"), `#!/bin/sh\necho "$*" >> '${log}'\n${script}\n`);
  chmodSync(join(folder, "gh"), 0o755);
  return {
    PATH: `${folder}:${process.env.PATH}`,
    runs: () => readFileSync(log, "utf8").split("\n").length - 1,
  };
}

/** Any other call fails, so that a server that calls gh otherwise shows it. */
export function ghAnswering(name: GhAnswer, more: Partial<Call> = {}): Gh {
  const { exitCode, stdout, stderr } = { ...recordedCall(name), ...more };
  const folder = newFolder();
  writeFileSync(join(folder, "stdout"), stdout);
  writeFileSync(join(folder, "stderr"), stderr);
  return pathWithGh(
    [
      `[ "$*" = "${ASKED}" ] || { echo "gh double: no record of gh $*" >&2; exit 2; }`,
      `cat '${folder}/stdout'`,
      `cat '${folder}/stderr' >&2`,
      `exit ${exitCode}`,
    ].join("\n"),
  );
}

export function ghHanging(): Gh {
  return pathWithGh("exec sleep 60");
}

/** A PATH that holds git and bun, and no gh. */
export function pathWithoutGh(): string {
  const folder = newFolder();
  symlinkSync(process.execPath, join(folder, "bun"));
  symlinkSync(Bun.which("git") ?? "git", join(folder, "git"));
  return folder;
}
