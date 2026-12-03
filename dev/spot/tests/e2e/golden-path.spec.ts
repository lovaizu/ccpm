// The golden path of spot, as its README's Walkthrough tells it, on spot's real server and page in
// Chromium, with the double of the mod replaying Claude Code's recorded replies.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { GOLDEN_PATH, PLACE } from "./case";
import { expect, shownStart, test } from "./harness";
import { replyOf } from "./recorded";

const [COMMENT, REPLY] = GOLDEN_PATH.messages;
const LINES = `lines ${PLACE.start}-${PLACE.end}`;

test(GOLDEN_PATH.title, async ({ page, spot }) => {
  const before = readFileSync(join(spot.project, PLACE.path), "utf-8").split("\n");
  const thread = page.getByRole("region", { name: `Thread on ${LINES}` });

  await spot.did("open the page", async () => {
    await page.goto(spot.url);
    // A mark that a reload of the page would take away.
    await page.evaluate(() => Object.assign(window, { spotE2eLoad: "first" }));
  });
  await spot.did("open README.md", () =>
    page.getByRole("treeitem", { name: new RegExp(`^${PLACE.path}`) }).click(),
  );
  await spot.did("show its source", () => page.getByRole("radio", { name: "Source" }).click());
  await spot.did("press line 5", () =>
    page.getByRole("button", { name: `Line ${PLACE.start}`, exact: true }).click(),
  );
  await spot.did("press line 9 with Shift", () =>
    page
      .getByRole("button", { name: `Line ${PLACE.end}`, exact: true })
      .click({ modifiers: ["Shift"] }),
  );
  await spot.did("write the comment and send it", async () => {
    const field = page.getByRole("textbox", { name: `Comment on ${LINES}` });
    await field.fill(COMMENT.params.comment);
    await field.press("Enter");
  });

  await spot.then("the comment's prompt names the file and the lines", async () => {
    const prompt = await spot.promptAt(0);
    expect(prompt).toMatch(new RegExp(`^A comment from spot on ${PLACE.path}, ${LINES} \\(`));
    return prompt;
  });
  await spot.then("the answer shows in the comment's thread", async () => {
    const shown = shownStart(replyOf(spot.recording, COMMENT.name).answer);
    await expect(thread).toContainText(shown);
    return shown;
  });

  await spot.did("write the reply and send it", async () => {
    const field = thread.getByRole("textbox", { name: `Reply on ${LINES}` });
    await field.fill(REPLY.params.comment);
    await field.press("Enter");
  });
  await spot.then("the reply's prompt names the same file and lines", async () => {
    const prompt = await spot.promptAt(1);
    expect(prompt).toMatch(new RegExp(`^A reply from spot on ${PLACE.path}, ${LINES} \\(`));
    return prompt;
  });
  await spot.then("the fixed file shows with no reload", async () => {
    const fixed = replyOf(spot.recording, REPLY.name).files[PLACE.path] ?? "";
    const added = fixed.split("\n").find((line) => line !== "" && !before.includes(line)) ?? "";
    expect(added).not.toBe("");
    await expect(page.getByText(added, { exact: true })).toBeVisible();
    const load = await page.evaluate(() => (window as { spotE2eLoad?: string }).spotE2eLoad);
    expect(load).toBe("first");
    return { added, load };
  });
  await spot.then("the reply's answer shows in the thread", async () => {
    const shown = shownStart(replyOf(spot.recording, REPLY.name).answer);
    await expect(thread).toContainText(shown);
    return shown;
  });

  await spot.did("press Resolve", () => thread.getByRole("button", { name: "Resolve" }).click());
  await spot.then("Resolve takes the thread off the page", async () => {
    await expect(thread).toHaveCount(0);
    // What the server keeps, as a reload shows it.
    await page.reload();
    await expect(page.getByRole("region", { name: /^Thread on / })).toHaveCount(0);
    return { threads: 0 };
  });
});
