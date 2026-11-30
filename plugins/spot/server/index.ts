// spot's server: which answer each request gets, on the address the page is reached at and on the
// Unix socket that the mod reaches it on. Run it with Bun in the session's working folder, as the
// mod does, with the settings that settings.ts reads from the environment; it prints `ready` and
// the page's address once both listen.
import { chmodSync, rmSync } from "node:fs";
import { join, normalize } from "node:path";
import { watchFiles } from "./changes";
import { refusalOf } from "./guard";
import { PROBE_PATH, proofOf } from "./probe";
import { commandOf, endingOf, isRefusal, progressOf, Relay, resultOf, WrongMessage } from "./relay";
import { pageHostOf, SETTINGS_PLACE, settingsOf, WrongSetting, type Settings } from "./settings";
import { Threads } from "./threads";

// The page as built, where dev/spot/vite.config.ts writes it.
const DIST = join(import.meta.dir, "..", "dist");
// The page loads its code and styles from the server alone, and no other site may frame it.
const PAGE_HEADERS = {
  "Content-Security-Policy":
    "default-src 'self'; img-src 'self' data:; style-src 'self' 'unsafe-inline'; frame-ancestors 'none'",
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
  return new Response(served, { headers: PAGE_HEADERS });
}

async function answerMessage<T>(
  request: Request,
  read: (text: string) => T,
  answer: (value: T) => Response,
) {
  try {
    return answer(read(await request.text()));
  } catch (error) {
    if (error instanceof WrongMessage)
      return new Response(`spot: ${error.message}`, { status: 400 });
    throw error;
  }
}

// The path of a thread's own address, `/api/threads/<id>`.
const THREAD_PATH = /^\/api\/threads\/([^/]+)$/;

function servePage(settings: Settings, relay: Relay, threads: Threads): void {
  const expected = { host: pageHostOf(settings), token: settings.token };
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
        return new Response(relay.stream(request.signal, { threads: threads.all() }), {
          headers: { "Content-Type": "text/event-stream", "Cache-Control": "no-store" },
        });
      }
      if (pathname === "/api/commands" && request.method === "POST") {
        return answerMessage(request, commandOf, (command) => {
          const id = crypto.randomUUID();
          relay.hold({ id, ...threads.take(id, command) });
          return Response.json({ id }, { status: 202 });
        });
      }
      const thread = THREAD_PATH.exec(pathname)?.[1];
      if (thread !== undefined && request.method === "DELETE") {
        return threads.resolve(decodeURIComponent(thread))
          ? new Response(null, { status: 204 })
          : new Response("spot: no such thread on the page", { status: 404 });
      }
      if (pathname.startsWith("/api/")) return new Response("spot: no such API", { status: 404 });
      return file(pathname);
    },
  });
}

function serveMod(settings: Settings, relay: Relay, threads: Threads): void {
  rmSync(settings.socket, { force: true });
  Bun.serve({
    unix: settings.socket,
    async fetch(request) {
      const { pathname } = new URL(request.url);
      if (pathname === "/commands" && request.method === "GET") return Response.json(relay.take());
      if (pathname === "/results" && request.method === "POST") {
        return answerMessage(request, resultOf, (result) => {
          // A comment or reply that never reached the session leaves no trace in its thread.
          if (isRefusal(result.result)) threads.withdraw(result.id);
          relay.tell("result", result);
          return new Response(null, { status: 204 });
        });
      }
      if (pathname === "/progress" && request.method === "POST") {
        return answerMessage(request, progressOf, ({ id, progress }) => {
          threads.advance(id, progress);
          return new Response(null, { status: 204 });
        });
      }
      if (pathname === "/answers" && request.method === "POST") {
        return answerMessage(request, endingOf, ({ id, ending }) => {
          threads.end(id, ending);
          return new Response(null, { status: 204 });
        });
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
  if (error instanceof WrongSetting) fail(error.message);
  throw error;
}
const relay = new Relay();
const threads = new Threads((event, data) => relay.tell(event, data));
try {
  servePage(settings, relay, threads);
} catch (error) {
  if ((error as { code?: string }).code !== "EADDRINUSE") throw error;
  fail(
    `port ${settings.port} of ${settings.address} is in use; set another port by ${SETTINGS_PLACE}`,
  );
}
serveMod(settings, relay, threads);
// The page reads a file again once it's told that the file changed.
watchFiles(process.cwd(), (path) => relay.tell("changed", { path }));
console.log(`ready http://${pageHostOf(settings)}/`);
