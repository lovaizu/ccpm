import { QUESTION } from "./case";
import { exchangeOf, expect, expectDone, expectToItsWorker, send, test } from "./harness";

const [ASKED, REPLY] = QUESTION.messages;

test(QUESTION.title, async ({ page, spot }) => {
  const thread = page.getByRole("region", { name: "Thread on your question" });

  await spot.did("open the page", async () => {
    await page.goto(spot.url);
  });
  await spot.did("press Ask Claude Code", () =>
    page.getByRole("button", { name: "Ask Claude Code" }).click(),
  );
  await spot.did("write the question and send it", async () => {
    const field = page.getByRole("textbox", { name: "Ask Claude Code" });
    await field.fill(ASKED.params.comment);
    await expect(page.getByText("to send")).toBeVisible();
    await field.press("Enter");
  });

  await spot.then(
    "the question's first word and result show in its thread, and the question shows Done",
    () => expectDone(exchangeOf(thread, 0), spot.workOf(ASKED.name)),
  );

  await spot.did("write the reply and send it", () =>
    send(thread.getByRole("textbox", { name: "Reply on your question" }), REPLY.params.comment),
  );
  await spot.then("the reply goes to the worker of the question's thread", () =>
    expectToItsWorker(spot, REPLY.name),
  );
  await spot.then(
    "the reply's first word and result show in the question's thread, and the reply shows Done",
    () => expectDone(exchangeOf(thread, 1), spot.workOf(REPLY.name)),
  );

  await spot.did("press Clear comments and agree", async () => {
    await page.getByRole("button", { name: "Clear comments" }).click();
    await page.getByRole("alertdialog").getByRole("button", { name: "Clear comments" }).click();
  });
  await spot.then("Clear comments takes the thread off the page", async () => {
    const asked = page.getByText(ASKED.params.comment);
    await expect(asked).toHaveCount(0);
    await page.reload();
    await expect(page.getByRole("treeitem").first()).toBeVisible();
    await expect(asked).toHaveCount(0);
    return { threads: 0 };
  });
});
