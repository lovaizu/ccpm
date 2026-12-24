// When a command of the session goes, and when it settles.
import { createSignal } from "solid-js";
import { v4 as uuidv4 } from "uuid";
import * as v from "valibot";
import { fieldOf, readAnswer, send } from "../api/server";
import { t } from "../i18n/language";

// From spot's server, so that the page reads the mod's refusal as the server does.
import { whyRefused } from "../../../../plugins/spot/server/relay";

/** `onPart` takes each part of the answer that comes before the result. */
type Hearing = { onSent?: (id: string) => void; onPart?: (part: unknown) => void };

type Waiter = Pick<Hearing, "onPart"> & {
  resolve: (result: unknown) => void;
  reject: (error: Error) => void;
};

type Link = "connecting" | "open" | "lost";

const [link, setLink] = createSignal<Link>("connecting");

export { link };

const waiting = new Map<string, Waiter>();
// What each command waits on before it goes, as the server tells a result only to the pages that
// follow the stream when it comes: kept while the link stands, and refused with why it ended while
// it stays ended. A computation that asks reads no signal of the link by it, so that it loads again
// only as its own sources change.
let opened = untilOpen();

function untilOpen(): PromiseWithResolvers<void> {
  const until = Promise.withResolvers<void>();
  // A page that sends no command leaves the refusal unheard, and the browser would log it.
  until.promise.catch(() => undefined);
  return until;
}

// A comment or reply sent again keeps its id, as its thread holds it under that id.
function idOf(command: string, params: Record<string, unknown>): string {
  return command === "again" ? String(params.exchange) : uuidv4();
}

// The page waits under the id before it sends, as the stream may bring the result before the
// server answers the command.
export async function ask(
  command: string,
  params: Record<string, unknown>,
  { onSent, onPart }: Hearing = {},
): Promise<unknown> {
  await opened.promise;
  const id = idOf(command, params);
  const result = new Promise((resolve, reject) => waiting.set(id, { onPart, resolve, reject }));
  // The link may end while the command goes to the server, before anyone awaits the result.
  result.catch(() => undefined);
  await send(id, command, params);
  onSent?.(id);
  return result;
}

export function open(): void {
  setLink("open");
  // The calls that waited for it, then each call after.
  opened.resolve();
  opened = untilOpen();
  opened.resolve();
}

/** Each page that follows the stream is told every part, of ids that it didn't send too. */
export function takePart(id: string, part: unknown): void {
  const waiter = waiting.get(id);
  try {
    waiter?.onPart?.(part);
  } catch (error) {
    /* istanbul ignore if -- each check of a part throws Error alone */
    if (!(error instanceof Error)) throw error;
    // A part that the page can't read fails its command alone, not the link.
    waiting.delete(id);
    waiter?.reject(error);
  }
}

/** Each page that follows the stream is told every result, of ids that it didn't send too. */
export function settle(id: string, result: unknown): void {
  const waiter = waiting.get(id);
  if (waiter === undefined) return;
  waiting.delete(id);
  const why = whyRefused(result);
  if (why === undefined) waiter.resolve(result);
  else waiter.reject(new Error(why));
}

export function abandon(message: string): void {
  setLink("lost");
  // The calls that waited for a stream that never stood, then each call after.
  opened.reject(new Error(message));
  opened = untilOpen();
  opened.reject(new Error(message));
  for (const waiter of waiting.values()) waiter.reject(new Error(message));
  waiting.clear();
}

export function textOf(result: unknown, field: string, command: string): string {
  const notText = t("notice.notText", command, field);
  return readAnswer(v.string(notText), fieldOf(result, field, notText));
}

export function stringsOf(result: unknown, field: string, command: string): string[] {
  const notStrings = t("notice.notStrings", command, field);
  return readAnswer(v.array(v.string(notStrings), notStrings), fieldOf(result, field, notStrings));
}
