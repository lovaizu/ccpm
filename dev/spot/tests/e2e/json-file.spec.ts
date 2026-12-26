import { JSON_FILE } from "./case";
import { expect, send, test } from "./harness";
import { openFile } from "./screens";

const [COMMENT] = JSON_FILE.messages;
const PATH = COMMENT.params.path;
const VALUE = "blank lines at the end of a file";

test(JSON_FILE.title, async ({ page, spot }) => {
  await spot.did("open the page", async () => {
    await page.goto(spot.url);
  });
  await spot.did("open docs/options.json", () => openFile(page, PATH));
  await spot.then("the file shows as headings and lists", async () => {
    await expect(page.getByRole("heading", { name: "trims" })).toBeVisible();
    const items = page.locator("main").getByRole("listitem");
    await expect(items).toHaveText(["spaces at the ends of lines", VALUE]);
    await expect(page.locator("main").getByRole("definition")).toHaveText(["tidy", "4"]);
    return { headings: ["trims"], items: await items.allTextContents() };
  });
  await spot.did("press a value in the list", () =>
    page.locator("main").getByText(VALUE, { exact: true }).click(),
  );
  await spot.did("write the comment and send it", () =>
    send(page.getByRole("textbox", { name: /^Comment on line 4/ }), COMMENT.params.comment),
  );
  await spot.then("the comment sent names the value's line and its JSON path", async () => {
    const { asked } = await spot.workAt(0);
    expect(asked).toContain(`${PATH}, line 4, the value at the JSON path trims[1]`);
    return asked;
  });
});
