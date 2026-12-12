// Imported before the page's modules, as they read the window as they load. The double of fetch
// gives only replies that spot's real server or Chromium gave, so that a case checks the page
// against the real thing; a stream that the server ends then ends, as the Streams Standard's
// reader does: https://streams.spec.whatwg.org/#default-reader-read.
import { afterEach } from "bun:test";
import { GlobalRegistrator } from "@happy-dom/global-registrator";
import chromium from "./recorded/chromium-160.json";
import server from "./recorded/spot-server-0.1.0.json";
import htmlView from "./recorded/spot-server-0.2.0-html-view.json";
import permissions from "./recorded/spot-server-0.2.0-permissions.json";
import stop from "./recorded/spot-server-0.2.0-stop.json";
import workers from "./recorded/spot-server-0.3.0-workers.json";

export const TOKEN = "PM0mWATtMWrk8ORqrghs0A";
export const PAGE = `http://127.0.0.1:7612/#token=${TOKEN}`;

GlobalRegistrator.register({ url: PAGE });

const replies = {
  ...server.replies,
  ...htmlView.replies,
  ...permissions.replies,
  ...stop.replies,
  ...workers.replies,
};

export type ReplyName = keyof typeof replies;

export type Asked = {
  method: string;
  path: string;
  headers: Record<string, string>;
  body?: string;
};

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

afterEach(() => {
  asked.length = 0;
  ways.length = 0;
});

export function reply(...names: ReplyName[]): void {
  for (const name of names) ways.push({ reply: name, then: "stays open" });
}

export function replyThenStop(name: ReplyName): void {
  ways.push({ reply: name, then: "the server stops" });
}

export function replyThenEnd(name: ReplyName): void {
  ways.push({ reply: name, then: "the server ends it" });
}

/**
 * Only for a case whose Given names data that spot's server checks before it sends, and so never
 * sends.
 */
export function replyChanged(name: ReplyName, event: string, data: unknown): void {
  ways.push({ reply: name, then: "stays open", changed: { event, data } });
}

/**
 * For a case whose Given names several commands that wait for their results at once, each under an
 * id of its own, as the server gives each.
 */
export function replyWithId(name: ReplyName, id: string): void {
  ways.push({ reply: name, then: "stays open", id });
}

export function failAsStopped(): void {
  ways.push({ fails: "the server stopped" });
}

export function bodyOf(name: ReplyName): string {
  return replies[name].body;
}

export function idOf(name: ReplyName): string {
  return JSON.parse(bodyOf(name)).id;
}

export function dataOf(name: ReplyName): any[] {
  return bodyOf(name)
    .split("\n\n")
    .filter((block) => block.startsWith("event: "))
    .map((block) => JSON.parse(block.split("\n")[1]?.slice("data: ".length) ?? ""));
}

function errorOf(error: { name: string; message: string }): Error {
  return error.name === "TypeError" ? new TypeError(error.message) : new Error(error.message);
}

function changedIn(body: string, changed: { event: string; data: unknown }): string {
  const start = `event: ${changed.event}\ndata: `;
  const at = body.indexOf(start);
  if (at === -1) throw new Error(`the recorded stream has no event ${changed.event}`);
  const end = body.indexOf("\n\n", at);
  return `${body.slice(0, at)}${start}${JSON.stringify(changed.data)}${body.slice(end)}`;
}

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

function bodyFor(way: Extract<Way, { reply: ReplyName }>, signal: AbortSignal | undefined) {
  const recorded = replies[way.reply];
  if ((recorded.headers as Record<string, string>)["content-type"] === "text/event-stream") {
    const body = way.changed === undefined ? recorded.body : changedIn(recorded.body, way.changed);
    return streamOf(body, way, signal);
  }
  if (way.id !== undefined) return JSON.stringify({ ...JSON.parse(recorded.body), id: way.id });
  return recorded.status === 204 ? null : recorded.body;
}

export async function settle(): Promise<void> {
  for (let round = 0; round < 50; round++) await new Promise((resolve) => setTimeout(resolve, 0));
}

export async function notices(): Promise<Array<{ type: string; title: unknown }>> {
  const { toast } = await import("@ui-sdk/solid/toast");
  return toast
    .toasts()
    .map((each) => ({ type: each.type as string, title: each.title }))
    .toReversed();
}
