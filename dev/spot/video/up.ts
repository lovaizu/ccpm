// What /spot:up gives the session once the server runs, for a session of `claude -p` that runs no
// server.
import { readFileSync } from "node:fs";
import { join } from "node:path";

const SPOT = join(import.meta.dirname, "..", "..", "..", "plugins", "spot");
const skill = readFileSync(join(SPOT, "skills", "up", "SKILL.md"), "utf-8");

/**
 * The last paragraph of /spot:up's skill, which has the session read the part that it points to,
 * with spot's folder in this repository where Claude Code puts the plugin's.
 */
export const UP = (skill.trim().split("\n\n").at(-1) ?? "").replaceAll(
  "${CLAUDE_PLUGIN_ROOT}",
  SPOT,
);
