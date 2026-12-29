import type { EngineInterface } from "claude-code";
import type { ToldByMod } from "../contract/mod";
import type { Ending, State, Thread } from "../contract/thread";
import { type Asked, placeNamed } from "./domain/prompts";
import type { Post } from "./domain/untold";
import { Refused, serverClient, Unreached, whyOf } from "./infra/serverClient";
import type { Mod } from "./state";

export async function tellPageIfServing(
  $: EngineInterface,
  mod: Mod,
  told: ToldByMod,
  what: string,
): Promise<void> {
  const socket = mod.server.running?.socket;
  if (socket === undefined) return;
  try {
    await serverClient($, socket).tell(told);
  } catch (error) {
    $.ui.toast(`spot: ${what} didn't reach the page: ${whyOf(error)}`);
  }
}

function lackOf({ told, where }: Post): string {
  const place = placeNamed(where);
  if (told.to === "/messages") return `the thread on ${place} lacks a worker's message`;
  let stands: string;
  if (told.to === "/states") stands = told.state === "done" ? "is done" : "is under way";
  else stands = "stopped" in told.ending ? "was stopped" : `failed (${told.ending.failed})`;
  return `the work on ${place} ${stands}, but the page doesn't show it`;
}

function tellLack($: EngineInterface, post: Post, refused: Refused): void {
  $.ui.toast(`spot: ${lackOf(post)}: ${refused.message}`);
}

export async function tellThreads(
  $: EngineInterface,
  mod: Mod,
  post?: Post,
): Promise<Refused | undefined> {
  let refusal: Refused | undefined;
  await mod.untold.tell(post, async (each) => {
    const socket = mod.server.running?.socket;
    if (socket === undefined) return false;
    try {
      await serverClient($, socket).tell(each.told);
    } catch (error) {
      if (error instanceof Unreached) return false;
      /* istanbul ignore if -- the server's client refuses a telling by these two alone */
      if (!(error instanceof Refused)) throw error;
      if (each === post) refusal = error;
      else tellLack($, each, error);
    }
    return true;
  });
  return refusal;
}

async function tellWithToastOfRefusal($: EngineInterface, mod: Mod, post: Post): Promise<void> {
  const refused = await tellThreads($, mod, post);
  if (refused !== undefined) tellLack($, post, refused);
}

export function tellState($: EngineInterface, mod: Mod, work: Asked, state: State): Promise<void> {
  const told = { to: "/states", id: work.id, state } as const;
  return tellWithToastOfRefusal($, mod, { told, thread: work.thread, where: work.where });
}

export function tellEnding(
  $: EngineInterface,
  mod: Mod,
  work: Asked,
  ending: Ending,
): Promise<void> {
  const told = { to: "/endings", id: work.id, ending } as const;
  return tellWithToastOfRefusal($, mod, { told, thread: work.thread, where: work.where });
}

export async function reviewFrom($: EngineInterface, mod: Mod): Promise<Thread[]> {
  const socket = mod.server.running?.socket;
  if (socket !== undefined) mod.lastReadReview = await serverClient($, socket).review();
  return mod.lastReadReview;
}

export async function keepReview($: EngineInterface, mod: Mod): Promise<void> {
  try {
    await reviewFrom($, mod);
  } catch (error) {
    /* istanbul ignore if -- the engine and spot's code throw Error alone */
    if (!(error instanceof Error)) throw error;
    $.ui.toast(
      `spot: the review wasn't read before the server stopped, so work that waits behind another work on its file starts with the review as spot read it earlier: ${error.message}`,
    );
  }
}
