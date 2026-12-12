// How each command that the page sends gets its result, paired by the id that the page gave it
// with the result that the stream brings.
import { send } from "../api/server";
import { t } from "../i18n/language";

type Waiter = { resolve: (result: unknown) => void; reject: (error: Error) => void };

const waiting = new Map<string, Waiter>();
// The server tells a result only to the pages that follow the stream when it comes.
let opened = untilOpen();
// Why the link to the session ended, while it stays ended, as no result comes then.
let lost: string | undefined;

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

// The version and variant of a random UUID, by RFC 9562.
function marked(byte: number, at: number): number {
  if (at === 6) return (byte & 0x0f) | 0x40;
  if (at === 8) return (byte & 0x3f) | 0x80;
  return byte;
}

// crypto.randomUUID() is only in a secure context, which a page over HTTP on an address other than
// loopback, as SPOT_ADDRESS allows, isn't.
function newId(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(16)).map(marked);
  const hex = Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join("");
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
}

// A comment or reply sent again keeps its id, as its thread holds it under that id.
function idOf(command: string, params: Record<string, unknown>): string {
  return command === "again" ? String(params.exchange) : newId();
}

// The page waits under the id before it sends, as the stream may bring the result before the
// server answers the command.
export async function ask(
  command: string,
  params: Record<string, unknown>,
  onSent?: (id: string) => void,
): Promise<unknown> {
  if (lost !== undefined) throw new Error(lost);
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
  lost = undefined;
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
  lost = message;
  // Ends each call that waits for a stream that never stood.
  opened.reject(new Error(message));
  opened = untilOpen();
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
