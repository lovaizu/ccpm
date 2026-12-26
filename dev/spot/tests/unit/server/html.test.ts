import { beforeEach, expect, test } from "bun:test";
import { mkdirSync, symlinkSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { defaultTreeAdapter, parse, type DefaultTreeAdapterMap } from "parse5";
import { addressOf, htmlFileOf } from "../../../../../plugins/spot/server/html";
import { newFolder } from "../folders";

const TOKEN = "AAAAAAAAAAAAAAAAAAAAAA";
const OTHER_TOKEN = "BAAAAAAAAAAAAAAAAAAAAA";

let folder: string;
let top: string;
beforeEach(() => {
  folder = newFolder();
  top = join(folder, "repo");
  mkdirSync(join(top, "docs", "slides", "assets"), { recursive: true });
  mkdirSync(join(top, "docs", "images"), { recursive: true });
});

// The picker as a browser runs it, bundled with what it imports.
const built = await Bun.build({
  entrypoints: [join(import.meta.dir, "../../../../../plugins/spot/server/picker.ts")],
  target: "browser",
  format: "iife",
  minify: true,
});
const PICKER = (await Promise.all(built.outputs.map((output) => output.text()))).join("");

const HEADERS = {
  "access-control-allow-origin": "*",
  "cache-control": "no-store",
  "content-security-policy":
    "sandbox allow-scripts allow-forms allow-modals allow-popups allow-popups-to-escape-sandbox allow-downloads; frame-ancestors 'self'",
  "referrer-policy": "no-referrer",
  "x-content-type-options": "nosniff",
};

async function answerOf(response: Response) {
  return {
    status: response.status,
    headers: Object.fromEntries(response.headers),
    text: await response.text(),
  };
}

function beside(html: string, file: string, token = TOKEN): string {
  return new URL(file, `http://spot${addressOf(html, token)}`).pathname;
}

test("Given an HTML file whose name has a space, when the page asks for its address, then it gets the HTML path, a key of 22 URL-safe characters, and the file's path with each part encoded", () => {
  expect(addressOf("docs/slides/a b.html", TOKEN)).toMatch(
    /^\/html\/[A-Za-z0-9_-]{22}\/docs\/slides\/a%20b\.html$/,
  );
});

test("Given two HTML files of one folder, when the page asks for their addresses, then both carry the same key", () => {
  const key = (path: string) => addressOf(path, TOKEN).split("/")[2];
  expect(key("docs/slides/a.html")).toBe(key("docs/slides/b.html"));
});

test("Given HTML files of two folders, when the page asks for their addresses, then each carries a key of its own", () => {
  const key = (path: string) => addressOf(path, TOKEN).split("/")[2];
  expect(key("docs/slides/a.html")).not.toBe(key("docs/a.html"));
});

test("Given one HTML file, when servers of two tokens give its address, then each carries a key of its own", () => {
  expect(addressOf("docs/a.html", TOKEN)).not.toBe(addressOf("docs/a.html", OTHER_TOKEN));
});

test("Given an HTML file, when the browser asks for it at its address, then it gets the file as text/html with headers that sandbox it, the picker first carrying the source, and each start tag marked", async () => {
  writeFileSync(join(top, "docs", "slides", "a b.html"), "<h1>Deck</h1>");
  const address = addressOf("docs/slides/a b.html", TOKEN);
  expect(await answerOf(htmlFileOf(address, top, TOKEN))).toEqual({
    status: 200,
    headers: { ...HEADERS, "content-type": "text/html;charset=utf-8" },
    text: `<script data-spot-shown="<h1>Deck</h1>">${PICKER}</script><h1 data-spot-at="1:1">Deck</h1>`,
  });
});

function firstElementIn(
  parent: DefaultTreeAdapterMap["parentNode"],
): DefaultTreeAdapterMap["element"] {
  const [first] = parent.childNodes;
  if (first === undefined || !defaultTreeAdapter.isElementNode(first))
    throw new Error("the page's first node isn't an element");
  return first;
}

test("Given an HTML file whose source holds quotes, an ampersand and CR LF, when the browser reads the picker's element, then it reads the source as it is", async () => {
  const source = '<p title="a">Q&amp;A\r\n&quot;b\' &</p>\r\n';
  writeFileSync(join(top, "docs", "a.html"), source);
  const page = parse(
    (await answerOf(htmlFileOf(addressOf("docs/a.html", TOKEN), top, TOKEN))).text,
  );
  const picker = firstElementIn(firstElementIn(firstElementIn(page)));
  expect(picker.attrs).toEqual([{ name: "data-spot-shown", value: source }]);
});

test("Given a stylesheet in a folder under the HTML file's, when the HTML file asks for it by a relative address, then it gets it as text/css", async () => {
  writeFileSync(join(top, "docs", "slides", "assets", "deck.css"), "h1 {}");
  const address = beside("docs/slides/deck.html", "assets/deck.css");
  expect(await answerOf(htmlFileOf(address, top, TOKEN))).toEqual({
    status: 200,
    headers: { ...HEADERS, "content-type": "text/css;charset=utf-8" },
    text: "h1 {}",
  });
});

test("Given an HTML file at the repository's top, when it asks for a file in a folder of the repository, then it gets it", async () => {
  writeFileSync(join(top, "docs", "images", "logo.svg"), "<svg/>");
  const address = beside("index.html", "docs/images/logo.svg");
  expect((await answerOf(htmlFileOf(address, top, TOKEN))).text).toBe("<svg/>");
});

test("Given an image in a folder beside the HTML file's, when the HTML file asks for it through .., then it is refused with 403, naming the path", async () => {
  writeFileSync(join(top, "docs", "images", "logo.png"), "png");
  const address = beside("docs/slides/deck.html", "../images/logo.png");
  expect(await answerOf(htmlFileOf(address, top, TOKEN))).toEqual({
    status: 403,
    headers: {},
    text: "spot: docs/images/logo.png lies outside the folder of the HTML file that asks for it",
  });
});

test("Given the address of an HTML file that another token made, when the browser asks for it, then it is refused with 403", async () => {
  writeFileSync(join(top, "docs", "a.html"), "<p>a</p>");
  const address = addressOf("docs/a.html", OTHER_TOKEN);
  expect(await answerOf(htmlFileOf(address, top, TOKEN))).toEqual({
    status: 403,
    headers: {},
    text: "spot: docs/a.html lies outside the folder of the HTML file that asks for it",
  });
});

test("Given a link in the HTML file's folder to a file elsewhere in the repository, when the HTML file asks for it, then it is refused with 403, naming the folder", async () => {
  writeFileSync(join(top, "secret.txt"), "secret");
  symlinkSync(join(top, "secret.txt"), join(top, "docs", "slides", "secret.txt"));
  const address = beside("docs/slides/deck.html", "secret.txt");
  expect(await answerOf(htmlFileOf(address, top, TOKEN))).toEqual({
    status: 403,
    headers: {},
    text: `spot: secret.txt lies outside ${join(top, "docs", "slides")}`,
  });
});

function denied(file: string) {
  return {
    status: 403,
    headers: {},
    text: `spot: ${file} is a hidden or secret file, which no HTML file may load`,
  };
}

test.each([
  ".notes.txt",
  ".github/logo.svg",
  "server.crt",
  "server.pem",
  "server.key",
  "server.p12",
  "server.pfx",
  "server.cer",
  "server.der",
  "SERVER.PEM",
])(
  "Given the hidden or secret file %s in the HTML file's folder, when the HTML file asks for it, then it is refused with 403, saying why",
  async (file) => {
    const path = join(top, "docs", "slides", file);
    mkdirSync(dirname(path), { recursive: true });
    writeFileSync(path, "secret");
    const address = beside("docs/slides/deck.html", file);
    expect(await answerOf(htmlFileOf(address, top, TOKEN))).toEqual(denied(`docs/slides/${file}`));
  },
);

test.each([
  { link: "data.txt", target: ".notes.txt", refused: ".notes.txt" },
  { link: "server.key", target: "data.txt", refused: "server.key" },
])(
  "Given a link $link to $target in the HTML file's folder, when the HTML file asks for the link, then it is refused with 403, naming the hidden or secret one",
  async ({ link, target, refused }) => {
    writeFileSync(join(top, "docs", "slides", target), "secret");
    symlinkSync(target, join(top, "docs", "slides", link));
    const address = beside("docs/slides/deck.html", link);
    expect(await answerOf(htmlFileOf(address, top, TOKEN))).toEqual(
      denied(`docs/slides/${refused}`),
    );
  },
);

test("Given an HTML file in a hidden folder, when it asks for the file beside it, then it gets it", async () => {
  mkdirSync(join(top, ".vitepress", "dist"), { recursive: true });
  writeFileSync(join(top, ".vitepress", "dist", "site.css"), "h1 {}");
  const address = beside(".vitepress/dist/index.html", "site.css");
  expect(await answerOf(htmlFileOf(address, top, TOKEN))).toEqual({
    status: 200,
    headers: { ...HEADERS, "content-type": "text/css;charset=utf-8" },
    text: "h1 {}",
  });
});

test("Given an HTML file in .git, when it asks for the file beside it, then it is refused with 403, as Vite's list holds all of .git", async () => {
  mkdirSync(join(top, ".git"));
  writeFileSync(join(top, ".git", "config"), "secret");
  const address = beside(".git/index.html", "config");
  expect(await answerOf(htmlFileOf(address, top, TOKEN))).toEqual(denied(".git/config"));
});

test("Given the address of a file above the repository, when the browser asks for it, then it is refused with 403, naming the repository", async () => {
  writeFileSync(join(folder, "out.html"), "out");
  expect(await answerOf(htmlFileOf(addressOf("../out.html", TOKEN), top, TOKEN))).toEqual({
    status: 403,
    headers: {},
    text: `spot: ../out.html lies outside ${top}`,
  });
});

test("Given no such file in the HTML file's folder, when the HTML file asks for it, then it is refused with 404, naming the path", async () => {
  const address = beside("docs/slides/deck.html", "none.js");
  expect(await answerOf(htmlFileOf(address, top, TOKEN))).toEqual({
    status: 404,
    headers: {},
    text: `spot: docs/slides/none.js is no file of ${top}`,
  });
});

test("Given a folder under the HTML file's, when the HTML file asks for it, then it is refused with 404, saying it's a folder", async () => {
  const address = beside("docs/slides/deck.html", "assets");
  expect(await answerOf(htmlFileOf(address, top, TOKEN))).toEqual({
    status: 404,
    headers: {},
    text: "spot: docs/slides/assets is a folder, not a file",
  });
});

test("Given an address that isn't URL-encoded, when the browser asks for it, then it is refused with 400, naming the address", async () => {
  const address = beside("docs/deck.html", "%E0%A4%A.css");
  expect(await answerOf(htmlFileOf(address, top, TOKEN))).toEqual({
    status: 400,
    headers: {},
    text: `spot: the address ${address} isn't URL-encoded`,
  });
});

test("Given a path through a file as if it were a folder, when the HTML file asks for it, then the error of the read passes as it is", () => {
  writeFileSync(join(top, "docs", "slides", "deck.html"), "");
  const address = beside("docs/slides/deck.html", "deck.html/a.css");
  expect(() => htmlFileOf(address, top, TOKEN)).toThrow(
    `ENOTDIR: not a directory, lstat '${top}/docs/slides/deck.html/a.css'`,
  );
});
