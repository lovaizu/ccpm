// How each command that the page sends gets its result, paired by the id that the server gave it
// with the result that the stream brings, and how the page reads a list of strings in a result.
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

/**
 * Sends the command with its parameters, once the stream stands, and gives its result, calling
 * `onSent`, where given, with the id that the server gave the command once it has. Throws Error,
 * with spot's message, where the command was refused, its route failed, the link to the session
 * ended before its result came, the stream having stood or not, or the link stays ended, and what
 * `send()` of api/server.ts throws.
 */
export async function ask(
  command: string,
  params: Record<string, unknown>,
  onSent?: (id: string) => void,
): Promise<unknown> {
  if (lost !== undefined) throw new Error(lost);
  await opened.promise;
  const id = await send(command, params);
  onSent?.(id);
  return new Promise((resolve, reject) => {
    // The link may have ended while the command went to the server.
    if (lost === undefined) waiting.set(id, { resolve, reject });
    else reject(new Error(lost));
  });
}

/** Lets each command go to the server, as the stream now stands, again where it had ended. */
export function open(): void {
  lost = undefined;
  opened.resolve();
}

/**
 * Hands the result to the call of `ask()` that sent its command. Leaves alone a result of an id
 * that this page didn't send, as each page that follows the stream is told every result.
 */
export function settle(id: string, result: unknown): void {
  const waiter = waiting.get(id);
  if (waiter === undefined) return;
  waiting.delete(id);
  if (isRefusal(result)) waiter.reject(new Error(result.error));
  else waiter.resolve(result);
}

/**
 * Ends each call of `ask()` that waits, whether the stream stood or not yet, and each later one
 * until `open()`, with Error of `message`, as the link to the session ended and no result comes.
 */
export function abandon(message: string): void {
  lost = message;
  // Ends each call that waits for a stream that never stood.
  opened.reject(new Error(message));
  opened = untilOpen();
  for (const waiter of waiting.values()) waiter.reject(new Error(message));
  waiting.clear();
}

/**
 * Gives the string in the field `field` of `result`, the result of the command `command`. Throws
 * Error, naming the command and the field, where the field holds no string.
 */
export function textOf(result: unknown, field: string, command: string): string {
  const value = (result as Record<string, unknown> | null)?.[field];
  if (typeof value !== "string") throw new Error(t("notice.noText", command, field));
  return value;
}

/**
 * Gives the list of strings in the field `field` of `result`, the result of the command `command`,
 * as spot's scripts write it. Throws Error, naming the command and the field, where the field holds
 * no list of strings.
 */
export function stringsOf(result: unknown, field: string, command: string): string[] {
  const value = (result as Record<string, unknown> | null)?.[field];
  if (!Array.isArray(value) || !value.every((item) => typeof item === "string")) {
    throw new Error(t("notice.noStrings", command, field));
  }
  return value;
}
