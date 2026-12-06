// Which files of the repository an HTML file shown on spot's page loads, and how each is sent: only
// the files of the HTML file's own folder and the folders under it, as a browser long kept a local
// HTML file to them, each at an address whose key the token alone makes, and each sent so that what
// it runs takes no origin of its own and so reaches neither the page nor spot's API; an HTML file
// among them sent with the marks of where its elements start and the script that picks a part, which
// carries the file's source as the server read it, as marks.ts and picker.ts say.
import { createHmac, timingSafeEqual } from "node:crypto";
import { readFileSync } from "node:fs";
import { join, posix } from "node:path";
import { markedHtml } from "./marks";
import { realOrRefusal, realPathOf, refusal } from "./root";

/**
 * Where the HTML file and the files it loads lie: this, the key of the HTML file's folder, then
 * the path of the file from the repository's top, each part URL-encoded. Also in the page's
 * features/file/FileHtml.tsx.
 */
export const HTML_PATH = "/html/";

// Every file that the HTML file loads is sent sandboxed, wherever the browser opens it, in the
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

// The type that Bun gives an HTML file by its name's ending, which the browser reads as a page.
const HTML_TYPE = "text/html;charset=utf-8";

// The script that picks a part, as JavaScript, which the browser runs.
const PICKER = new Bun.Transpiler({ loader: "ts" }).transformSync(
  readFileSync(join(import.meta.dir, "picker.ts"), "utf-8"),
);

// The attribute of the picker's <script> element that carries the source of the HTML file, as the
// file was when the server read it, so that a pick names the version of the file that the frame
// shows. Also in picker.ts.
const SHOWN = "data-spot-shown";

// The picker's <script> element for the HTML file whose source is `source`: the source in SHOWN,
// written so that the browser reads it back as it is, a CR among it, which the browser's reading of
// a page turns into LF, written as a reference.
function pickerFor(source: string): string {
  const value = source.replaceAll("&", "&amp;").replaceAll('"', "&quot;").replaceAll("\r", "&#13;");
  return `<script ${SHOWN}="${value}">${PICKER}</script>`;
}

// The key of the folder `folder`, a path from the repository's top, `.` for the top: 132 bits of an
// HMAC that the token keys, in 22 characters of URL-safe Base64, which no one without the token
// makes, and which the server makes again for each request, so that it keeps no key.
function keyOf(folder: string, token: string): string {
  return createHmac("sha256", token).update(`html ${folder}`).digest("base64url").slice(0, 22);
}

/**
 * Gives whether `guess` is `secret`, such as a folder's key or the token, which guard.ts compares
 * too, in a time that tells nothing of how much of `secret` the guess got right.
 */
export function sameInConstantTime(guess: string, secret: string): boolean {
  const left = Buffer.from(guess);
  const right = Buffer.from(secret);
  return left.length === right.length && timingSafeEqual(left, right);
}

/**
 * Gives the address, from the server's top, of the HTML file at `path`, a path from the
 * repository's top, at which it loads the files of its own folder and the folders under it, by the
 * key that `token` makes for that folder. It names a file whether or not one lies there.
 */
export function addressOf(path: string, token: string): string {
  const normal = posix.normalize(path);
  const encoded = normal.split("/").map(encodeURIComponent).join("/");
  return `${HTML_PATH}${keyOf(posix.dirname(normal), token)}/${encoded}`;
}

// The folder, of `path` and those that hold it up to the repository's top, whose key `key` is, or
// undefined where it's none of theirs.
function folderOf(path: string, key: string, token: string): string | undefined {
  for (let folder = posix.dirname(path); ; folder = posix.dirname(folder)) {
    if (sameInConstantTime(key, keyOf(folder, token))) return folder;
    if (posix.dirname(folder) === folder) return undefined;
  }
}

/**
 * Answers a request of an HTML file shown on the page for `pathname`, an address that addressOf()
 * gives or one relative to it, with the file of the repository `top` that it names, its type told
 * by its name's ending, and headers that sandbox what it runs. Refuses with 400 an address that
 * isn't URL-encoded, with 403 one that its key doesn't let in, such as a file above the folder of
 * the HTML file that the key is for, or one that leads out of that folder or the repository, by
 * `..` or a link, and with 404 one that names no file, each with a text that says why. An HTML file
 * comes with MARK of marks.ts in each start tag and the script of picker.ts first, its element
 * carrying the file's source as it was read.
 */
export function htmlFileOf(pathname: string, top: string, token: string): Response {
  const [first, ...parts] = pathname.slice(HTML_PATH.length).split("/");
  const key = first ?? /* istanbul ignore next -- split gives one part at least */ "";
  let path: string;
  try {
    path = posix.normalize(decodeURIComponent(parts.join("/")));
  } catch (error) {
    /* istanbul ignore if -- decodeURIComponent throws URIError alone */
    if (!(error instanceof URIError)) throw error;
    return refusal(400, `the address ${pathname} isn't URL-encoded`);
  }
  const folder = folderOf(path, key, token);
  if (folder === undefined) {
    return refusal(403, `${path} lies outside the folder of the HTML file that asks for it`);
  }
  // Within the repository, then within the folder, so that a link leads to neither's outside.
  const real = realOrRefusal(() => {
    realPathOf(path, top);
    return realPathOf(posix.relative(folder, path), posix.join(top, folder));
  });
  if (real instanceof Response) return real;
  const file = Bun.file(real);
  if (file.type !== HTML_TYPE) return new Response(file, { headers: HTML_HEADERS });
  const source = readFileSync(real, "utf-8");
  return new Response(markedHtml(source, pickerFor(source)), {
    headers: { ...HTML_HEADERS, "Content-Type": HTML_TYPE },
  });
}
