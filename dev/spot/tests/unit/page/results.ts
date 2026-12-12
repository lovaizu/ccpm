import { idOf, reply, settle } from "./browser";
import { open, settle as settleResult } from "../../../src/state/commands";

export async function withResult<T>(asking: () => Promise<T>, result: unknown): Promise<T> {
  open();
  reply("POST /api/commands, tree");
  const given = asking();
  await settle();
  settleResult(idOf("POST /api/commands, tree"), result);
  return given;
}
