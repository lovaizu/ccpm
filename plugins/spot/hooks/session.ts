import type { EngineInterface } from "claude-code";
import type { SessionStatus } from "../contract/session";
import { reviewTold, talkOf } from "./domain/prompts";
import type { Mod } from "./state";
import { reviewFrom, tellPageIfServing } from "./telling";

export async function tellMainLoop($: EngineInterface, text: string, what: string): Promise<void> {
  if (text.trim() === "") return;
  const appended = await $.session.append({
    message: { type: "user", content: [{ type: "text", text }] },
  });
  if (appended.deny !== undefined) {
    $.ui.toast(`spot: ${what} didn't reach the session: ${appended.deny}`);
  }
}

export async function tellReview($: EngineInterface, mod: Mod): Promise<void> {
  mod.isReviewOwed = false;
  let told: string | undefined;
  try {
    told = reviewTold(talkOf(await reviewFrom($, mod)));
  } catch (error) {
    /* istanbul ignore if -- the engine and spot's code throw Error alone */
    if (!(error instanceof Error)) throw error;
    $.ui.toast(`spot: what was said on the page didn't reach the session: ${error.message}`);
    return;
  }
  if (told !== undefined) await tellMainLoop($, told, "what was said on the page");
}

function tellSession($: EngineInterface, mod: Mod, context?: SessionStatus["context"]): void {
  const status = { isBusy: mod.isMainTurnRunning, context };
  void tellPageIfServing($, mod, { to: "/session", status }, "the state of the session");
}

export function setBusy($: EngineInterface, mod: Mod, isBusy: boolean): void {
  mod.isMainTurnRunning = isBusy;
  tellSession($, mod);
}

export async function refresh($: EngineInterface, mod: Mod): Promise<void> {
  if (mod.server.running?.socket === undefined) return;
  let usage: Awaited<ReturnType<EngineInterface["session"]["usage"]>>;
  try {
    usage = await $.session.usage();
  } catch (error) {
    $.ui.toast(`spot: the page's header can't show the context used: ${String(error)}`);
    return;
  }
  const { tokens, window, percent } = usage.context;
  const hasContext = tokens !== undefined && percent !== undefined;
  tellSession($, mod, hasContext ? { tokens, window, percent } : null);
}
