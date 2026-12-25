// Which files of the repository an HTML file shown on spot's page loads, and how each is sent: only
// those of its own folder and the folders under it, as a browser long kept a local HTML file to
// them, none of them hidden there or on the default list of Vite's server.fs.deny, and each so that
// what it runs reaches neither the page nor spot's API.
import { createHmac, timingSafeEqual } from "node:crypto";
import { readFileSync, realpathSync } from "node:fs";
import { join, posix } from "node:path";
import { markedHtml } from "./marks";
import { realOrRefusal, realPathOf, refusal } from "./root";

/** Also in the page's features/kinds/html/FileHtml.tsx. */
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

// The browser runs no TypeScript, and the frame loads nothing that the picker imports.
const PICKER = (
  await Promise.all(
    (
      await Bun.build({
        entrypoints: [join(import.meta.dir, "picker.ts")],
        target: "browser",
        format: "iife",
        minify: true,
      })
    ).outputs.map((output) => output.text()),
  )
).join("");

// The attribute of the picker's <script> element that carries the source of the HTML file, as the
// file was when the server read it, so that a pick names the version of the file that the frame
// shows. Also in picker.ts.
const SHOWN = "data-spot-shown";

// A CR in the source goes as a reference, as the browser's reading of a page turns a CR into LF,
// so that the browser reads the source back as it is.
function pickerFor(source: string): string {
  const value = source.replaceAll("&", "&amp;").replaceAll('"', "&quot;").replaceAll("\r", "&#13;");
  return `<script ${SHOWN}="${value}">${PICKER}</script>`;
}

// `folder` is a path from the repository's top, `.` for the top. No one without the token makes its
// key, and the server makes it again for each request, so that it keeps no key. 22 characters of
// Base64 hold 132 bits.
function keyOf(folder: string, token: string): string {
  return createHmac("sha256", token).update(`html ${folder}`).digest("base64url").slice(0, 22);
}

/** So that the time of a comparison tells nothing of how much of `secret` a guess got right. */
export function sameInConstantTime(guess: string, secret: string): boolean {
  const left = Buffer.from(guess);
  const right = Buffer.from(secret);
  return left.length === right.length && timingSafeEqual(left, right);
}

export function addressOf(path: string, token: string): string {
  const normal = posix.normalize(path);
  const encoded = normal.split("/").map(encodeURIComponent).join("/");
  return `${HTML_PATH}${keyOf(posix.dirname(normal), token)}/${encoded}`;
}

function folderOf(path: string, key: string, token: string): string | undefined {
  for (let folder = posix.dirname(path); ; folder = posix.dirname(folder)) {
    if (sameInConstantTime(key, keyOf(folder, token))) return folder;
    if (posix.dirname(folder) === folder) return undefined;
  }
}

// The default list of Vite's server.fs.deny, as developers already rely on it to keep such files
// from a browser: https://vite.dev/config/server-options.html#server-fs-deny. In lower case, as
// Vite matches a name in any case.
const DENIED_BY_VITE = [
  "**/.env",
  "**/.env.*",
  "**/*.{crt,pem,key,p12,pfx,cer,der}",
  "**/.npmrc",
  "**/.yarnrc.yml",
  "**/.git{,/**}",
].map((pattern) => new Bun.Glob(pattern));

function isDeniedByVite(path: string): boolean {
  return DENIED_BY_VITE.some((glob) => glob.match(path.toLowerCase()));
}

function isHidden(path: string): boolean {
  return path.split("/").some((part) => part.startsWith("."));
}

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
  // Vite's list is matched from the repository's top, as a folder above it, such as one named .git,
  // makes no file secret. Hidden parts count only from the HTML file's folder, as the user who
  // opens an HTML file in a hidden folder, such as .vitepress/dist, means to see it with the files
  // beside it.
  const realTop = realpathSync(top);
  const realFolder = realpathSync(join(top, folder));
  const denied = [
    { file: path, inFolder: posix.relative(folder, path) },
    { file: posix.relative(realTop, real), inFolder: posix.relative(realFolder, real) },
  ].find(({ file, inFolder }) => isDeniedByVite(file) || isHidden(inFolder));
  if (denied !== undefined) {
    return refusal(403, `${denied.file} is a hidden or secret file, which no HTML file may load`);
  }
  const file = Bun.file(real);
  if (file.type !== HTML_TYPE) return new Response(file, { headers: HTML_HEADERS });
  const source = readFileSync(real, "utf-8");
  return new Response(markedHtml(source, pickerFor(source)), {
    headers: { ...HTML_HEADERS, "Content-Type": HTML_TYPE },
  });
}
