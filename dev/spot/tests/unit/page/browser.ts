// The browser that a test of the page's modules runs them in: happy-dom's window, at the address
// that /spot:up gives with its token, imported before the page's modules, as they read the window
// as they load; and the double of its fetch, which answers each request of the page with a reply
// that spot's real server gave, from recorded/spot-server-0.1.0.json, for the HTML view from
// recorded/spot-server-0.2.0-html-view.json, for the card for Claude Code's choices from
// recorded/spot-server-0.2.0-choices.json, for the card for its permission requests from
// recorded/spot-server-0.2.0-permissions.json, and for Stop in a thread from
// recorded/spot-server-0.2.0-stop.json, and fails as Chromium fails where the server has
// stopped, from recorded/chromium-159.json, each file saying how it was recorded. A stream that
// the server ends gives each recorded event, then ends, as the Streams Standard's reader of a body
// that ended does: https://streams.spec.whatwg.org/#default-reader-read.
// A request that the test gave no reply fails, naming the request.
import { afterEach } from "bun:test";
import { GlobalRegistrator } from "@happy-dom/global-registrator";
import chromium from "./recorded/chromium-159.json";
import server from "./recorded/spot-server-0.1.0.json";
import choices from "./recorded/spot-server-0.2.0-choices.json";
import htmlView from "./recorded/spot-server-0.2.0-html-view.json";
import permissions from "./recorded/spot-server-0.2.0-permissions.json";
import stop from "./recorded/spot-server-0.2.0-stop.json";

/** The token of the address that the page is opened at. */
export const TOKEN = "PM0mWATtMWrk8ORqrghs0A";
/** The page's address, as /spot:up gives it. */
export const PAGE = `http://127.0.0.1:7612/#token=${TOKEN}`;

GlobalRegistrator.register({ url: PAGE });

const replies = {
  ...server.replies,
  ...htmlView.replies,
  ...choices.replies,
  ...permissions.replies,
  ...stop.replies,
};

/** The name of a recorded reply of spot's server. */
export type ReplyName = keyof typeof replies;

/** A request that the page made, as the test reads it, `path` holding its query, where it has one. */
export type Asked = {
  method: string;
  path: string;
  headers: Record<string, string>;
  body?: string;
};

/** Each request that the page made, in order. */
export const asked: Asked[] = [];

type Way =
  | {
      reply: ReplyName;
      then?: "stays open" | "the server stops" | "the server ends it";
      changed?: { event: string; data: unknown };
      id?: string;
    }
  | { fails: "the server stopped" };

const ways: Way[] = [];

// Each test starts with no request asked and no reply waiting.
afterEach(() => {
  asked.length = 0;
  ways.length = 0;
});

/**
 * Has the next requests of the page answer, one each, in order, with the recorded replies `names`,
 * a stream of events staying open until the page leaves it.
 */
export function reply(...names: ReplyName[]): void {
  for (const name of names) ways.push({ reply: name, then: "stays open" });
}

/** Has the next request of the page answer with the recorded stream `name`, which then breaks. */
export function replyThenStop(name: ReplyName): void {
  ways.push({ reply: name, then: "the server stops" });
}

/** Has the next request of the page answer with the recorded stream `name`, which the server ends. */
export function replyThenEnd(name: ReplyName): void {
  ways.push({ reply: name, then: "the server ends it" });
}

/**
 * Has the next request of the page answer with the recorded stream `name`, staying open, its first
 * event `event` carrying `data` in place of what the server sent, as where a case's Given names
 * data that spot's server checks before it sends, and so never sends.
 */
export function replyChanged(name: ReplyName, event: string, data: unknown): void {
  ways.push({ reply: name, then: "stays open", changed: { event, data } });
}

/**
 * Has the next request of the page answer with the recorded reply `name` to a command, which gives
 * the command's id, with `id` in place of the recorded one, as where a case's Given names several
 * commands that wait for their results at once, each under an id of its own, as the server gives
 * each.
 */
export function replyWithId(name: ReplyName, id: string): void {
  ways.push({ reply: name, then: "stays open", id });
}

/** Has the next request of the page fail as it does once the server has stopped. */
export function failAsStopped(): void {
  ways.push({ fails: "the server stopped" });
}

/** Gives the recorded body of the reply `name`. */
export function bodyOf(name: ReplyName): string {
  return replies[name].body;
}

