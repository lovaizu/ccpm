import { join } from "node:path";
import { envOf, PLUGIN } from "../processes";

export type Ran = { exitCode: number; stdout: string; stderr: string };

export function runScript(
  script: string,
  cwd: string,
  stdin: string,
  env: Record<string, string | undefined> = {},
): Ran {
  const ran = Bun.spawnSync(["bun", join(PLUGIN, "scripts", `${script}.ts`)], {
    cwd,
    stdin: new TextEncoder().encode(stdin),
    env: envOf(env),
  });
  return { exitCode: ran.exitCode, stdout: ran.stdout.toString(), stderr: ran.stderr.toString() };
}
