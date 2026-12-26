// Which request of the page gets which answer, with its headers.
import { join, normalize } from "node:path";
import { PROBE_PATH, proofOf } from "../../contract/address";
import { pageCommandOf } from "../../contract/commands";
import { preferencesChangeOf } from "../../contract/preferences";
import { HTML_PATH, type HtmlAddress } from "../../contract/reads";
import { permittedOf } from "../../contract/thread";
import { viewOf } from "../../contract/view";
import type { Diffs } from "../domain/diff";
import type { Files } from "../domain/files";
import { Refusal } from "../domain/refusal";
import type { Session } from "../domain/session";
import type { UserSettings } from "../domain/settings";
import type { Threads } from "../domain/threads";
import { answeringRefusals, messageIn, noContent, refused } from "./answer";
import { addressOf, type Expected, openedBy, refusalOf } from "./guard";
import type { Stream } from "./stream";

const IMAGE_PATH = "/api/images/";
const THREAD_PATH = /^\/api\/threads\/([^/]+)$/;
const STOP_PATH = /^\/api\/threads\/([^/]+)\/stop$/;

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

// An SVG is a document that may hold script and links to other sites. The page shows it as an
// image, which runs and loads none of them, and these keep it so where the browser opens it as a
// document: nothing loads, nothing runs, and the browser takes the type as given.
const IMAGE_HEADERS = {
  "Content-Security-Policy": "default-src 'none'; style-src 'unsafe-inline'; sandbox",
  "X-Content-Type-Options": "nosniff",
  // The page reads the image again as the file changes, and gets it as it is then.
  "Cache-Control": "no-store",
};

// Every file that an HTML file loads is sent sandboxed, wherever the browser opens it, in the
// page's frame, a tab of its own or a window that it opens, so that it takes an origin of no site,
// and so can read neither the page, which holds the token, nor spot's API. The sandbox lets in all
// else that a browser lets a page do, as the HTML works there, but leading the page away. Only
// spot's page frames it. Its address, which holds the key, goes to no other site, and the file is
// read again each time, as Claude Code changes it. A file that its scripts read, a module or a font
// among them, comes to an origin of no site only where any origin may read it.
const HTML_HEADERS = {
  "Content-Security-Policy":
    "sandbox allow-scripts allow-forms allow-modals allow-popups allow-popups-to-escape-sandbox allow-downloads; frame-ancestors 'self'",
  "Referrer-Policy": "no-referrer",
  "X-Content-Type-Options": "nosniff",
  "Cache-Control": "no-store",
  "Access-Control-Allow-Origin": "*",
};

export type PageDomain = {
  threads: Pick<
    Threads,
    "shown" | "view" | "keepView" | "take" | "working" | "resolve" | "endPermission"
  >;
  session: Pick<Session, "shown" | "hold" | "settle">;
  files: Files;
  diffs: Pick<Diffs, "pullRequest" | "diff">;
  settings: UserSettings;
};

export type PageServer = {
  /** The host is set once the server listens, before any request comes. */
  expected: Expected;
  stream: Stream;
  version: string;
  /** The folder of the page as built. */
  dist: string;
};

/** As much of Bun's server as the handlers call. */
export type Timeouts = { timeout(request: Request, seconds: number): void };

type Route = (domain: PageDomain, request: Request, url: URL) => Response | Promise<Response>;

function stopWork(domain: PageDomain, id: string, exchanges: string[]): void {
  domain.session.hold({ id, command: "stop", params: { exchanges } });
}

function stop(domain: PageDomain, id: string): Response {
  const working = domain.threads.working(id);
  if (working.length === 0) {
    throw new Refusal("ended", "no work of Claude Code's runs in the thread");
  }
  stopWork(domain, id, working);
  return new Response(null, { status: 202 });
}

function resolve(domain: PageDomain, id: string): Response {
  const { working, requests } = domain.threads.resolve(id);
  if (working.length > 0) stopWork(domain, id, working);
  // So that no hook waits on a card that's gone.
  for (const request of requests) domain.session.settle(request);
  return noContent();
}

const ROUTES: Record<string, Route> = {
  "GET /api/tree": async ({ files }) => Response.json(await files.tree()),
  "GET /api/file": async ({ files }, _request, url) =>
    Response.json(await files.lines(url.searchParams.get("path") ?? "")),
  "GET /api/keys": ({ settings }) => Response.json(settings.keys()),
  "GET /api/pull-request": async ({ diffs }) => Response.json(await diffs.pullRequest()),
  "GET /api/diff": async ({ diffs }, _request, url) =>
    Response.json(
      await diffs.diff(url.searchParams.get("base") ?? "", url.searchParams.get("path") ?? ""),
    ),
  "POST /api/commands": async ({ threads, session }, request) => {
    const command = pageCommandOf(await messageIn(request, "a command"));
    const held =
      command.command === "comment" || command.command === "reply" || command.command === "again"
        ? threads.take(command)
        : command;
    session.hold(held);
    return Response.json({ id: held.id }, { status: 202 });
  },
  // A permission request's card ends with the page's first decision, as that decision goes to the
  // mod in the answer to its wait.
  "POST /api/permissions": async ({ threads, session }, request) => {
    const { id, request: asked, decision } = permittedOf(await messageIn(request, "a decision"));
    threads.endPermission(id, asked, decision);
    session.settle(asked, decision);
    return new Response(null, { status: 202 });
  },
  "PUT /api/view": async ({ threads }, request) => {
    threads.keepView(viewOf(await messageIn(request, "a view")));
    return noContent();
  },
  "PATCH /api/preferences": async ({ settings }, request) => {
    const change = preferencesChangeOf(await messageIn(request, "preferences"));
    return Response.json(settings.change(change));
  },
};

