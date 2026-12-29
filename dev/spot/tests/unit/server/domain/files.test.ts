import { beforeEach, expect, test } from "bun:test";
import { mkdirSync, symlinkSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { defaultTreeAdapter, parse, type DefaultTreeAdapterMap } from "parse5";
import { filesIn } from "../../../../../../plugins/spot/server/domain/files";
import { fileSystemIn } from "../../../../../../plugins/spot/server/infra/fileSystem";
import { gitIn } from "../../../../../../plugins/spot/server/infra/git";
import { GIT_ENV, git, newFolder, newRepository } from "../../folders";
import { answerOf } from "../answerOf";
import { useEnv, useOwnGit } from "../env";

useOwnGit();

const built = await Bun.build({
  entrypoints: [join(import.meta.dir, "../../../../../../plugins/spot/server/picker.ts")],
  target: "browser",
  format: "iife",
  minify: true,
});
const PICKER = (await Promise.all(built.outputs.map((output) => output.text()))).join("");

let top: string;
beforeEach(() => {
  top = newRepository();
  mkdirSync(join(top, "docs", "slides", "assets"), { recursive: true });
  mkdirSync(join(top, "docs", "images"), { recursive: true });
});

function files() {
  return filesIn(gitIn(top), fileSystemIn(top));
}

function write(path: string, text: string): void {
  mkdirSync(dirname(join(top, path)), { recursive: true });
  writeFileSync(join(top, path), text);
}

async function text(body: Blob | Uint8Array<ArrayBuffer>) {
  const bytes = await new Response(body).arrayBuffer();
  return new TextDecoder("utf-8", { ignoreBOM: true }).decode(bytes);
}

async function shown(path: string, folder: string) {
  const answer = await answerOf(files().shownFile(path, folder));
  return "body" in answer ? { type: answer.type, text: await text(answer.body) } : answer;
}

const linesOf = (path: string) => answerOf(files().lines(path));

test("Given files held, files not yet added, an ignored file, and the session in a folder of the repository, when the tree is asked, then it gives each file but the ignored one by its path from the top, once each, in order", async () => {
  write("b.md", "");
  write("docs/a b.md", "");
  write(".gitignore", "ignored.log\n");
  write("ignored.log", "");
  git(top, "add", "b.md", ".gitignore");
  write("a.md", "");
  const tree = filesIn(gitIn(join(top, "docs")), fileSystemIn(top)).tree();
  expect(await tree).toEqual({ paths: [".gitignore", "a.md", "b.md", "docs/a b.md"] });
});

test("Given a file in conflict, which the index holds once for each side, when the tree is asked, then it gives the file once", async () => {
  write("a.md", "base\n");
  git(top, "add", "a.md");
  git(top, "commit", "-q", "-m", "base");
  git(top, "checkout", "-q", "-b", "other");
  write("a.md", "other\n");
  git(top, "commit", "-q", "-am", "other");
  git(top, "checkout", "-q", "-");
  write("a.md", "mine\n");
  git(top, "commit", "-q", "-am", "mine");
  Bun.spawnSync(["git", "merge", "-q", "other"], { cwd: top, env: GIT_ENV });
  expect(await files().tree()).toEqual({ paths: ["a.md"] });
});

test("Given a folder in no repository, when the tree is asked, then it is refused as failed, naming the folder and giving git's words", async () => {
  const folder = newFolder();
  useEnv({ GIT_CEILING_DIRECTORIES: folder });
  const tree = filesIn(gitIn(folder), fileSystemIn(folder)).tree();
  expect(await answerOf(tree)).toEqual({
    why: "failed",
    message: `git can't list the files of ${folder}: fatal: not a git repository (or any of the parent directories): .git`,
  });
});

test.each([
  ["whose lines end in LF and CRLF", "one\r\ntwo\n\nfour\n", ["one", "two", "", "four"]],
  ["whose last line has no ending", "one\ntwo", ["one", "two"]],
  ["that is empty", "", []],
  ["whose first NUL comes after 8000 bytes", `${"a".repeat(8000)}\0`, [`${"a".repeat(8000)}\0`]],
])(
  "Given a file %s, when its lines are asked, then it gives each line without its ending",
  async (_what, source, lines) => {
    write("a.txt", source);
    expect(await linesOf("a.txt")).toEqual({ lines });
  },
);

test("Given a file of 1 MiB, when its lines are asked, then it gives its line", async () => {
  write("a.txt", "a".repeat(1024 * 1024));
  expect(await linesOf("a.txt")).toEqual({ lines: ["a".repeat(1024 * 1024)] });
});

test("Given a file of 1 MiB and a byte, when its lines are asked, then it is refused as unfit, naming its size and the most", async () => {
  write("a.txt", "a".repeat(1024 * 1024 + 1));
  expect(await linesOf("a.txt")).toEqual({
    why: "unfit",
    message: "a.txt holds 1048577 bytes; spot shows files of at most 1048576",
  });
});

test("Given a file with a NUL among its first 8000 bytes, when its lines are asked, then it is refused as unfit, naming a binary file", async () => {
  write("a.bin", `${"a".repeat(7999)}\0`);
  expect(await linesOf("a.bin")).toEqual({
    why: "unfit",
    message: "a.bin is a binary file; spot shows text files only",
  });
});

const PATH = '"path" must be the path of a file from the repository\'s top, such as "README.md"';

test.each(["", "/etc/passwd"])(
  "Given the path %j, when its lines are asked, then it is refused as wrong, naming the path's form",
  async (path) => {
    expect(await linesOf(path)).toEqual({ why: "wrong", message: `${PATH}, not "${path}"` });
  },
);

test("Given no file at the path, when its lines are asked, then it is refused as missing, naming the path and the repository", async () => {
  expect(await linesOf("none.md")).toEqual({
    why: "missing",
    message: `none.md is no file of ${top}`,
  });
});

test("Given a folder at the path, when its lines are asked, then it is refused as missing, saying it's a folder", async () => {
  expect(await linesOf("docs")).toEqual({
    why: "missing",
    message: "docs is a folder, not a file",
  });
});

test.each(["link", "../secret"])(
  "Given %s, which leads outside the repository, when its lines are asked, then it is refused as outside",
  async (path) => {
    writeFileSync(join(top, "..", "secret"), "s");
    symlinkSync(join(top, "..", "secret"), join(top, "link"));
    expect(await linesOf(path)).toEqual({ why: "outside", message: `${path} lies outside ${top}` });
  },
);

test("Given a path through a file as if it were a folder, when its lines are asked, then the error of the read passes as it is", async () => {
  write("a.md", "");
  const answer: unknown = await linesOf("a.md/b").catch(String);
  expect(answer).toContain("ENOTDIR");
});

test.each([
  ["a b.svg", "image/svg+xml"],
  ["A.PNG", "image/png"],
  ["a.jpg", "image/jpeg"],
  ["a.jpeg", "image/jpeg"],
  ["a.gif", "image/gif"],
  ["a.webp", "image/webp"],
])("Given the image %s, when it's asked, then it gives its bytes as %s", async (name, type) => {
  write(`images/${name}`, "x");
  const image = await files().image(`images/${name}`);
  expect([await text(image.body), image.type]).toEqual(["x", type]);
});

test("Given a file of another kind, when it's asked as an image, then it is refused as unfit, naming the kinds", async () => {
  write("a.txt", "text");
  expect(await answerOf(files().image("a.txt"))).toEqual({
    why: "unfit",
    message: "a.txt is no SVG, PNG, JPEG, GIF or WebP file, by its name's ending",
  });
});

test.each([
  ["none.gif", "missing", (at: string) => `none.gif is no file of ${at}`],
  ["../out.webp", "outside", (at: string) => `../out.webp lies outside ${at}`],
])(
  "Given the image %s, which is no file of the repository, when it's asked, then it is refused as %s",
  async (path, why, message) => {
    writeFileSync(join(top, "..", "out.webp"), "webp");
    expect(await answerOf(files().image(path))).toEqual({ why, message: message(top) });
  },
);

const HTML = "text/html;charset=utf-8";
const CSS = "text/css;charset=utf-8";

test("Given an HTML file, when it's shown, then it gives it as text/html, the picker first carrying the source, and each start tag marked", async () => {
  write("docs/slides/a b.html", "<h1>Deck</h1>");
  expect(await shown("docs/slides/a b.html", "docs/slides")).toEqual({
    type: HTML,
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
  write("docs/a.html", source);
  const page = parse(await text((await files().shownFile("docs/a.html", "docs")).body));
  const picker = firstElementIn(firstElementIn(firstElementIn(page)));
  expect(picker.attrs).toEqual([{ name: "data-spot-shown", value: source }]);
});

test("Given a stylesheet in a folder under the HTML file's, when it's shown, then it gives it as text/css", async () => {
  write("docs/slides/assets/deck.css", "h1 {}");
  expect(await shown("docs/slides/assets/deck.css", "docs/slides")).toEqual({
    type: CSS,
    text: "h1 {}",
  });
});

test("Given the repository's top as the HTML file's folder, when a file in a folder is shown, then it gives it", async () => {
  write("docs/images/logo.svg", "<svg/>");
  expect(await shown("docs/images/logo.svg", ".")).toEqual({
    type: "image/svg+xml",
    text: "<svg/>",
  });
});

test("Given a link in the HTML file's folder to a file elsewhere in the repository, when it's shown, then it is refused as outside the folder, as a browser long kept a local HTML file to its own folder", async () => {
  write("secret.txt", "secret");
  symlinkSync(join(top, "secret.txt"), join(top, "docs", "slides", "secret.txt"));
  expect(await shown("docs/slides/secret.txt", "docs/slides")).toEqual({
    why: "outside",
    message: `secret.txt lies outside ${join(top, "docs", "slides")}`,
  });
});

const denied = (file: string) => ({
  why: "outside",
  message: `${file} is a hidden or secret file, which no HTML file may load`,
});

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
  "Given the hidden or secret file %s in the HTML file's folder, when it's shown, then it is refused as outside, saying why, in any case of its name, by the list of Vite that developers already rely on",
  async (file) => {
    write(`docs/slides/${file}`, "secret");
    expect(await shown(`docs/slides/${file}`, "docs/slides")).toEqual(
      denied(`docs/slides/${file}`),
    );
  },
);

test.each([
  { link: "data.txt", target: ".notes.txt", refused: ".notes.txt" },
  { link: "server.key", target: "data.txt", refused: "server.key" },
])(
  "Given a link $link to $target in the HTML file's folder, when the link is shown, then it is refused, naming the hidden or secret one",
  async ({ link, target, refused }) => {
    write(`docs/slides/${target}`, "secret");
    symlinkSync(target, join(top, "docs", "slides", link));
    expect(await shown(`docs/slides/${link}`, "docs/slides")).toEqual(
      denied(`docs/slides/${refused}`),
    );
  },
);

test("Given an HTML file in a hidden folder, when the file beside it is shown, then it gives it, as the user who opens it means to see it with the files beside it", async () => {
  write(".vitepress/dist/site.css", "h1 {}");
  expect(await shown(".vitepress/dist/site.css", ".vitepress/dist")).toEqual({
    type: CSS,
    text: "h1 {}",
  });
});

test("Given an HTML file in .git, when the file beside it is shown, then it is refused, as Vite's list holds all of .git", async () => {
  write(".git/index.html", "");
  expect(await shown(".git/config", ".git")).toEqual(denied(".git/config"));
});

test("Given a file above the repository, when it's shown, then it is refused as outside, naming the repository", async () => {
  writeFileSync(join(top, "..", "out.html"), "out");
  expect(await shown("../out.html", "..")).toEqual({
    why: "outside",
    message: `../out.html lies outside ${top}`,
  });
});

test.each([
  [
    "no such file",
    "docs/slides/none.js",
    (at: string) => `docs/slides/none.js is no file of ${at}`,
  ],
  ["a folder", "docs/slides/assets", () => "docs/slides/assets is a folder, not a file"],
])(
  "Given %s at the path, when it's shown, then it is refused as missing",
  async (_what, path, message) => {
    expect(await shown(path, "docs/slides")).toEqual({ why: "missing", message: message(top) });
  },
);
