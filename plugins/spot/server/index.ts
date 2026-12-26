// spot's server: which answer each request gets, from the page on its address and from the mod on
// the Unix socket, and when what it keeps is read and written. Run it with Bun in the session's
// working folder, with the settings that settings.ts reads from the environment.
import { chmodSync, readFileSync, rmSync } from "node:fs";
import { join, normalize } from "node:path";
import * as v from "../packages/valibot.js";
import { PROBE_PATH, proofOf } from "../contract/address";
import { jsonOf, parsed, WrongMessage } from "../contract/message";
import { permissionAskedOf, toldByModOf, type ToldByMod } from "../contract/mod";
import { preferencesOf, type Preferences } from "../contract/preferences";
import type { HtmlAddress } from "../contract/reads";
import { sessionOf, type Session } from "../contract/session";
import { type Decision, permittedOf } from "../contract/thread";
import { viewOf, type View } from "../contract/view";
import { whyRefused } from "../contract/commands";
import { watchFiles } from "./changes";
import { readPreferences, writePreferences } from "./data";
import { refusalOf } from "./guard";
import { addressOf, HTML_PATH, htmlFileOf } from "./html";
import { IMAGE_PATH, imageOf } from "./image";
import { Unreadable } from "./kept";
import { servedOnFirstFree } from "./ports";
import { commandOf, Relay } from "./relay";
import { rootOf } from "./root";
import { pageHostOf, settingsOf, WrongSetting, type Settings } from "./settings";
import { Threads } from "./threads";
import { readWork, writeWork, type Work } from "./work";

// The page as built, where dev/spot/vite.config.ts writes it.
const DIST = join(import.meta.dir, "..", "dist");
// spot's version, as its manifest holds it once, which the page shows in its About.
const { version: VERSION } = parsed(
  v.object({ version: v.string() }),
  JSON.parse(readFileSync(join(import.meta.dir, "..", ".claude-plugin", "plugin.json"), "utf-8")),
  "spot's manifest must name its version",
);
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

