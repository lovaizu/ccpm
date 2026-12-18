// The cases of hooks/point.ts, run by `bun test`.
import { expect, test } from "bun:test";
import type { Point } from "../../../../plugins/pair/hooks/kinds";
import { orchestratorLineOf, pointsOf } from "../../../../plugins/pair/hooks/point";
import { fakeEngine } from "./fake";

const POINT: Point = {
  id: "p1",
  piece: { repository: "o/r", branch: "feat-x" },
  text: "Merge the pull request?\n1. Yes\n2. No",
  said: ["It is ready.", "Nothing else is left."],
};

/** The scripts as point meets them: each ask of the next point, and the point that waits. */
function scriptsOf(waiting: { point: Point | undefined }) {
  const asked: boolean[] = [];
  const scripts = {
    nextPoint: (again: boolean) => {
      asked.push(again);
      return Promise.resolve(waiting.point);
    },
  };
  return { scripts, asked };
}

test("Given no waiting point, when poll(false) runs, then nextPoint is asked, session.append is not called, and poll resolves undefined", async () => {
  const fake = fakeEngine();
  const { scripts, asked } = scriptsOf({ point: undefined });
  const shown = await pointsOf(fake.engine, scripts).poll(false);
  expect(shown).toBeUndefined();
  expect(asked).toEqual([false]);
  expect(fake.appended).toEqual([]);
});

test('Given a waiting point, when poll(false) runs, then session.append is called first with a system row named "pair.point" holding the point as data and its text, and then with a user row with no name whose text is orchestratorLineOf(point), and poll resolves that Point', async () => {
  const fake = fakeEngine();
  const waiting = { point: POINT as Point | undefined };
  const { scripts } = scriptsOf(waiting);
  const shown = await pointsOf(fake.engine, scripts).poll(false);
  expect(shown).toEqual(POINT);
  expect(fake.appended).toHaveLength(2);
  expect(fake.appended[0]?.message).toMatchObject({
    type: "system",
    name: "pair.point",
    data: POINT,
    content: [{ type: "text", text: POINT.text }],
  });
  expect(fake.appended[1]?.message).toEqual({
    type: "user",
    content: [{ type: "text", text: orchestratorLineOf(POINT) }],
  });
});

test("Given a point shown and the script giving none, when poll(false) runs ten times, then session.append is not called again", async () => {
  const fake = fakeEngine();
  const waiting = { point: POINT as Point | undefined };
  const { scripts } = scriptsOf(waiting);
  const points = pointsOf(fake.engine, scripts);
  await points.poll(false);
  waiting.point = undefined;
  for (let tick = 0; tick < 10; tick++) await points.poll(false);
  expect(fake.appended).toHaveLength(2);
});

test("Given start's first poll, poll(true) and then poll(false), when they run, then the first asks the script with --again and the second without it", async () => {
  const fake = fakeEngine();
  const { scripts, asked } = scriptsOf({ point: undefined });
  const points = pointsOf(fake.engine, scripts);
  await points.poll(true);
  await points.poll(false);
  expect(asked).toEqual([true, false]);
});

test("Given a point whose first row the engine refuses with { deny }, when poll(false) runs, and then once more, then the second asks with --again and shows the point again, and no row of it was stored between", async () => {
  const fake = fakeEngine();
  const { scripts, asked } = scriptsOf({ point: POINT });
  const points = pointsOf(fake.engine, scripts);
  fake.appendAnswer = () => ({ deny: "the engine refused" });
  expect(await points.poll(false)).toBeUndefined();
  expect(fake.appended).toEqual([]);
  fake.appendAnswer = () => ({});
  expect(await points.poll(false)).toEqual(POINT);
  expect(asked).toEqual([false, true]);
  expect(fake.appended).toHaveLength(2);
});

test("Given a point with a piece, a text of 100000 characters, and two said texts, when orchestratorLineOf reads it, then it gives a line that holds the point's id, the piece's repository and branch, the whole text, and each said text in order, none cut", async () => {
  const long = { ...POINT, text: `Merge?\n${"1. a very long option\n".repeat(5000)}` };
  expect(long.text.length).toBeGreaterThan(100000);
  const line = orchestratorLineOf(long);
  expect(line).toContain("p1");
  expect(line).toContain("o/r");
  expect(line).toContain("feat-x");
  expect(line).toContain(long.text);
  expect(line.indexOf("It is ready.")).toBeGreaterThan(-1);
  expect(line.indexOf("It is ready.")).toBeLessThan(line.indexOf("Nothing else is left."));
});

test("Given a point of pair's own trouble with piece null, when orchestratorLineOf reads it, then it gives a line that says the point holds no piece, so that no word is given to a session", async () => {
  const line = orchestratorLineOf({ ...POINT, piece: null });
  expect(line).toContain("holds no piece");
  expect(line).toContain("no word is given to a session");
});

test("Given a point that is open and whose row named pair.point is in the conversation, as after a reload of the mod, when poll(true) runs, then the script is asked with --again, session.append is not called, and poll resolves undefined, so that the user meets the point once", async () => {
  const fake = fakeEngine();
  fake.rows = [{ name: "pair.point", data: POINT }];
  const { scripts, asked } = scriptsOf({ point: POINT });
  const shown = await pointsOf(fake.engine, scripts).poll(true);
  expect(asked).toEqual([true]);
  expect(fake.appended).toEqual([]);
  expect(shown).toBeUndefined();
});

test("Given a point that is open and whose row the conversation does not hold, as in a new conversation or after /clear, when poll(true) runs, then both rows are appended and poll resolves the point", async () => {
  const fake = fakeEngine();
  const { scripts } = scriptsOf({ point: POINT });
  const shown = await pointsOf(fake.engine, scripts).poll(true);
  expect(fake.appended).toHaveLength(2);
  expect(shown).toEqual(POINT);
});

test("Given turnStarted having run, when poll(false) runs for ten ticks, then the script is not asked and nothing is appended; and once turnEnded has run, then the script is asked once and a waiting point shows", async () => {
  const fake = fakeEngine();
  const waiting = { point: POINT as Point | undefined };
  const { scripts, asked } = scriptsOf(waiting);
  const points = pointsOf(fake.engine, scripts);
  await points.turnStarted();
  for (let tick = 0; tick < 10; tick++) await points.poll(false);
  expect(asked).toEqual([]);
  expect(fake.appended).toEqual([]);
  const shown = await points.turnEnded();
  expect(asked).toEqual([false]);
  expect(shown).toEqual(POINT);
  expect(fake.appended).toHaveLength(2);
});
