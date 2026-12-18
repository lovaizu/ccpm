// What the end of the notice agent's turn means for the notices that it left open.
import type { Ended, Handover } from "./handover";
import type { Engine } from "./kinds";
import type { Scripts } from "./scripts";

const messageOf = (error: unknown): string =>
  error instanceof Error ? error.message : String(error);

// Looks that overlap would each take the same end, or give the same notices twice.
const looking = new WeakSet<Handover>();

/** Retries each sent notice still open that was never retried, and raises as a point each that
 * was; a gone session raises each at once, with one trouble point. */
export async function takeEnd(
  $: Engine,
  ended: Ended,
  handover: Handover,
  scripts: Pick<Scripts, "open" | "raiseOpen" | "raiseTrouble">,
): Promise<void> {
  try {
    const openSent = (await scripts.open()).filter((notice) => ended.sentIds.includes(notice.id));
    if (ended.isGone) {
      if (openSent.length === 0) return;
      await scripts.raiseOpen(openSent.map((notice) => notice.id));
      await scripts.raiseTrouble(
        "The notice agent's session is gone, so that it settled no notice it was given before.",
      );
      return;
    }
    const retried = handover.retriedIds();
    const toRaise = openSent.filter((notice) => retried.includes(notice.id));
    if (toRaise.length > 0) await scripts.raiseOpen(toRaise.map((notice) => notice.id));
    const toRetry = openSent.filter((notice) => !retried.includes(notice.id));
    if (toRetry.length > 0) handover.retry(toRetry);
  } catch (error) {
    await scripts
      .raiseTrouble(`bell couldn't settle after the notice agent's turn ended: ${messageOf(error)}`)
      .catch((again: unknown) =>
        $.ui.toast(
          `pair: the notice agent's turn ended and bell couldn't say so: ${messageOf(again)}`,
        ),
      );
  }
}

/** The look that runs on each notice and each tick of the 1 s timer while `isBusy`: asks the
 * script for the turn, takes its end once, then flushes what is held. A failure to give raises
 * each notice that is left with no agent, with one trouble point. */
export async function lookAtAgent($: Engine, handover: Handover, scripts: Scripts): Promise<void> {
  if (looking.has(handover)) return;
  looking.add(handover);
  try {
    const turn = await scripts.agentTurn();
    const ended = handover.endedOf(turn);
    if (ended !== undefined) await takeEnd($, ended, handover, scripts);
    const given = await handover.flush(turn);
    if (given.isGiven) return;
    await scripts.raiseOpen(given.leftIds);
    await scripts.raiseTrouble(`The notice agent couldn't take a notice: ${given.why}`);
  } finally {
    looking.delete(handover);
  }
}
