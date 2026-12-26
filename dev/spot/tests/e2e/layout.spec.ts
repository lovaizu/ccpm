import { LAYOUT } from "./case";
import { expect, test } from "./harness";
import { layoutFaultsOf, measuredOf, MIN_TEXT_PX } from "./layout";
import { openThreads, SCREENS } from "./screens";

test(LAYOUT.title, async ({ page, spot }) => {
  await spot.did("open the page", async () => {
    await page.goto(spot.url);
  });
  await spot.did("open a thread on each screen", () => openThreads(page));
  for (const screen of SCREENS) {
    await spot.then(`at 1280 pixels, ${screen.name} holds its layout`, async () => {
      await screen.open(page);
      const measured = await measuredOf(page, screen);
      const minTextPx = screen.textOf === undefined ? undefined : MIN_TEXT_PX;
      expect(layoutFaultsOf(measured, minTextPx)).toEqual([]);
      return { cards: measured.cards.length, textWidthPx: measured.textWidthPx };
    });
  }
});
