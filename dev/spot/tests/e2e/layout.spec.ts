import type { Page } from "@playwright/test";
import { isHeldWithListShown, LAYOUT } from "./case";
import { expect, test } from "./harness";
import { layoutFaultsOf, measuredOf, MIN_TEXT_PX } from "./layout";
import { openThreads, SCREENS, type Screen } from "./screens";

const NARROW_PX = 900;

async function expectLayout(page: Page, screen: Screen, minTextPx?: number) {
  const text = screen.textOf?.(page);
  const measured = await measuredOf(page, text);
  const held = text === undefined ? undefined : minTextPx;
  expect(layoutFaultsOf(measured, held)).toEqual([]);
  return { cards: measured.cards.length, textWidthPx: measured.textWidthPx };
}

test(LAYOUT.title, async ({ page, spot }) => {
  await spot.did("open the page", async () => {
    await page.goto(spot.url);
  });
  await spot.did("open a thread on each screen", () => openThreads(page));
  for (const screen of SCREENS) {
    await spot.then(`at 1280 pixels, ${screen.name} holds its layout`, async () => {
      await screen.open(page);
      return expectLayout(page, screen, MIN_TEXT_PX);
    });
  }
  // Anew, as a user who opens the page in a narrow window meets it: a resize keeps the panes'
  // shares of the row.
  await spot.did("load the page anew at 900 pixels", async () => {
    await page.setViewportSize({ width: NARROW_PX, height: page.viewportSize()?.height ?? 720 });
    await page.reload();
    // The page opens the last screen's file again, which the next screen may close.
    await expect(page.getByRole("button", { name: "Close file" })).toBeVisible();
  });
  for (const screen of SCREENS) {
    const { name } = screen;
    if (isHeldWithListShown(name)) {
      await spot.then(`at 900 pixels, ${name} holds its layout`, async () => {
        await screen.open(page);
        // The narrow window's text is held to its width with the file list hidden alone, as its
        // button answers the narrow window.
        return expectLayout(page, screen);
      });
    }
    await spot.then(
      `at 900 pixels with the file list hidden, ${name} holds its layout`,
      async () => {
        // Opened while the list shows, as the list is where a file is picked.
        await screen.open(page);
        await page.getByRole("button", { name: "Hide file list" }).click();
        const saw = await expectLayout(page, screen, MIN_TEXT_PX);
        await page.getByRole("button", { name: "Show file list" }).click();
        return saw;
      },
    );
  }
});
