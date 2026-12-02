// A script of spot's as the mod runs it: `bun scripts/<script>.ts` in the session's working folder,
// with the command's parameters as JSON on its standard input.
import { join } from "node:path";
import { envOf, PLUGIN } from "../processes";

/** How the script ended: its exit code, and what it wrote to its standard output and error. */
export type Ran = { exitCode: number; stdout: string; stderr: string };

/** Runs the script `script` in the folder `cwd` with `stdin`, and `env` added to its environment. */
export function runScript(
  script: string,
  cwd: string,
  stdin: string,
  env: Record<string, string> = {},
): Ran {
  const ran = Bun.spawnSync(["bun", join(PLUGIN, "scripts", `${script}.ts`)], {
    cwd,
    stdin: new TextEncoder().encode(stdin),
    env: envOf(env),
  });
  return { exitCode: ran.exitCode, stdout: ran.stdout.toString(), stderr: ran.stderr.toString() };
}