/** Gives the id that the server gave the command in the recorded reply `name`. */
export function idOf(name: ReplyName): string {
  return JSON.parse(bodyOf(name)).id;
}

/** Gives the data of each event of the recorded stream `name`, in order. */
export function dataOf(name: ReplyName): any[] {
  return bodyOf(name)
    .split("\n\n")
    .filter((block) => block.startsWith("event: "))
    .map((block) => JSON.parse(block.split("\n")[1]?.slice("data: ".length) ?? ""));
}

function errorOf(error: { name: string; message: string }): Error {
  return error.name === "TypeError" ? new TypeError(error.message) : new Error(error.message);
}

// The recorded stream `body`, its first event `changed.event` carrying `changed.data`.
function changedIn(body: string, changed: { event: string; data: unknown }): string {
  const start = `event: ${changed.event}\ndata: `;
  const at = body.indexOf(start);
  if (at === -1) throw new Error(`the recorded stream has no event ${changed.event}`);
  const end = body.indexOf("\n\n", at);
  return `${body.slice(0, at)}${start}${JSON.stringify(changed.data)}${body.slice(end)}`;
}

// A stream of the recorded events, one block at a time, as the server sends each, which then stays
// open until the page aborts it, breaks as Chromium reads it once the server has stopped, or ends.
function streamOf(
  body: string,
  then: Extract<Way, { reply: ReplyName }>,
  signal: AbortSignal | undefined,
) {
  const blocks = body.split(/(?<=\n\n)/);
  return new ReadableStream<Uint8Array>({
    pull(controller) {
      const block = blocks.shift();
      if (block !== undefined) {
        controller.enqueue(new TextEncoder().encode(block));
        return undefined;
      }
      if (then.then === "the server stops") {
        controller.error(errorOf(chromium.errors["the stream as the server stops"]));
        return undefined;
      }
      if (then.then === "the server ends it") {
        controller.close();
        return undefined;
      }
      // Open until the page leaves it, as the browser then rejects the read with the abort.
      return new Promise<void>((resolve) => {
        signal?.addEventListener("abort", () => {
          controller.error(signal.reason);
          resolve();
        });
      });
    },
  });
}

globalThis.fetch = (async (input: RequestInfo | URL, init: RequestInit = {}) => {
  const url = new URL(String(input), location.href);
  // A header's name is the same in any case, as the browser sends it in lowercase over HTTP/2.
  const headers = Object.fromEntries(
    Object.entries((init.headers ?? {}) as Record<string, string>).map(([name, value]) => [
      name.toLowerCase(),
      value,
    ]),
  );
  asked.push({
    method: init.method ?? "GET",
    path: `${url.pathname}${url.search}`,
    headers,
    ...(init.body !== undefined && { body: String(init.body) }),
  });
  const way = ways.shift();
  if (way === undefined) throw new Error(`the browser's double has no reply for ${url.pathname}`);
  if ("fails" in way) throw errorOf(chromium.errors["fetch with the server stopped"]);
  const recorded = replies[way.reply];
  return new Response(bodyFor(way, init.signal ?? undefined), {
    status: recorded.status,
    headers: recorded.headers,
  });
}) as typeof fetch;

// The body of the recorded reply that `way` names: a stream of its events, as `way` has it go on,
// or its text, with the id that `way` names where it names one, or none where its status, 204, says
// there is none.
function bodyFor(way: Extract<Way, { reply: ReplyName }>, signal: AbortSignal | undefined) {
  const recorded = replies[way.reply];
  if ((recorded.headers as Record<string, string>)["content-type"] === "text/event-stream") {
    const body = way.changed === undefined ? recorded.body : changedIn(recorded.body, way.changed);
    return streamOf(body, way, signal);
  }
  if (way.id !== undefined) return JSON.stringify({ ...JSON.parse(recorded.body), id: way.id });
  return recorded.status === 204 ? null : recorded.body;
}

/** Lets every task that the page's modules left running settle. */
export async function settle(): Promise<void> {
  for (let round = 0; round < 50; round++) await new Promise((resolve) => setTimeout(resolve, 0));
}

/** Each notification that the page shows, oldest first, by its kind and its text. */
export async function notices(): Promise<Array<{ type: string; title: unknown }>> {
  const { toast } = await import("@ui-sdk/solid/toast");
  return toast
    .toasts()
    .map((each) => ({ type: each.type as string, title: each.title }))
    .toReversed();
}
