import { markChanged, shownPage } from "../../rig";
import { asked, reply, replyLate, settle } from "../../browser";
import { expect, test } from "bun:test";
import { createComponent } from "@solidjs/web";
import { flush } from "solid-js";
import FileImage from "../../../../../src/elements/images/FileImage";
import { mountRoute } from "../../mount";

const imagesAsked = () => asked.filter(({ path }) => path.startsWith("/api/images/")).length;

async function show(): Promise<HTMLElement> {
  const { shown } = await mountRoute("/", () =>
    createComponent(FileImage, {
      path: "docs/a.svg",
      alt: "A diagram",
      title: undefined,
      read: shownPage().reads.image,
    }),
  );
  return shown;
}

async function changed(path: string): Promise<void> {
  markChanged(path);
  flush();
  await settle();
  flush();
}

function sourceIn(shown: HTMLElement): string | undefined {
  return shown.querySelector("img")?.getAttribute("src") ?? undefined;
}

test("Given an SVG of the repository, when its image shows, then it shows the server's image at an address of the browser's own, with its text", async () => {
  reply("GET /api/images, an SVG");
  const shown = await show();
  const image = shown.querySelector("img");
  expect([image?.getAttribute("src")?.startsWith("blob:"), image?.alt, imagesAsked()]).toEqual([
    true,
    "A diagram",
    1,
  ]);
});

test("Given an image shown, when the server tells a change to it, then the page shows the image read again", async () => {
  reply("GET /api/images, an SVG");
  const shown = await show();
  const before = sourceIn(shown);
  reply("GET /api/images, an SVG");
  await changed("docs/a.svg");
  const after = sourceIn(shown);
  expect([after?.startsWith("blob:"), after === before, imagesAsked()]).toEqual([true, false, 2]);
});

test("Given an image read again after a change, when its new image is still to come, then the image shown before stays", async () => {
  reply("GET /api/images, an SVG");
  const shown = await show();
  const before = sourceIn(shown);
  const come = replyLate("GET /api/images, an SVG");
  await changed("docs/a.svg");
  const meanwhile = sourceIn(shown);
  come();
  await settle();
  flush();
  expect([meanwhile === before, sourceIn(shown) === before]).toEqual([true, false]);
});

test("Given an image shown, when the server tells a change to another file, then the page asks for nothing", async () => {
  reply("GET /api/images, an SVG");
  await show();
  await changed("docs/b.svg");
  expect(imagesAsked()).toBe(1);
});

test("Given no such image, when it shows, then its text shows with why it can't", async () => {
  reply("GET /api/images, missing");
  const shown = await show();
  expect([shown.querySelector("img"), shown.textContent]).toEqual([
    null,
    "A diagram Image not shown: no such file in the repository",
  ]);
});

test("Given an image the browser can't read, when it fails to load, then its text shows with why it can't", async () => {
  reply("GET /api/images, an SVG");
  const shown = await show();
  shown.querySelector("img")?.dispatchEvent(new Event("error"));
  flush();
  expect([shown.querySelector("img"), shown.textContent]).toEqual([
    null,
    "A diagram Image not shown: the file isn't a readable image",
  ]);
});
