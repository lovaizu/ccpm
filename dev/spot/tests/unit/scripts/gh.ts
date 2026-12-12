// The double of GitHub CLI answers only as the real gh did, so that a case checks a script against
// the real thing.
import { chmodSync, symlinkSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { newFolder } from "../folders";
import recorded from "./recorded/gh-2.105.0.json";

export type GhAnswer = keyof typeof recorded.calls;

function pathWithGh(script: string): Record<string, string> {
  const folder = newFolder();
  writeFileSync(join(folder, "gh"), script);
  chmodSync(join(folder, "gh"), 0o755);
  return { PATH: `${folder}:${process.env.PATH}` };
}

/** Any other call fails, so that a script that calls gh otherwise shows it. */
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

export function ghHanging(): Record<string, string> {
  return {
    ...pathWithGh("#!/bin/sh\nexec sleep 60\n"),
    BUN_OPTIONS: `--preload ${join(import.meta.dir, "clock.ts")}`,
  };
}

export function ghMissing(): Record<string, string> {
  const folder = newFolder();
  symlinkSync(process.execPath, join(folder, "bun"));
  symlinkSync(Bun.which("git") ?? "git", join(folder, "git"));
  return { PATH: folder };
}
