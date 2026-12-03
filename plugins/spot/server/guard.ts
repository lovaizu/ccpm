// Which requests of a browser the page's server lets in: only those to the exact host that /spot:up
// gave, from a page of that host, and, for the API, with the token.
import { timingSafeEqual } from "node:crypto";

/** What the guard compares each request with. */
export type Expected = { host: string; token: string };

// The header that carries the token. Also in the page's api/server.ts.
const TOKEN_HEADER = "X-Spot-Token";

// The time a refusal takes tells nothing of how much of the token a guess got right.
function sameInConstantTime(a: string, b: string): boolean {
  const left = Buffer.from(a);
  const right = Buffer.from(b);
  return left.length === right.length && timingSafeEqual(left, right);
}

/**
 * Gives the refusal of a request that the server must not answer, or undefined for one it may.
 * It refuses, with 403, a Host other than `expected.host`, an Origin other than the page's own, and
 * a request that changes something without an Origin; and, with 401, a request under /api/ without
 * the token in the header X-Spot-Token.
 */
export function refusalOf(request: Request, expected: Expected): Response | undefined {
  const host = request.headers.get("Host");
  if (host !== expected.host) {
    return new Response(`spot: refused the host ${host}; open http://${expected.host}/`, {
      status: 403,
    });
  }
  const origin = request.headers.get("Origin");
  // A browser may send no Origin on a GET or HEAD of the page's own, as when it opens the address,
  // and sends one on each request that changes something.
  const changes = request.method !== "GET" && request.method !== "HEAD";
  if (origin === null ? changes : origin !== `http://${expected.host}`) {
    return new Response(`spot: refused a request from ${origin ?? "no page"}`, { status: 403 });
  }
  const api = new URL(request.url).pathname.startsWith("/api/");
  if (api && !sameInConstantTime(request.headers.get(TOKEN_HEADER) ?? "", expected.token)) {
    return new Response("spot: refused a request without this session's token", { status: 401 });
  }
  return undefined;
}
