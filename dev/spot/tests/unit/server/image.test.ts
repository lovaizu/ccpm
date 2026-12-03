import { beforeEach, expect, test } from "bun:test";
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { imageOf } from "../../../../../plugins/spot/server/image";
import { newFolder } from "../folders";

let folder: string;
let top: string;
beforeEach(() => {
  folder = newFolder();
  top = join(folder, "repo");
  mkdirSync(join(top, "images"), { recursive: true });
});

const HEADERS = {
  "cache-control": "no-store",
  "content-security-policy": "default-src 'none'; style-src 'unsafe-inline'; sandbox",
  "x-content-type-options": "nosniff",
};

async function answerOf(response: Response) {
  return {
    status: response.status,
    headers: Object.fromEntries(response.headers),
    text: await response.text(),
  };
}

test("Given an SVG of the repository whose name has a space, when the page asks for it URL-encoded, then it gets the file as image/svg+xml with headers that run and load nothing", async () => {
  writeFileSync(join(top, "images", "a b.svg"), "<svg/>");
  expect(await answerOf(imageOf("/api/images/images/a%20b.svg", top))).toEqual({
    status: 200,
    headers: { ...HEADERS, "content-type": "image/svg+xml" },
    text: "<svg/>",
  });
});

test("Given a PNG named in capitals, when the page asks for it, then it gets it as image/png", async () => {
  writeFileSync(join(top, "A.PNG"), "png");
  expect(await answerOf(imageOf("/api/images/A.PNG", top))).toEqual({
    status: 200,
    headers: { ...HEADERS, "content-type": "image/png" },
    text: "png",
  });
});

test("Given a .jpeg file, when the page asks for it, then it gets it as image/jpeg", async () => {
  writeFileSync(join(top, "a.jpeg"), "jpeg");
  expect(await answerOf(imageOf("/api/images/a.jpeg", top))).toEqual({
    status: 200,
    headers: { ...HEADERS, "content-type": "image/jpeg" },
    text: "jpeg",
  });
});

test("Given a path that isn't URL-encoded, when the page asks for it, then it is refused with 400, naming the path", async () => {
  expect(await answerOf(imageOf("/api/images/%E0%A4%A.png", top))).toEqual({
    status: 400,
    headers: {},
    text: "spot: the image's path /api/images/%E0%A4%A.png isn't URL-encoded",
  });
});

test("Given a file of another kind, when the page asks for it as an image, then it is refused with 415, naming the kinds", async () => {
  writeFileSync(join(top, "a.txt"), "text");
  expect(await answerOf(imageOf("/api/images/a.txt", top))).toEqual({
    status: 415,
    headers: {},
    text: "spot: a.txt is no SVG, PNG, JPEG, GIF or WebP file, by its name's ending",
  });
});

test("Given no such image, when the page asks for it, then it is refused with 404, naming the path", async () => {
  expect(await answerOf(imageOf("/api/images/none.gif", top))).toEqual({
    status: 404,
    headers: {},
    text: `spot: none.gif is no file of ${top}`,
  });
});

test("Given an image outside the repository, when the page asks for it by .., then it is refused with 403", async () => {
  writeFileSync(join(folder, "out.webp"), "webp");
  expect(await answerOf(imageOf("/api/images/..%2Fout.webp", top))).toEqual({
    status: 403,
    headers: {},
    text: `spot: ../out.webp lies outside ${top}`,
  });
});

test("Given a path through a file as if it were a folder, when the page asks for it, then the error of the read passes as it is", () => {
  writeFileSync(join(top, "a.md"), "");
  expect(() => imageOf("/api/images/a.md/b.png", top)).toThrow(
    `ENOTDIR: not a directory, lstat '${top}/a.md/b.png'`,
  );
});
