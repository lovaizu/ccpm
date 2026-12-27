// Who gets in: which requests of a browser the page's server takes, and which folder the address of
// an HTML file opens.
//
// A request is let in only to the exact host that /spot:up gave, from a page of that host, or, for a
// file that an HTML file shown on the page loads, from that HTML file, which its sandbox gives an
// origin of no site; and, for the API, with the token.
import { createHmac, timingSafeEqual } from "node:crypto";
import { posix } from "node:path";
import { TOKEN_HEADER } from "../../contract/address";
import { HTML_PATH, htmlPartsOf, htmlPathOf } from "../../contract/reads";
import { Refusal } from "../domain/refusal";
import { refused } from "./answer";

export type Expected = { host: string; token: string };

// So that the time of a comparison tells nothing of how much of `secret` a guess got right.
function sameInConstantTime(guess: string, secret: string): boolean {
  const left = Buffer.from(guess);
  const right = Buffer.from(secret);
  return left.length === right.length && timingSafeEqual(left, right);
}

export function refusalOf(request: Request, expected: Expected): Response | undefined {
  const host = request.headers.get("Host");
  if (host !== expected.host) {
    return refused(403, `refused the host ${host}; open http://${expected.host}/`);
  }
  const origin = request.headers.get("Origin");
  // A browser may send no Origin on a GET or HEAD of the page's own, as when it opens the address,
  // and sends one on each request that changes something.
  const changes = request.method !== "GET" && request.method !== "HEAD";
  const { pathname } = new URL(request.url);
  // An HTML file that the page shows asks for what it loads from an origin of no site, as `null`.
  const fromHtml = !changes && pathname.startsWith(HTML_PATH) && origin === "null";
  if (origin === null ? changes : origin !== `http://${expected.host}` && !fromHtml) {
    return refused(403, `refused a request from ${origin ?? "no page"}`);
  }
  const api = pathname.startsWith("/api/");
  if (api && !sameInConstantTime(request.headers.get(TOKEN_HEADER) ?? "", expected.token)) {
    return refused(401, "refused a request without this session's token");
  }
  return undefined;
}

// `folder` is a path from the repository's top, `.` for the top. No one without the token makes its
// key, and the server makes it again for each request, so that it keeps no key. 22 characters of
// Base64 hold 132 bits.
function keyOf(folder: string, token: string): string {
  return createHmac("sha256", token).update(`html ${folder}`).digest("base64url").slice(0, 22);
}

export function addressOf(path: string, token: string): string {
  const normal = posix.normalize(path);
  return htmlPathOf(keyOf(posix.dirname(normal), token), normal);
}

function folderOf(path: string, key: string, token: string): string | undefined {
  for (let folder = posix.dirname(path); ; folder = posix.dirname(folder)) {
    if (sameInConstantTime(key, keyOf(folder, token))) return folder;
    if (posix.dirname(folder) === folder) return undefined;
  }
}

export function openedBy(pathname: string, token: string): { path: string; folder: string } {
  const { key, path: decoded } = htmlPartsOf(pathname);
  if (decoded === undefined) {
    throw new Refusal("wrong", `the address ${pathname} isn't URL-encoded`);
  }
  const path = posix.normalize(decoded);
  const folder = folderOf(path, key, token);
  if (folder === undefined) {
    throw new Refusal(
      "outside",
      `${path} lies outside the folder of the HTML file that asks for it`,
    );
  }
  return { path, folder };
}