function told<To extends ToldByMod["to"]>(to: To, what: string) {
  return (text: string) => toldByModOf(to, jsonOf(text, what));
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
const NO_THREAD = () => new Response("spot: no such thread on the page", { status: 404 });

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

function stopWork(relay: Relay, id: string, exchanges: string[]): void {
  relay.hold({ id, command: "stop", params: { exchanges } });
}

function stop(relay: Relay, threads: Threads, id: string): Response {
  const working = threads.working(id);
  if (working === undefined) return NO_THREAD();
  if (working.length === 0) {
    return new Response("spot: no work of Claude Code's runs in the thread", { status: 409 });
  }
  stopWork(relay, id, working);
  return new Response(null, { status: 202 });
}

// Each open card of a permission request ends with no decision, so that no hook waits on a card
// that's gone.
function resolve(relay: Relay, threads: Threads, undecided: Undecided, id: string): Response {
  const working = threads.working(id);
  if (working === undefined) return NO_THREAD();
  if (working.length > 0) stopWork(relay, id, working);
  for (const open of threads.openPermissions(id)) endPermission(threads, undecided, open);
  threads.resolve(id);
  return NO_CONTENT();
}

function keep(request: Request, pathname: string, kept: Kept): Promise<Response> | undefined {
  if (pathname === "/api/view") {
    return answerMessage(
      request,
      (text) => viewOf(jsonOf(text, "a view")),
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
      (text) => preferencesOf(jsonOf(text, "preferences")),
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
    return Response.json({ address: addressOf(path, token) } satisfies HtmlAddress);
  }
  if (pathname.startsWith(HTML_PATH) && request.method === "GET") {
    return htmlFileOf(pathname, folder, token);
  }
  if (pathname.startsWith("/api/")) return new Response("spot: no such API", { status: 404 });
  return file(pathname);
}

// A permission request's card ends with the page's first decision, as that decision goes to the mod
// in the answer to its wait.
function hold(
  request: Request,
  pathname: string,
  relay: Relay,
  threads: Threads,
  undecided: Undecided,
): Promise<Response> | undefined {
  if (pathname === "/api/commands") {
    return answerMessage(request, commandOf, (command) => {
      const held =
        command.command === "again"
          ? threads.sendAgain(command.params)
          : { id: command.id, ...threads.take(command.id, command) };
      relay.hold(held);
      return Response.json({ id: held.id }, { status: 202 });
    });
  }
  if (pathname === "/api/permissions") {
    return answerMessage(
      request,
      (text) => permittedOf(jsonOf(text, "a decision")),
      (permitted) =>
        endPermission(threads, undecided, permitted)
          ? new Response(null, { status: 202 })
          : new Response("spot: the permission request has ended", { status: 409 }),
    );
  }
  return undefined;
}

function servePage(
  settings: Settings,
  port: number,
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
    port,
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
          threads: threads.shown(),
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
  const listened =
    server.port ??
    /* istanbul ignore next -- Bun gives no port to a server on a Unix socket alone */ 0;
  expected.host = pageHostOf(settings.address, listened);
  return listened;
}

function tellThread(
  request: Request,
  pathname: string,
  threads: Threads,
): Promise<Response> | undefined {
  if (pathname === "/states") {
    return answerMessage(request, told("/states", "a state"), ({ id, state }) => {
      threads.advance(id, state);
      return NO_CONTENT();
    });
  }
  if (pathname === "/messages") {
    return answerMessage(request, told("/messages", "a message"), ({ id, said }) => {
      threads.say(id, said);
      return NO_CONTENT();
    });
  }
  if (pathname === "/endings") {
    return answerMessage(request, told("/endings", "an ending"), ({ id, ending }) => {
      threads.end(id, ending);
      return NO_CONTENT();
    });
  }
  return undefined;
}

function answerPage(
  request: Request,
  pathname: string,
  relay: Relay,
  threads: Threads,
): Promise<Response> | undefined {
  if (pathname === "/parts") {
    return answerMessage(request, told("/parts", "a part"), ({ id, part }) => {
      relay.tell("part", { id, part });
      return NO_CONTENT();
    });
  }
  if (pathname === "/results") {
    return answerMessage(request, told("/results", "a result"), ({ id, result }) => {
      // A comment or reply that never reached the session leaves no trace in its thread.
      const why = whyRefused(result);
      if (why !== undefined) threads.withdraw(id, why);
      relay.tell("result", { id, result });
      return NO_CONTENT();
    });
  }
  return undefined;
}

function waitForDecision(
  request: Request,
  threads: Threads,
  undecided: Undecided,
): Promise<Response> {
  const read = (text: string) => permissionAskedOf(jsonOf(text, "a permission request"));
  return answerMessage(request, read, async ({ id, asked }) => {
    if (!threads.requestPermission(id, asked)) return Response.json({});
    const decision = await new Promise<Decision | undefined>((resolve) =>
      undecided.set(asked.request, resolve),
    );
    return Response.json(decision === undefined ? {} : { decision });
  });
}

function give(pathname: string, relay: Relay, threads: Threads, kept: Kept): Response | undefined {
  if (pathname === "/commands") return Response.json(relay.take());
  if (pathname === "/review") return Response.json(threads.review());
  if (pathname !== "/model") return undefined;
  const { model } = kept.preferences;
  return Response.json(model === undefined ? {} : { model });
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
      const given = request.method === "GET" ? give(pathname, relay, threads, kept) : undefined;
      if (given !== undefined) return given;
      if (pathname === "/permissions" && request.method === "POST") {
        // The answer waits for as long as the user takes to decide.
        server.timeout(request, 0);
        return waitForDecision(request, threads, undecided);
      }
      if (pathname === "/permission-ends" && request.method === "POST") {
        return answerMessage(
          request,
          told("/permission-ends", "an ended permission request"),
          (ended) => {
            endPermission(threads, undecided, ended);
            return NO_CONTENT();
          },
        );
      }
      if (request.method === "POST") {
        const told =
          tellThread(request, pathname, threads) ?? answerPage(request, pathname, relay, threads);
        if (told !== undefined) return told;
      }
      if (pathname === "/session" && request.method === "POST") {
        return answerMessage(
          request,
          (text) => sessionOf(jsonOf(text, "a session")),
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
  keepWork: () => writeWork(folder, { threads: threads.review(), view: kept.view }),
  keepPreferences: () => writePreferences(settings.data, kept.preferences),
};
const undecided: Undecided = new Map();
const threads = new Threads(work.threads, settings.working, (event, data) => {
  relay.tell(event, data);
  kept.keepWork();
});
// A server that starts again for a page left open, on the port that the page links to, takes that
// port alone.
const port = servedOnFirstFree(settings.ports, (tried) =>
  servePage(settings, tried, relay, threads, undecided, kept, folder),
);
if (port === undefined) {
  fail(`port ${settings.ports.join(", ")} of ${settings.address} is in use`);
}
serveMod(settings, relay, threads, undecided, kept);
// The page reads a file again once it's told that the file changed.
watchFiles(folder, (path) => relay.tell("changed", { path }));
console.log(`ready http://${pageHostOf(settings.address, port)}/`);
