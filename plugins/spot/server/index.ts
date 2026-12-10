// spot's server: which answer each request gets, from the page on its address and from the mod on
// the Unix socket, and when what it keeps is read and written. Run it with Bun in the session's
// working folder, with the settings that settings.ts reads from the environment; it prints `ready`
// and the page's address once both listen.
import { chmodSync, readFileSync, rmSync } from "node:fs";
import { join, normalize } from "node:path";
import { watchFiles } from "./changes";
import { refusalOf } from "./guard";
import { addressOf, HTML_PATH, htmlFileOf } from "./html";
import { IMAGE_PATH, imageOf } from "./image";
import { PROBE_PATH, proofOf } from "./probe";
import { Unreadable } from "./kept";
import { WrongMessage } from "./message";
import type { Decision } from "./permission";
import { readPreferences, preferencesOf, writePreferences, type Preferences } from "./preferences";
import {
  askedOf,
  choiceEndOf,
  chosenOf,
  commandOf,
  endingOf,
  handoffOf,
  interimOf,
  isRefusal,
  objectOf,
  permissionAskedOf,
  permissionEndOf,
  permittedOf,
  progressOf,
  Relay,
  resultOf,
} from "./relay";
import { rootOf } from "./root";
import { sessionOf, type Session } from "./session";
import { pageHostOf, settingsOf, WrongSetting, type Settings } from "./settings";
import { Threads } from "./threads";
import { readWork, viewOf, writeWork, type View, type Work } from "./work";

// The page as built, where dev/spot/vite.config.ts writes it.
const DIST = join(import.meta.dir, "..", "dist");
// spot's version, as its manifest holds it once, which the page shows in its About.
const VERSION: unknown = JSON.parse(
  readFileSync(join(import.meta.dir, "..", ".claude-plugin", "plugin.json"), "utf-8"),
).version;
// The page loads its code, styles and fonts, and frames an HTML file of the repository, from the
// server alone, and no other site may frame it.
// It shows a diagram as a `data:` image, an image of the repository as a `blob:` one, which it
// makes of what it fetched with its token, as an image's own request carries no token, and an
// image of another site from that site over `https:` alone, as rendered Markdown on GitHub shows
// one.
const PAGE_HEADERS = {
  "Content-Security-Policy":
    "default-src 'self'; img-src 'self' data: blob: https:; style-src 'self' 'unsafe-inline'; frame-ancestors 'none'",
  "Referrer-Policy": "no-referrer",
  "X-Content-Type-Options": "nosniff",
};

function fail(message: string): never {
  console.error(`spot: ${message}`);
  process.exit(2);
}

async function file(pathname: string): Promise<Response> {
  const path = normalize(join(DIST, decodeURIComponent(pathname)));
  const found = path.startsWith(DIST + "/") ? Bun.file(path) : undefined;
  // Each address that names no file is a page of the router, which index.html starts.
  const served =
    found !== undefined && (await found.exists()) ? found : Bun.file(join(DIST, "index.html"));
  // The licenses that the build writes in Markdown read as text in a tab of their own, where a
  // browser would save a file of Markdown's type in place of showing it.
  const headers = new Headers(PAGE_HEADERS);
  if (served.name?.endsWith(".md")) headers.set("Content-Type", "text/plain; charset=utf-8");
  return new Response(served, { headers });
}

async function answerMessage<T>(
  request: Request,
  read: (text: string) => T,
  answer: (value: T) => Response | Promise<Response>,
): Promise<Response> {
  try {
    return answer(read(await request.text()));
  } catch (error) {
    if (error instanceof WrongMessage)
      return new Response(`spot: ${error.message}`, { status: 400 });
    throw error;
  }
}

const THREAD_PATH = /^\/api\/threads\/([^/]+)$/;
const STOP_PATH = /^\/api\/threads\/([^/]+)\/stop$/;

/** What the server holds besides the threads. The session is held for this run alone. */
type Kept = {
  session: Session;
  view: View;
  preferences: Preferences;
  keepWork: () => void;
  keepPreferences: () => void;
};

const NO_CONTENT = () => new Response(null, { status: 204 });

/**
 * What answers the mod's wait for each permission request still open, by the request's id: the
 * page's decision, or none where the request was settled elsewhere.
 */
