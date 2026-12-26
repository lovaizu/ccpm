import type { Page } from "@playwright/test";
import { RETURN } from "./case";
import {
  exchangeOf,
  expect,
  expectDoing,
  expectStand,
  openReadmeSource,
  send,
  test,
} from "./harness";

const [COMMENT] = RETURN.messages;

test(RETURN.title, async ({ page, spot }) => {
  const threadOn = (shown: Page) =>
    shown.getByRole("region", { name: "Thread on line 7", exact: true });
  const lost = page.getByRole("status").filter({ hasText: "Disconnected" });
  const work = spot.workOf(COMMENT.name);
  const expectKept = async (shown: Page) => {
    const exchange = exchangeOf(threadOn(shown), 0);
    await expect(exchange).toContainText(COMMENT.params.comment);
    return expectDoing(exchange, work);
  };

  await openReadmeSource(page, spot);
  await spot.did("press line 7", () =>
    page.getByRole("button", { name: "Line 7", exact: true }).click(),
  );
  await spot.did("write the comment and send it", () =>
    send(page.getByRole("textbox", { name: "Comment on line 7" }), COMMENT.params.comment),
  );
  await spot.then("the comment shows Doing, with its worker's first word in its thread", () =>
    expectDoing(exchangeOf(threadOn(page), 0), work),
  );
  await spot.did("stop the server and start it on the same port", async () => {
    await spot.stopServer();
    await expect(lost).toBeVisible();
    return spot.startServer();
  });
  await spot.then(
    "the first page links again and shows the comment and the worker's message, still Doing",
    async () => {
      await expect(lost).toHaveCount(0);
      await expect(page.getByRole("status").filter({ hasText: "Connecting" })).toHaveCount(0);
      return expectKept(page);
    },
  );
  const second = await page.context().newPage();
  await spot.did("open the address in a new tab", async () => {
    await second.goto(spot.url);
  });
  await spot.then(
    "the new tab shows the same file as source with the comment and the worker's message, still Doing",
    async () => {
      await expect(second.getByRole("heading", { level: 2, name: "README.md" })).toBeVisible();
      await expect(second.getByRole("radio", { name: "Source" })).toBeChecked();
      await expect(threadOn(second)).toBeVisible();
      return expectKept(second);
    },
  );
  await spot.then("the work ends in the new tab, and shows Done", () =>
    expectStand(exchangeOf(threadOn(second), 0), "Done"),
  );
});
