// The cases of hooks/handover.ts, run by `bun test`.
import { expect, test } from "bun:test";
import { handoverOf } from "../../../../plugins/pair/hooks/handover";
import { NOTICE_AGENT } from "../../../../plugins/pair/hooks/notice-agent";
import { fakeEngine } from "./fake";

const notice = (id: string) => ({ id, line: `{"id":"${id}"}` });

function later<T>() {
  let resolve: (value: T) => void = () => undefined;
  const promise = new Promise<T>((done) => {
    resolve = done;
  });
  return { promise, resolve };
}

/** A first notice given while the engine is yet to answer the spawn. */
async function lateSpawn() {
  const fake = fakeEngine();
  const answer = later<unknown>();
  fake.spawnAnswer = () => answer.promise;
  const handover = handoverOf(fake.engine);
  const first = handover.give(notice("a"));
  await fake.settle();
  return { fake, answer, handover, first };
}

test('Given no agent running, when give takes a notice, then $.agent.spawn is called once with subagentType "pair:notice-agent", no name, and the notice\'s line in its task, give resolves { isGiven: true }, and isBusy is true', async () => {
  const fake = fakeEngine();
  const handover = handoverOf(fake.engine);
  const given = await handover.give(notice("a"));
  expect(given).toEqual({ isGiven: true });
  expect(fake.spawns).toEqual([
    { subagentType: NOTICE_AGENT, prompt: notice("a").line, name: undefined },
  ]);
  expect(handover.isBusy()).toBe(true);
});

test("Given a spawn whose answer is late, and two more notices given meanwhile, when the clock advances past the answer, then no second spawn happens, and once the answer's agentId is there $.session.send is called for each held notice with { to: { agentId }, text }, in the order they came", async () => {
  const { fake, answer, handover, first } = await lateSpawn();
  const second = handover.give(notice("b"));
  const third = handover.give(notice("c"));
  await fake.advance(5000);
  expect(fake.spawns).toHaveLength(1);
  expect(fake.sends).toEqual([]);
  answer.resolve({ model: "sonnet", agentId: "agent-7" });
  await Promise.all([first, second, third]);
  expect(fake.spawns).toHaveLength(1);
  expect(fake.sends).toEqual([
    { to: { agentId: "agent-7" }, text: notice("b").line },
    { to: { agentId: "agent-7" }, text: notice("c").line },
  ]);
});

test("Given an agent running, when give takes a notice, then no spawn happens and $.session.send is called once with the notice's line", async () => {
  const fake = fakeEngine();
  const handover = handoverOf(fake.engine);
  await handover.give(notice("a"));
  await handover.give(notice("b"));
  expect(fake.spawns).toHaveLength(1);
  expect(fake.sends).toEqual([{ to: { agentId: "agent-1" }, text: notice("b").line }]);
});

test("Given a send that takes long, and a second notice given, when the first send resolves, then the second send starts only then", async () => {
  const fake = fakeEngine();
  const handover = handoverOf(fake.engine);
  await handover.give(notice("a"));
  const slow = later<unknown>();
  const started: string[] = [];
  fake.sendAnswer = () => {
    started.push("send");
    return started.length === 1 ? slow.promise : { isDelivered: true };
  };
  const second = handover.give(notice("b"));
  const third = handover.give(notice("c"));
  await fake.settle();
  expect(started).toEqual(["send"]);
  slow.resolve({ isDelivered: true });
  await Promise.all([second, third]);
  expect(started).toEqual(["send", "send"]);
});

test("Given three notices given to one agent, when sentIds is asked, then it gives the three ids in the order they were sent", async () => {
  const fake = fakeEngine();
  const handover = handoverOf(fake.engine);
  for (const id of ["a", "b", "c"]) await handover.give(notice(id));
  expect(handover.sentIds()).toEqual(["a", "b", "c"]);
});

test("Given an agent that ended, when ended is called and a notice is given, then a new agent is spawned, and sentIds holds that notice's id alone", async () => {
  const fake = fakeEngine();
  const handover = handoverOf(fake.engine);
  await handover.give(notice("a"));
  handover.ended();
  expect(handover.isBusy()).toBe(false);
  await handover.give(notice("b"));
  expect(fake.spawns).toHaveLength(2);
  expect(handover.sentIds()).toEqual(["b"]);
});

test("Given a spawn that answers { deny } with two notices held, when give resolves, then it gives { isGiven: false } with a why and leftIds of the notice given and each held one, and a later notice starts a new spawn", async () => {
  const { fake, answer, handover, first } = await lateSpawn();
  void handover.give(notice("b"));
  void handover.give(notice("c"));
  answer.resolve({ deny: "no agent today" });
  const given = await first;
  expect(given).toMatchObject({ isGiven: false, leftIds: ["a", "b", "c"] });
  expect(given.isGiven ? "" : given.why).toContain("no agent today");
  fake.spawnAnswer = () => ({ model: "sonnet", agentId: "agent-2" });
  await handover.give(notice("d"));
  expect(fake.spawns).toHaveLength(2);
});

test("Given a send that rejects after one notice was sent, when give resolves, then it gives { isGiven: false } with leftIds of the notice sent before and the one given", async () => {
  const fake = fakeEngine();
  const handover = handoverOf(fake.engine);
  await handover.give(notice("a"));
  fake.sendAnswer = () => {
    throw new Error("the send failed");
  };
  const given = await handover.give(notice("b"));
  expect(given).toMatchObject({ isGiven: false, leftIds: ["a", "b"] });
  expect(handover.isBusy()).toBe(false);
});

test("Given two notices that an agent left open after they were sent, when retry takes them, then a new agent is spawned once with both lines in its task, retriedIds holds both ids, and retriedIds still holds them after ended", async () => {
  const fake = fakeEngine();
  const handover = handoverOf(fake.engine);
  const given = await handover.retry([notice("a"), notice("b")]);
  expect(given).toEqual({ isGiven: true });
  expect(fake.spawns).toHaveLength(1);
  expect(fake.spawns[0]?.prompt).toBe(`${notice("a").line}\n${notice("b").line}`);
  expect(handover.retriedIds()).toEqual(["a", "b"]);
  handover.ended();
  expect(handover.retriedIds()).toEqual(["a", "b"]);
});
