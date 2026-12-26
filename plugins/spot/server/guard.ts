// Which requests of a browser the page's server lets in: only those to the exact host that /spot:up
// gave, from a page of that host, or, for a file that an HTML file shown on the page loads, from
// that HTML file, which its sandbox gives an origin of no site; and, for the API, with the token.
import { TOKEN_HEADER } from "../contract/address";
import { HTML_PATH } from "../contract/reads";
import { sameInConstantTime } from "./html";

export type Expected = { host: string; token: string };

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
  const { pathname } = new URL(request.url);
  // An HTML file that the page shows asks for what it loads from an origin of no site, as `null`.
  const fromHtml = !changes && pathname.startsWith(HTML_PATH) && origin === "null";
  if (origin === null ? changes : origin !== `http://${expected.host}` && !fromHtml) {
    return new Response(`spot: refused a request from ${origin ?? "no page"}`, { status: 403 });
  }
  const api = pathname.startsWith("/api/");
  if (api && !sameInConstantTime(request.headers.get(TOKEN_HEADER) ?? "", expected.token)) {
    return new Response("spot: refused a request without this session's token", { status: 401 });
  }
  return undefined;
}
