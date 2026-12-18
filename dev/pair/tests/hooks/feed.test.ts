// The cases of hooks/feed.ts, run by `bun test`.
import { expect, test } from "bun:test";
import { feeding, RESPAWN_MS, type Ended, type Feed } from "../../../../plugins/pair/hooks/feed";
import { fakeEngine } from "./fake";

const COMMAND = { argv: ["python3", "wait"], env: {} };

function feedOf(overrides: Partial<Feed> = {}) {
  const lines: string[] = [];
  const troubles: Ended[] = [];
  let asked = 0;
  const feed: Feed = {
    command: () => {
      asked += 1;
      return Promise.resolve(COMMAND);
    },
    onLine: (line) => {
      lines.push(line);
      return Promise.resolve();
    },
    onTrouble: (ended) => {
      troubles.push(ended);
      return Promise.resolve();
    },
    ...overrides,
  };
  return { feed, lines, troubles, asked: () => asked };
}

test('Given a child that prints \'{"id":"1"}\\n{"id":\' and then \'"2"}\\n\', when the feed runs, then onLine gets \'{"id":"1"}\' and then \'{"id":"2"}\', the second only once its newline came', async () => {
  const fake = fakeEngine();
  const { feed, lines } = feedOf();
  feeding(fake.engine, feed);
  await fake.settle();
  fake.children[0]?.print('{"id":"1"}\n{"id":');
  await fake.settle();
  expect(lines).toEqual(['{"id":"1"}']);
  fake.children[0]?.print('"2"}\n');
  await fake.settle();
  expect(lines).toEqual(['{"id":"1"}', '{"id":"2"}']);
});

test("Given a child that exits 0 after one line, when the clock advances 0, then command is asked again and a new child is spawned", async () => {
  const fake = fakeEngine();
  const { feed, asked } = feedOf();
  feeding(fake.engine, feed);
  await fake.settle();
  fake.children[0]?.print("one\n");
  fake.children[0]?.end(0);
  await fake.advance(0);
  expect(asked()).toBe(2);
  expect(fake.children).toHaveLength(2);
});

test("Given a child that exits with 0 or with 1 and no line, when the clock advances 1999 and then 1 more, then no new spawn after the first advance and one after the second, so that no crash loop spawns faster than every RESPAWN_MS", async () => {
  for (const code of [0, 1]) {
    const fake = fakeEngine();
    const { feed } = feedOf();
    feeding(fake.engine, feed);
    await fake.settle();
    fake.children[0]?.end(code);
    await fake.advance(RESPAWN_MS - 1);
    expect(fake.children).toHaveLength(1);
    await fake.advance(1);
    expect(fake.children).toHaveLength(2);
  }
});

test('Given a child that exits 1 three times saying "boom" and then once saying "bang", when the feed keeps running, then onTrouble is called once with { code: 1, said: "boom" } and once with "bang", and not for the repeats', async () => {
  const fake = fakeEngine();
  const { feed, troubles } = feedOf();
  feeding(fake.engine, feed);
  for (const said of ["boom", "boom", "boom", "bang"]) {
    await fake.settle();
    const child = fake.children.at(-1);
    child?.say(said);
    child?.end(1);
    await fake.advance(RESPAWN_MS);
  }
  expect(troubles).toEqual([
    { code: 1, said: "boom" },
    { code: 1, said: "bang" },
  ]);
});

test("Given command rejects, when the feed starts, then onTrouble is called with its message, and no spawn happens until RESPAWN_MS has passed", async () => {
  const fake = fakeEngine();
  const { feed, troubles } = feedOf({
    command: () => Promise.reject(new Error("no command today")),
  });
  feeding(fake.engine, feed);
  await fake.settle();
  expect(troubles).toEqual([{ code: 1, said: "no command today" }]);
  expect(fake.children).toEqual([]);
  await fake.advance(RESPAWN_MS - 1);
  await fake.advance(1);
  expect(troubles).toHaveLength(1);
});

test("Given a running feed, when stop is called and the clock advances an hour, then the child is ended and no spawn follows", async () => {
  const fake = fakeEngine();
  const { feed } = feedOf();
  const feeding_ = feeding(fake.engine, feed);
  await fake.settle();
  feeding_.stop();
  await fake.advance(60 * 60 * 1000);
  expect(fake.children).toHaveLength(1);
  expect(fake.children[0]?.isEndedByMod()).toBe(true);
});

test("Given a running feed with its child printing nothing, when restart is called, then the child is ended and command is asked again and a new child spawned at once, with no pause", async () => {
  const fake = fakeEngine();
  const { feed, asked } = feedOf();
  const feeding_ = feeding(fake.engine, feed);
  await fake.settle();
  feeding_.restart();
  await fake.advance(0);
  expect(fake.children[0]?.isEndedByMod()).toBe(true);
  expect(asked()).toBe(2);
  expect(fake.children).toHaveLength(2);
});
