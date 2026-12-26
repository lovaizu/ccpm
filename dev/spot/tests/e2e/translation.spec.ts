import { readFileSync } from "node:fs";
import { join } from "node:path";
import { fromMarkdown } from "mdast-util-from-markdown";
import { toString } from "mdast-util-to-string";
import * as v from "valibot";
import replies from "../../video/replies.json" with { type: "json" };
import { TRANSLATION } from "./case";
import { expect, test } from "./harness";
import { openFile } from "./screens";

const PATH = "docs/design.md";

// Each block's text as the page shows it, without its Markdown's marks.
function shown(markdown: string): string[] {
  return fromMarkdown(markdown).children.flatMap((block) =>
    block.type === "code" ? [] : [toString(block)],
  );
}

const Parts = v.array(v.array(v.object({ text: v.string() })));

function english(): string[] {
  const passage = replies.translated.answers.find((each) => each.command === "passage");
  return v.parse(Parts, passage?.parts).flatMap((part) => part.flatMap((each) => shown(each.text)));
}

const isTranslationCommand = (command: string) => command === "passage" || command === "names";

test(TRANSLATION.title, async ({ page, spot }) => {
  const written = shown(readFileSync(join(spot.project, PATH), "utf-8"));
  const translated = english();
  const toggle = page.getByRole("button", { name: "Translate", exact: true });
  const file = page.locator("main");
  const sent = () => spot.commandsTaken().filter(isTranslationCommand).length;
  async function expectBlocks(texts: string[], others: string[]) {
    expect(texts.length).toBeGreaterThan(0);
    for (const text of texts) await expect(file).toContainText(text);
    for (const text of others) await expect(file).not.toContainText(text);
    return texts;
  }

  await spot.did("open the page", async () => {
    await page.goto(spot.url);
  });
  await spot.did("open docs/design.md", () => openFile(page, PATH));
  await spot.did("press Translate", () => toggle.click());
  await spot.then("each block shows in English", () => expectBlocks(translated, written));
  let commands = 0;
  await spot.did("turn Translate off", async () => {
    commands = sent();
    await toggle.click();
  });
  await spot.then("each block shows as written", () => expectBlocks(written, translated));
  await spot.did("turn Translate on again", () => toggle.click());
  await spot.then("each block shows in English with no new command sent", async () => {
    const texts = await expectBlocks(translated, written);
    // Once the server holds nothing more for the mod, as a command takes a pull to reach it.
    await page.waitForTimeout(1_000);
    expect(sent()).toBe(commands);
    return { texts, commands };
  });
});
