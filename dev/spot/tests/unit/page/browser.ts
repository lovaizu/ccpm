// Imported before the page's modules, as they read the window as they load. The double of fetch
// gives only replies that spot's real server or Chromium gave, so that a case checks the page
// against the real thing; a stream that the server ends then ends, as the Streams Standard's
// reader does: https://streams.spec.whatwg.org/#default-reader-read.
import { afterEach } from "bun:test";
import { GlobalRegistrator } from "@happy-dom/global-registrator";
import * as v from "valibot";
import type { Ready } from "../../../../../plugins/spot/contract/events";
import { preferencesOf } from "../../../../../plugins/spot/contract/preferences";
import {
  diffOf,
  fileLinesOf,
  htmlAddressOf,
  keysOf,
  pullRequestFilesOf,
  treeOf,
} from "../../../../../plugins/spot/contract/reads";
import { sessionOf } from "../../../../../plugins/spot/contract/session";
import { Thread } from "../../../../../plugins/spot/contract/thread";
import { viewOf } from "../../../../../plugins/spot/contract/view";
import chromium from "./recorded/chromium-160.json";
import server from "./recorded/spot-server-0.1.0.json";
import htmlView from "./recorded/spot-server-0.2.0-html-view.json";
import permissions from "./recorded/spot-server-0.2.0-permissions.json";
import stop from "./recorded/spot-server-0.2.0-stop.json";
import workers from "./recorded/spot-server-0.3.0-workers.json";
import parts from "./recorded/spot-server-0.7.0-parts.json";
import repository from "./recorded/spot-server-0.8.0-reads.json";

export const TOKEN = "PM0mWATtMWrk8ORqrghs0A";
export const PAGE = `http://127.0.0.1:7612/#token=${TOKEN}`;

GlobalRegistrator.register({ url: PAGE });

// happy-dom's settings, which GlobalRegistrator puts on the global object, for a case that changes
// one as a browser or a system would differ.
const Live = v.instance(Object);
export const browserSettings = v.parse(
  v.object({ happyDOM: v.object({ settings: Live }) }),
  globalThis,
).happyDOM.settings;
export const deviceSettings = v.parse(v.object({ device: Live }), browserSettings).device;
export const fetchSettings = v.parse(v.object({ fetch: Live }), browserSettings).fetch;

const replies = {
  ...server.replies,
  ...htmlView.replies,
  ...permissions.replies,
  ...stop.replies,
  ...workers.replies,
  ...parts.replies,
  ...repository.replies,
};

export type ReplyName = keyof typeof replies;

export type Asked = {
  method: string;
  path: string;
  headers: Record<string, string>;
  body?: string;
};

export const asked: Asked[] = [];

/** Of each command that the page sent. */
export function bodiesAsked(): unknown[] {
  return asked
    .filter(({ path }) => path === "/api/commands")
    .map(({ body }): unknown => JSON.parse(body ?? "{}"));
}

type Way =
  | {
      reply: ReplyName;
      then?: "stays open" | "the server stops" | "the server ends it";
      changed?: { event: string; data: unknown };
      renamed?: { event: string; name: string };
      after?: Promise<void>;
      heldBefore?: { event: string; until: Promise<void> };
    }
  | { fails: "the server stopped" };

const ways: Way[] = [];
type Held = { path: keyof typeof CHECKS; answer(response: Response): void };
const reads: Held[] = [];
let preferences: Record<string, unknown> = {};

function keeps(change: Record<string, unknown>): Record<string, unknown> {
  preferences = Object.fromEntries(
    Object.entries({ ...preferences, ...change }).filter(([, value]) => value !== null),
  );
  return preferences;
}
const commands: { id: string; command: string }[] = [];

afterEach(() => {
  asked.length = 0;
  ways.length = 0;
  commands.length = 0;
  reads.length = 0;
  preferences = {};
});

// The requests that the page reads the repository by. One that the case queued no reply for waits
// until the case answers it, with the lines or paths that the case's Given names, in the form that
// the contract checks.
const CHECKS = {
  "/api/tree": treeOf,
  "/api/file": fileLinesOf,
  "/api/keys": keysOf,
  "/api/pull-request": pullRequestFilesOf,
  "/api/diff": diffOf,
  "/api/html": htmlAddressOf,
} as const;

// The read asked last of those at `path`, or of all but the keys, which each page asks of its own.
function heldAt(path: keyof typeof CHECKS | undefined): Held {
  const at = reads.findLastIndex((each) =>
    path === undefined ? each.path !== "/api/keys" : each.path === path,
  );
  const [held] = at === -1 ? [] : reads.splice(at, 1);
  if (held === undefined) throw new Error(`the page waits on no read of ${path ?? "a file"}`);
  return held;
}