type Undecided = Map<string, (decision: Decision | undefined) => void>;

function endPermission(
  threads: Threads,
  undecided: Undecided,
  ended: { id: string; request: string; decision?: Decision },
): boolean {
  const { id, request, decision } = ended;
  if (!threads.endPermission(id, request, decision)) return false;
  undecided.get(request)?.(decision);
  undecided.delete(request);
  return true;
}

// Has the mod end the work on each comment or reply of `exchanges`, of the thread `id`.
function stopWork(relay: Relay, id: string, exchanges: string[]): void {
  relay.hold({ id, command: "stop", params: { exchanges } });
}

/**
 * Stops the work of the thread `id`, the mod ending it, as the page's Stop asks: 202 where it holds
 * work that runs, 409 where none runs, and 404 where no thread has that id.
 */
function stop(relay: Relay, threads: Threads, id: string): Response {
  const working = threads.working(id);
  if (working === undefined)
    return new Response("spot: no such thread on the page", { status: 404 });
  if (working.length === 0) {
    return new Response("spot: no work of Claude Code's runs in the thread", { status: 409 });
  }
  stopWork(relay, id, working);
  return new Response(null, { status: 202 });
}

/**
 * Takes the thread `id` off the page, as the page's Resolve asks, once the mod is to end the work
 * that runs in it and each open card of a permission request in it has ended with no decision, so
 * that no hook waits on a card that's gone: 204, or 404 where no thread has that id.
 */
function resolve(relay: Relay, threads: Threads, undecided: Undecided, id: string): Response {
  const working = threads.working(id);
  if (working === undefined)
    return new Response("spot: no such thread on the page", { status: 404 });
  if (working.length > 0) stopWork(relay, id, working);
  for (const open of threads.openPermissions(id)) endPermission(threads, undecided, open);
  threads.resolve(id);
  return NO_CONTENT();
}

function keep(request: Request, pathname: string, kept: Kept): Promise<Response> | undefined {
  if (pathname === "/api/view") {
    return answerMessage(
      request,
      (text) => viewOf(objectOf(text, "a view")),
      (view) => {
        kept.view = view;
        kept.keepWork();
        return NO_CONTENT();
      },
    );
  }
  if (pathname === "/api/preferences") {
    return answerMessage(
      request,
      (text) => preferencesOf(objectOf(text, "preferences")),
      (preferences) => {
        kept.preferences = preferences;
        kept.keepPreferences();
        return NO_CONTENT();
      },
    );
  }
  return undefined;
}

function serveFile(
  request: Request,
  pathname: string,
  folder: string,
  token: string,
): Response | Promise<Response> {
  if (pathname.startsWith(IMAGE_PATH) && request.method === "GET") {
    return imageOf(pathname, folder);
  }
  if (pathname === "/api/html" && request.method === "GET") {
    const path = new URL(request.url).searchParams.get("path");
    if (path === null) {
      return new Response("spot: name the HTML file as path in the query", { status: 400 });
    }
    return Response.json({ address: addressOf(path, token) });
  }
  if (pathname.startsWith(HTML_PATH) && request.method === "GET") {
    return htmlFileOf(pathname, folder, token);
  }
  if (pathname.startsWith("/api/")) return new Response("spot: no such API", { status: 404 });
  return file(pathname);
}

/**
 * Holds for the mod what the page POSTs for it, or gives undefined for any other path. A command
 * gets a new id, but for `again`, which sends a comment or reply again under its own. A card takes
 * the page's first answers and stays open until the mod posts how it ends, so answers that come
 * after the first, or after the card ended, get 409. A permission request's card takes the page's
 * decision and ends with it, as the decision goes to the mod in the answer to its wait, so a
 * decision on a card that ended gets 409.
 */
