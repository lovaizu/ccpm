// How each command that the page sends gets its result, paired by the id that the page gave it
// with the result that the stream brings, and whether the link to the session stands for it.
import { createSignal } from "solid-js";
import { v4 as uuidv4 } from "uuid";
import { send } from "../api/server";
import { t } from "../i18n/language";

type Waiter = { resolve: (result: unknown) => void; reject: (error: Error) => void };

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

function isRefusal(result: unknown): result is { error: string } {
  return (
    typeof result === "object" &&
    result !== null &&
    typeof (result as { error?: unknown }).error === "string"
  );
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
  onSent?: (id: string) => void,
): Promise<unknown> {
  await opened.promise;
  const id = idOf(command, params);
  const result = new Promise((resolve, reject) => waiting.set(id, { resolve, reject }));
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

/** Each page that follows the stream is told every result, of ids that it didn't send too. */
export function settle(id: string, result: unknown): void {
  const waiter = waiting.get(id);
  if (waiter === undefined) return;
  waiting.delete(id);
  if (isRefusal(result)) waiter.reject(new Error(result.error));
  else waiter.resolve(result);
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
  const value = (result as Record<string, unknown> | null)?.[field];
  if (typeof value !== "string") throw new Error(t("notice.noText", command, field));
  return value;
}

export function stringsOf(result: unknown, field: string, command: string): string[] {
  const value = (result as Record<string, unknown> | null)?.[field];
  if (!Array.isArray(value) || !value.every((item) => typeof item === "string")) {
    throw new Error(t("notice.noStrings", command, field));
  }
  return value;
}