async function image(domain: PageDomain, pathname: string): Promise<Response> {
  let path: string;
  try {
    path = decodeURIComponent(pathname.slice(IMAGE_PATH.length));
  } catch (error) {
    /* istanbul ignore if -- decodeURIComponent throws URIError alone */
    if (!(error instanceof URIError)) throw error;
    throw new Refusal("wrong", `the image's path ${pathname} isn't URL-encoded`);
  }
  const { body, type } = await domain.files.image(path);
  return new Response(body, { headers: { ...IMAGE_HEADERS, "Content-Type": type } });
}

async function shownFile(domain: PageDomain, pathname: string, token: string): Promise<Response> {
  const { path, folder } = openedBy(pathname, token);
  const { body, type } = await domain.files.shownFile(path, folder);
  return new Response(body, { headers: { ...HTML_HEADERS, "Content-Type": type } });
}

function htmlAddress(url: URL, token: string): Response {
  const path = url.searchParams.get("path");
  if (path === null) throw new Refusal("wrong", "name the HTML file as path in the query");
  return Response.json({ address: addressOf(path, token) } satisfies HtmlAddress);
}

async function built(dist: string, pathname: string): Promise<Response> {
  const path = normalize(join(dist, decodeURIComponent(pathname)));
  const found = path.startsWith(`${dist}/`) ? Bun.file(path) : undefined;
  // Each address that names no file is a page of the router, which index.html starts.
  const served =
    found !== undefined && (await found.exists()) ? found : Bun.file(join(dist, "index.html"));
  // The licenses that the build writes in Markdown read as text in a tab of their own, where a
  // browser would save a file of Markdown's type in place of showing it.
  const headers = new Headers(PAGE_HEADERS);
  if (served.name?.endsWith(".md")) headers.set("Content-Type", "text/plain; charset=utf-8");
  return new Response(served, { headers });
}

function events(
  domain: PageDomain,
  page: PageServer,
  request: Request,
  timeouts: Timeouts,
): Response {
  // The stream stays open for as long as the page follows it.
  timeouts.timeout(request, 0);
  const ready = {
    threads: domain.threads.shown(),
    view: domain.threads.view(),
    preferences: domain.settings.preferences(),
    session: domain.session.shown(),
    version: page.version,
  };
  return new Response(page.stream.open(request.signal, ready), {
    headers: { "Content-Type": "text/event-stream", "Cache-Control": "no-store" },
  });
}

function named(
  domain: PageDomain,
  page: PageServer,
  request: Request,
  url: URL,
): Response | Promise<Response> {
  const { pathname } = url;
  const { method } = request;
  if (method === "GET") {
    if (pathname.startsWith(IMAGE_PATH)) return image(domain, pathname);
    if (pathname === "/api/html") return htmlAddress(url, page.expected.token);
    if (pathname.startsWith(HTML_PATH)) return shownFile(domain, pathname, page.expected.token);
  }
  const thread = THREAD_PATH.exec(pathname)?.[1];
  if (thread !== undefined && method === "DELETE") {
    return resolve(domain, decodeURIComponent(thread));
  }
  const stopped = STOP_PATH.exec(pathname)?.[1];
  if (stopped !== undefined && method === "POST") return stop(domain, decodeURIComponent(stopped));
  if (pathname.startsWith("/api/")) return refused(404, "no such API");
  return built(page.dist, pathname);
}

export function pageHandler(domain: PageDomain, page: PageServer) {
  return async (request: Request, timeouts: Timeouts): Promise<Response> => {
    const url = new URL(request.url);
    // The mod's probe from inside a sandbox names no host that the guard expects.
    if (url.pathname === PROBE_PATH && request.method === "GET") {
      return new Response(await proofOf(page.expected.token));
    }
    const refusal = refusalOf(request, page.expected);
    if (refusal !== undefined) return refusal;
    const asked = `${request.method} ${url.pathname}`;
    return answeringRefusals(() => {
      if (asked === "GET /api/events") return events(domain, page, request, timeouts);
      return ROUTES[asked]?.(domain, request, url) ?? named(domain, page, request, url);
    });
  };
}