function hold(
  request: Request,
  pathname: string,
  relay: Relay,
  threads: Threads,
  undecided: Undecided,
): Promise<Response> | undefined {
  if (pathname === "/api/commands") {
    return answerMessage(request, commandOf, (command) => {
      const id = crypto.randomUUID();
      const held =
        command.command === "again"
          ? threads.sendAgain(command.params)
          : { id, ...threads.take(id, command) };
      relay.hold(held);
      return Response.json({ id: held.id }, { status: 202 });
    });
  }
  if (pathname === "/api/choices") {
    return answerMessage(request, chosenOf, ({ id, answers }) => {
      if (!threads.choose(id, answers)) {
        return new Response("spot: the card has ended, or already took an answer", { status: 409 });
      }
      relay.hold({ id, command: "choice", params: { answers } });
      return new Response(null, { status: 202 });
    });
  }
  if (pathname === "/api/permissions") {
    return answerMessage(request, permittedOf, (permitted) =>
      endPermission(threads, undecided, permitted)
        ? new Response(null, { status: 202 })
        : new Response("spot: the permission request has ended", { status: 409 }),
    );
  }
  return undefined;
}

function servePage(
  settings: Settings,
  relay: Relay,
  threads: Threads,
  undecided: Undecided,
  kept: Kept,
  folder: string,
): number {
  // The host is known once the server listens, before any request comes.
  const expected = { host: "", token: settings.token };
  const server = Bun.serve({
    hostname: settings.address,
    port: settings.port,
    async fetch(request) {
      const { pathname } = new URL(request.url);
      // The mod's probe from inside a sandbox names no host that the guard expects.
      if (pathname === PROBE_PATH && request.method === "GET") {
        return new Response(await proofOf(settings.token));
      }
      const refusal = refusalOf(request, expected);
      if (refusal !== undefined) return refusal;
      if (pathname === "/api/events" && request.method === "GET") {
        // The stream stays open for as long as the page follows it.
        server.timeout(request, 0);
        const ready = {
          threads: threads.all(),
          view: kept.view,
          preferences: kept.preferences,
          session: kept.session,
          version: VERSION,
        };
        return new Response(relay.stream(request.signal, ready), {
          headers: { "Content-Type": "text/event-stream", "Cache-Control": "no-store" },
        });
      }
      const held =
        request.method === "POST" ? hold(request, pathname, relay, threads, undecided) : undefined;
      if (held !== undefined) return held;
      if (request.method === "PUT") {
        const answer = keep(request, pathname, kept);
        if (answer !== undefined) return answer;
      }
      const thread = THREAD_PATH.exec(pathname)?.[1];
      if (thread !== undefined && request.method === "DELETE") {
        return resolve(relay, threads, undecided, decodeURIComponent(thread));
      }
      const stopped = STOP_PATH.exec(pathname)?.[1];
      if (stopped !== undefined && request.method === "POST") {
        return stop(relay, threads, decodeURIComponent(stopped));
      }
      return serveFile(request, pathname, folder, settings.token);
    },
  });
  // Bun types the port as undefined for a server on a Unix socket, which this one isn't.
  const port = server.port as number;
  expected.host = pageHostOf({ ...settings, port });
  return port;
}

function tellThread(
  request: Request,
  pathname: string,
  threads: Threads,
): Promise<Response> | undefined {
  if (pathname === "/progress") {
    return answerMessage(request, progressOf, ({ id, progress }) => {
      threads.advance(id, progress);
      return NO_CONTENT();
    });
  }
  if (pathname === "/interims") {
    return answerMessage(request, interimOf, ({ id, interim }) => {
      threads.putInterim(id, interim);
      return NO_CONTENT();
    });
  }
  if (pathname === "/handoffs") {
    return answerMessage(request, handoffOf, ({ id, handoff }) => {
      threads.putHandoff(id, handoff);
      return NO_CONTENT();
    });
  }
  if (pathname === "/questions") {
    return answerMessage(request, askedOf, ({ id, questions }) => {
      threads.ask(id, questions);
      return NO_CONTENT();
    });
  }
  if (pathname === "/choices") {
    return answerMessage(request, choiceEndOf, ({ id, answers }) => {
      threads.endChoice(id, answers);
      return NO_CONTENT();
    });
  }
  if (pathname === "/answers") {
    return answerMessage(request, endingOf, ({ id, ending }) => {
      threads.end(id, ending);
      return NO_CONTENT();
    });
  }
  return undefined;
}

/**
 * Opens the card of the mod's permission request, and answers once it ends: with `{ "decision":
 * "allow" }` or `{ "decision": "deny" }` where the page decided, `{}` where the request was settled
 * elsewhere, or at once where no thread holds its command. The mod waits on this answer, as the
 * engine counts none of a hook's wait on a call of its own against the hook's time.
 */
