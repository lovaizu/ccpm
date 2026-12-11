// The golden path of spot, as its README's Walkthrough tells it, on spot's real server and page in
// Chromium, with the double of the mod replaying the recorded work of spot's workers.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { GOLDEN_PATH, PLACE } from "./case";
import {
  exchangeOf,
  expectToItsWorker,
  expect,
  expectMessages,
  expectStand,
  loadOf,
  openReadme,
  test,
} from "./harness";
import { workOf } from "./recorded";

const [COMMENT, REPLY] = GOLDEN_PATH.messages;
const LINES = `lines ${PLACE.start}-${PLACE.end}`;

test(GOLDEN_PATH.title, async ({ page, spot }) => {
  const before = readFileSync(join(spot.project, PLACE.path), "utf-8").split("\n");
  const thread = page.getByRole("region", { name: `Thread on ${LINES}` });
  const comment = workOf(spot.recording, COMMENT.name);
  const reply = workOf(spot.recording, REPLY.name);

  await openReadme(page, spot);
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

  await spot.then(
    "the comment shows Doing, with its worker's first word in its thread",
    async () => {
      const [firstWord] = await expectMessages(exchangeOf(thread, 0), comment, 1);
      return { stand: await expectStand(exchangeOf(thread, 0), "Doing"), firstWord };
    },
  );
  await spot.then(
    "the comment's result shows in its thread, and the comment shows Done",
    async () => {
      const stand = await expectStand(exchangeOf(thread, 0), "Done");
      return { stand, messages: await expectMessages(exchangeOf(thread, 0), comment) };
    },
  );

  await spot.did("write the reply and send it", async () => {
    const field = thread.getByRole("textbox", { name: `Reply on ${LINES}` });
    await field.fill(REPLY.params.comment);
    await field.press("Enter");
  });
  await spot.then("the reply goes to the worker of its thread", () =>
    expectToItsWorker(spot, REPLY.name),
  );
  await spot.then(
    "the reply's first word and result show in the thread, and the reply shows Done",
    async () => {
      const stand = await expectStand(exchangeOf(thread, 1), "Done");
      return { stand, messages: await expectMessages(exchangeOf(thread, 1), reply) };
    },
  );
  await spot.then("the fixed file shows with no reload", async () => {
    const fixed = reply.steps.findLast((step) => "files" in step);
    const text = fixed !== undefined && "files" in fixed ? (fixed.files[PLACE.path] ?? "") : "";
    const added = text.split("\n").find((line) => line !== "" && !before.includes(line)) ?? "";
    expect(added).not.toBe("");
    await expect(page.getByText(added, { exact: true })).toBeVisible();
    const load = await loadOf(page);
    expect(load).toBe("first");
    return { added, load };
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
