import { expect, test } from "bun:test";
import { untilStale, whyOf } from "../../../../src/elements/settled";

test("Given an Error and a string thrown, when why each happened is asked, then the Error's message and the string", () => {
  expect([whyOf(new Error("broke")), whyOf("text")]).toEqual(["broke", "text"]);
});

test("Given work still current, when it gives its value, then it is shown", async () => {
  const shown: unknown[] = [];
  untilStale(
    Promise.resolve(1),
    (value) => shown.push(value),
    (why) => shown.push(why),
  );
  await Bun.sleep(0);
  expect(shown).toEqual([1]);
});

test("Given work still current, when it fails, then why is shown", async () => {
  const shown: unknown[] = [];
  untilStale(
    Promise.reject(new Error("broke")),
    (value) => shown.push(value),
    (why) => shown.push(why),
  );
  await Bun.sleep(0);
  expect(shown).toEqual(["broke"]);
});

test("Given work gone stale, when it gives its value or fails, then nothing is shown", async () => {
  const shown: unknown[] = [];
  untilStale(
    Promise.resolve(1),
    (value) => shown.push(value),
    (why) => shown.push(why),
  )();
  untilStale(
    Promise.reject(new Error("broke")),
    (value) => shown.push(value),
    (why) => shown.push(why),
  )();
  await Bun.sleep(0);
  expect(shown).toEqual([]);
});