function waitForDecision(
  request: Request,
  threads: Threads,
  undecided: Undecided,
): Promise<Response> {
  return answerMessage(request, permissionAskedOf, async ({ id, asked }) => {
    if (!threads.requestPermission(id, asked)) return Response.json({});
    const decision = await new Promise<Decision | undefined>((resolve) =>
      undecided.set(asked.request, resolve),
    );
    return Response.json(decision === undefined ? {} : { decision });
  });
}

function serveMod(
  settings: Settings,
  relay: Relay,
  threads: Threads,
  undecided: Undecided,
  kept: Kept,
): void {
  rmSync(settings.socket, { force: true });
  const server = Bun.serve({
    unix: settings.socket,
    async fetch(request) {
      const { pathname } = new URL(request.url);
      if (pathname === "/commands" && request.method === "GET") return Response.json(relay.take());
      if (pathname === "/permissions" && request.method === "POST") {
        // The answer waits for as long as the user takes to decide.
        server.timeout(request, 0);
        return waitForDecision(request, threads, undecided);
      }
      if (pathname === "/permission-ends" && request.method === "POST") {
        return answerMessage(request, permissionEndOf, (ended) => {
          endPermission(threads, undecided, ended);
          return NO_CONTENT();
        });
      }
      if (pathname === "/results" && request.method === "POST") {
        return answerMessage(request, resultOf, (result) => {
          // A comment or reply that never reached the session leaves no trace in its thread.
          if (isRefusal(result.result)) threads.withdraw(result.id, result.result.error);
          relay.tell("result", result);
          return NO_CONTENT();
        });
      }
      if (request.method === "POST") {
        const told = tellThread(request, pathname, threads);
        if (told !== undefined) return told;
      }
      if (pathname === "/session" && request.method === "POST") {
        return answerMessage(
          request,
          (text) => sessionOf(objectOf(text, "a session")),
          (session) => {
            kept.session = session;
            relay.tell("session", session);
            return NO_CONTENT();
          },
        );
      }
      if (pathname === "/stop" && request.method === "POST") {
        // Once the answer has gone, so that the mod hears it; the port is free once the server ends.
        setTimeout(() => {
          rmSync(settings.socket, { force: true });
          process.exit(0);
        });
        return NO_CONTENT();
      }
      return new Response("spot: no such request", { status: 404 });
    },
  });
  // Only the user who started the session reaches the mod's side.
  chmodSync(settings.socket, 0o600);
}

let settings: Settings;
try {
  settings = settingsOf(process.env);
} catch (error) {
  /* istanbul ignore if -- settingsOf() throws WrongSetting alone */
  if (!(error instanceof WrongSetting)) throw error;
  fail(error.message);
}
// The work is kept at the top of the repository that the page shows, and the preferences in spot's
// data folder, the same in every repository.
const folder = rootOf();
let work: Work;
let preferences: Preferences;
try {
  work = readWork(folder);
  preferences = readPreferences(settings.data);
} catch (error) {
  if (error instanceof Unreadable) fail(error.message);
  throw error;
}
const relay = new Relay();
const kept: Kept = {
  // Until the mod tells it, as it does once the server is ready.
  session: { isBusy: false },
  view: work.view,
  preferences,
  keepWork: () => writeWork(folder, { threads: threads.all(), view: kept.view }),
  keepPreferences: () => writePreferences(settings.data, kept.preferences),
};
const undecided: Undecided = new Map();
const threads = new Threads(work.threads, (event, data) => {
  relay.tell(event, data);
  kept.keepWork();
});
// Where another program uses the first port, the server takes a free one, unless it starts again on
// the port that a page left open links to.
let port: number;
try {
  port = servePage(settings, relay, threads, undecided, kept, folder);
} catch (error) {
  if ((error as { code?: string }).code !== "EADDRINUSE") throw error;
  if (settings.isPortFixed) fail(`port ${settings.port} of ${settings.address} is in use`);
  port = servePage({ ...settings, port: 0 }, relay, threads, undecided, kept, folder);
}
serveMod(settings, relay, threads, undecided, kept);
// The page reads a file again once it's told that the file changed.
watchFiles(folder, (path) => relay.tell("changed", { path }));
console.log(`ready http://${pageHostOf({ ...settings, port })}/`);
