// A command of the page's that the server takes and Claude Code answers, as a test of a module that
// asks one gives its result: the server gives the command the id of its recorded reply, and the
// result comes by that id, as the stream brings it.
import { idOf, reply, settle } from "./browser";
import { open, settle as settleResult } from "../../../src/state/commands";

/** Asks by `asking`, with the stream standing, and gives what it gives once `result` comes. */
export async function withResult<T>(asking: () => Promise<T>, result: unknown): Promise<T> {
  open();
  reply("POST /api/commands, tree");
  const given = asking();
  await settle();
  settleResult(idOf("POST /api/commands, tree"), result);
  return given;
}
