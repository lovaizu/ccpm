import { createHmac, timingSafeEqual } from "node:crypto";
import { posix } from "node:path";
import { TOKEN_HEADER } from "../../contract/address";
import { API_PATH, HTML_PATH, htmlPartsOf, htmlPathOf } from "../../contract/routes";
import { Refusal } from "../domain/refusal";
import { refused } from "./answer";

export type Expected = { host: string; token: string };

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
  const changes = request.method !== "GET" && request.method !== "HEAD";
  const { pathname } = new URL(request.url);
  const fromHtml = !changes && pathname.startsWith(HTML_PATH) && origin === "null";
  if (origin === null ? changes : origin !== `http://${expected.host}` && !fromHtml) {
    return refused(403, `refused a request from ${origin ?? "no page"}`);
  }
  const api = pathname.startsWith(API_PATH);
  if (api && !sameInConstantTime(request.headers.get(TOKEN_HEADER) ?? "", expected.token)) {
    return refused(401, "refused a request without this session's token");
  }
  return undefined;
}

const KEY_CHARS_OF_132_BITS = 22;

function keyOf(folder: string, token: string): string {
  return createHmac("sha256", token)
    .update(`html ${folder}`)
    .digest("base64url")
    .slice(0, KEY_CHARS_OF_132_BITS);
}

export function htmlAddressFor(path: string, token: string): string {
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