export function answerRead(body: unknown, path?: keyof typeof CHECKS): void {
  const held = heldAt(path);
  CHECKS[held.path](body);
  held.answer(Response.json(body));
}

/** Only for a case whose Given names an answer of a shape that spot's server never sends. */
export function answerReadBadly(body: unknown): void {
  heldAt(undefined).answer(Response.json(body));
}

export function refuseRead(name: ReplyName, path?: keyof typeof CHECKS): string {
  const { status, body } = replies[name];
  heldAt(path).answer(new Response(body, { status }));
  return body;
}

export function reply(...names: ReplyName[]): void {
  for (const name of names) ways.push({ reply: name, then: "stays open" });
}

export function replyTimes(name: ReplyName, times: number): void {
  for (let time = 0; time < times; time++) reply(name);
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

/** Only for a case whose Given names an event that spot's server never sends. */
export function replyRenamed(name: ReplyName, event: string, renamed: string): void {
  ways.push({ reply: name, then: "stays open", renamed: { event, name: renamed } });
}

/** For a case whose Given names a reply that comes late, once the case lets it come. */
export function replyLate(name: ReplyName): () => void {
  const held = Promise.withResolvers<void>();
  ways.push({ reply: name, then: "stays open", after: held.promise });
  return held.resolve;
}

/** For a case whose Given names the stream paused before an event, until the case lets it come. */
export function replyHeldBefore(name: ReplyName, event: string): () => void {
  const held = Promise.withResolvers<void>();
  ways.push({ reply: name, then: "stays open", heldBefore: { event, until: held.promise } });
  return held.resolve;
}

/** The id that the page gave each command it sent in the case, in the order it sent them. */
export function commandIdAt(index: number): string {
  const sent = commands.at(index);
  if (sent === undefined) throw new Error(`the page sent no command at ${index}`);
  return sent.id;
}

export function commandIdsOf(name: string): string[] {
  return commands.filter(({ command }) => command === name).map(({ id }) => id);
}

export function failAsStopped(): void {
  ways.push({ fails: "the server stopped" });
}

export function bodyOf(name: ReplyName): string {
  return replies[name].body;
}

export function dataOf(name: ReplyName): unknown[] {
  return bodyOf(name)
    .split("\n\n")
    .filter((block) => block.startsWith("event: "))
    .map((block): unknown => JSON.parse(block.split("\n")[1]?.slice("data: ".length) ?? ""));
}

const ReadyData = v.object({
  threads: v.array(Thread),
  view: v.unknown(),
  preferences: v.unknown(),
  session: v.unknown(),
  version: v.string(),
});

export function readyIn(name: ReplyName): Ready {
  const ready = v.parse(ReadyData, dataOf(name)[0]);
  return {
    ...ready,
    view: viewOf(ready.view),
    preferences: preferencesOf(ready.preferences),
    session: sessionOf(ready.session),
  };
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
        const held = then.heldBefore;
        if (held !== undefined && block.startsWith(`event: ${held.event}\n`)) {
          return held.until.then(() => controller.enqueue(new TextEncoder().encode(block)));
        }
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

async function fetchDouble(input: RequestInfo | URL, init: RequestInit = {}): Promise<Response> {
  const url = new URL(String(input), location.href);
  // A header's name is the same in any case, as the browser sends it in lowercase over HTTP/2.
  const headers = Object.fromEntries(
    [...new Headers(init.headers)].map(([name, value]) => [name.toLowerCase(), value]),
  );
  const body = url.pathname === "/api/commands" ? commandIn(init.body) : init.body;
  asked.push({
    method: init.method ?? "GET",
    path: `${url.pathname}${url.search}`,
    headers,
    ...(body !== undefined && { body: String(body) }),
  });
  return served(url, init);
}

function isReadPath(path: string): path is keyof typeof CHECKS {
  return path in CHECKS;
}

// How the case has the request answered: a read waits, unless the case queued its reply, and the
// server's answers to what the page keeps need no reply of the case's.
function served(url: URL, init: RequestInit): Response | Promise<Response> {
  const method = init.method ?? "GET";
  const path = url.pathname;
  const [next] = ways;
  const queued = next !== undefined && "reply" in next ? next.reply : undefined;
  const isFailing = next !== undefined && "fails" in next;
  if (method === "GET" && isReadPath(path)) {
    if (!isFailing && queued?.startsWith(`GET ${path}`) !== true) {
      return new Promise((answer) => reads.push({ path, answer }));
    }
  }
  if (path === "/api/view" && !isFailing && queued?.startsWith("PUT ") !== true) {
    // The server answers a view that the page keeps with nothing to read.
    return new Response(null, { status: 204 });
  }
  if (method === "PATCH" && path === "/api/preferences" && !isFailing) {
    return patched(queued, url, init);
  }
  return answered(ways.shift(), url, init);
}

// The server answers a change of the preferences with the whole of what it then keeps, unless the
// case queued a refusal of it.
function patched(queued: string | undefined, url: URL, init: RequestInit) {
  if (queued?.startsWith("PUT ") === true) return answered(ways.shift(), url, init);
  const change = v.parse(v.record(v.string(), v.unknown()), JSON.parse(String(init.body)));
  return Response.json(keeps(change));
}

async function answered(way: Way | undefined, url: URL, init: RequestInit): Promise<Response> {
  if (way === undefined) throw new Error(`the browser's double has no reply for ${url.pathname}`);
  if ("fails" in way) throw errorOf(chromium.errors["fetch with the server stopped"]);
  await way.after;
  const recorded = replies[way.reply];
  return new Response(bodyFor(way, init.signal ?? undefined), {
    status: recorded.status,
    headers: recorded.headers,
  });
}

globalThis.fetch = Object.assign(fetchDouble, { preconnect: fetch.preconnect });

// A case reads the random id that the page gave a command by commandIdAt, and what it asked in
// asked.
function commandIn(body: BodyInit | null | undefined): string {
  const { id, ...command } = v.parse(
    v.looseObject({ id: v.string(), command: v.string() }),
    JSON.parse(String(body)),
  );
  commands.push({ id, command: command.command });
  return JSON.stringify(command);
}

function bodyFor(way: Extract<Way, { reply: ReplyName }>, signal: AbortSignal | undefined) {
  const recorded = replies[way.reply];
  if (new Headers(recorded.headers).get("content-type") === "text/event-stream") {
    const changed =
      way.changed === undefined ? recorded.body : changedIn(recorded.body, way.changed);
    const body =
      way.renamed === undefined
        ? changed
        : changed.replace(`event: ${way.renamed.event}\n`, `event: ${way.renamed.name}\n`);
    return streamOf(body, way, signal);
  }
  return recorded.status === 204 ? null : recorded.body;
}

/**
 * For a case whose Given names the browser's room for the page full: the next value that the page
 * keeps is refused, until the case gives the room back. happy-dom keeps whatever it's given, where
 * the HTML standard has the browser refuse a value past its room with QuotaExceededError:
 * https://html.spec.whatwg.org/multipage/webstorage.html#dom-storage-setitem.
 */
export function fillRoom(): () => void {
  const room = localStorage;
  let refused = false;
  const full = new Proxy(room, {
    get(target, name) {
      if (name !== "setItem" || refused) {
        const value: unknown = Reflect.get(target, name);
        return v.is(v.function(), value) ? value.bind(target) : value;
      }
      return () => {
        refused = true;
        throw new DOMException("The quota has been exceeded.", "QuotaExceededError");
      };
    },
  });
  const put = (value: Storage) =>
    Object.defineProperty(globalThis, "localStorage", { value, configurable: true });
  put(full);
  return () => put(room);
}

// The rounds with nothing drawn after which the page counts as still, and the most that a case
// waits for that, as a ring that turns may never let it be.
const STILL_ROUNDS = 8;
const MOST_ROUNDS = 50;
const DRAWN: MutationObserverInit = {
  subtree: true,
  childList: true,
  attributes: true,
  characterData: true,
};

async function untilStill(nextRound: (done: () => void) => void): Promise<void> {
  let changes = 0;
  const observer = new MutationObserver(() => changes++);
  const watched = new Set<Node>();
  // A diff is drawn in a shadow root, whose changes the document's observer doesn't see.
  const watch = (root: Document | ShadowRoot) => {
    if (!watched.has(root)) {
      watched.add(root);
      observer.observe(root, DRAWN);
      changes++;
    }
    for (const element of root.querySelectorAll("*")) {
      if (element.shadowRoot !== null) watch(element.shadowRoot);
    }
  };
  let still = 0;
  for (let round = 0; round < MOST_ROUNDS && still < STILL_ROUNDS; round++) {
    const before = changes;
    watch(document);
    await new Promise<void>(nextRound);
    changes += observer.takeRecords().length;
    still = changes === before ? still + 1 : 0;
  }
  observer.disconnect();
}

export function settle(): Promise<void> {
  return untilStill((done) => setTimeout(done, 0));
}

/**
 * For a case on bun:test's fake clock, by setImmediate, which the clock leaves running. A frame's
 * load comes by the clock, so a case that shows one settles by settle().
 */
export function settleOnFakeClock(): Promise<void> {
  return untilStill((done) => setImmediate(done));
}

export async function notices(): Promise<Array<{ type: string; title: unknown }>> {
  const { toast } = await import("@ui-sdk/solid/toast");
  return toast
    .toasts()
    .map((each) => ({ type: each.type, title: each.title }))
    .toReversed();
}
