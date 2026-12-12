import { readFileSync } from "node:fs";
import { join } from "node:path";
import { GOLDEN_PATH, PLACE } from "./case";
import {
  addedLineOf,
  exchangeOf,
  expect,
  expectDoing,
  expectDone,
  expectNoReload,
  expectToItsWorker,
  openReadme,
  send,
  test,
} from "./harness";

const [COMMENT, REPLY] = GOLDEN_PATH.messages;
const LINES = `lines ${PLACE.start}-${PLACE.end}`;

test(GOLDEN_PATH.title, async ({ page, spot }) => {
  const before = readFileSync(join(spot.project, PLACE.path), "utf-8").split("\n");
  const thread = page.getByRole("region", { name: `Thread on ${LINES}` });
  const comment = spot.workOf(COMMENT.name);
  const reply = spot.workOf(REPLY.name);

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
  await spot.did("write the comment and send it", () =>
    send(page.getByRole("textbox", { name: `Comment on ${LINES}` }), COMMENT.params.comment),
  );

  await spot.then("the comment shows Doing, with its worker's first word in its thread", () =>
    expectDoing(exchangeOf(thread, 0), comment),
  );
  await spot.then("the comment's result shows in its thread, and the comment shows Done", () =>
    expectDone(exchangeOf(thread, 0), comment),
  );

  await spot.did("write the reply and send it", () =>
    send(thread.getByRole("textbox", { name: `Reply on ${LINES}` }), REPLY.params.comment),
  );
  await spot.then("the reply goes to the worker of its thread", () =>
    expectToItsWorker(spot, REPLY.name),
  );
  await spot.then(
    "the reply's first word and result show in the thread, and the reply shows Done",
    () => expectDone(exchangeOf(thread, 1), reply),
  );
  await spot.then("the fixed file shows with no reload", async () => {
    const added = addedLineOf(reply, PLACE.path, before);
    await expect(page.getByText(added, { exact: true })).toBeVisible();
    return { added, load: await expectNoReload(page) };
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
