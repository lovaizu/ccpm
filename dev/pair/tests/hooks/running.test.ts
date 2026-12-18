// The cases of hooks/running.ts, run by `bun test`.
import { expect, test } from "bun:test";
import {
  BAND_MS,
  newRunning,
  POINT_POLL_MS,
  start,
  stopRunning,
  WATCH_REPOSITORIES_MS,
} from "../../../../plugins/pair/hooks/running";
import { RESPAWN_MS } from "../../../../plugins/pair/hooks/feed";
import { fakeEngine } from "./fake";

const NOTICE = JSON.stringify({ id: "n1", kind: "turn" });
const piece = (repository: string, branch: string) => JSON.stringify({ repository, branch });
const glance = (name: string) => JSON.stringify({ name, stage: "working", minutesInStage: 0 });

async function started(pieces: string[] = []) {
  const fake = fakeEngine();
  if (pieces.length > 0) fake.print("records piece list", pieces.join("\n"));
  const running = newRunning();
  await start(fake.engine, running);
  await fake.settle();
  return { fake, running };
}

test("Given a mod that starts a conversation, when start runs, then the agent and the tools are registered, then reopen is called, then the wait and the watch are spawned, in that order", async () => {
  const { fake } = await started([piece("o/r", "feat-x")]);
  expect(fake.log.slice(0, 7)).toEqual([
    "agent.register",
    "tool.register",
    "tool.register",
    "tool.register",
    "run sessions notice reopen",
    "run records piece list",
    "spawn sessions notice wait",
  ]);
  expect(fake.log).toContain("spawn ci pulls watch o/r");
  expect(fake.log.indexOf("spawn ci pulls watch o/r")).toBeGreaterThan(
    fake.log.indexOf("spawn sessions notice wait"),
  );
});

test("Given start having run, when the first poll of points runs, then points.poll was called with true, and each later poll with false, so that whether the open point is shown again is point.ts's to decide", async () => {
  const { fake } = await started();
  await fake.advance(POINT_POLL_MS * 2);
  const asked = fake.runs.filter((run) => run.script === "points").map((run) => run.args);
  expect(asked).toEqual([["next", "--again"], ["next"], ["next"]]);
});

test("Given a conversation that is up, when start runs a second time, then no further spawn, registration, or timer follows", async () => {
  const { fake, running } = await started([piece("o/r", "feat-x")]);
  const before = [fake.registeredAgents.length, fake.registeredTools.length, fake.children.length];
  await start(fake.engine, running);
  await fake.advance(BAND_MS);
  expect([fake.registeredAgents.length, fake.registeredTools.length, fake.children.length]).toEqual(
    before,
  );
  expect(fake.ranOf("sessions session glance")).toHaveLength(1);
});

test("Given a wait that prints a notice line, when the line comes, then handover.give gets that notice", async () => {
  const { fake } = await started();
  fake.children[0]?.print(`${NOTICE}\n`);
  await fake.settle();
  expect(fake.spawns).toHaveLength(1);
  expect(fake.spawns[0]?.prompt).toBe(NOTICE);
});

test("Given a wait that prints a line that is not a notice, when the line comes, then raiseTrouble is called once with a text that holds the line", async () => {
  const { fake } = await started();
  fake.children[0]?.print("this is no notice\n");
  await fake.settle();
  const troubles = fake.ranOf("sessions notice trouble");
  expect(troubles).toHaveLength(1);
  expect(troubles[0]?.stdin).toContain("this is no notice");
});

test("Given a feed that ends with an error, twice with the same text, when the ends come, then raiseTrouble is called once for that text", async () => {
  const { fake } = await started();
  for (let end = 0; end < 2; end++) {
    const child = fake.children.at(-1);
    child?.say("boom");
    child?.end(1);
    await fake.advance(RESPAWN_MS);
  }
  const troubles = fake.ranOf("sessions notice trouble");
  expect(troubles).toHaveLength(1);
  expect(troubles[0]?.stdin).toContain("boom");
});

test("Given the clock at 0 and no turn running, when it advances 6000, then points.poll(false) ran three times", async () => {
  const { fake } = await started();
  await fake.advance(6000);
  expect(fake.ranOf("points next")).toHaveLength(3);
});

test("Given the clock at 0, when it advances 10000, then two glances ran and the band's state was set twice", async () => {
  const { fake } = await started();
  fake.printAlways("sessions session glance", `${glance("feat-a")}\n`);
  await fake.advance(10_000);
  expect(fake.ranOf("sessions session glance")).toHaveLength(2);
  expect(fake.writes.filter((write) => write.key === "band")).toHaveLength(2);
});

test("Given pieces whose repositories change after 60000 ms, when the clock advances 60000, then the watch restarts once with the new set, and not again while the set stays", async () => {
  const { fake } = await started([piece("o/a", "x")]);
  fake.print("records piece list", [piece("o/a", "x"), piece("o/b", "y")].join("\n"));
  await fake.advance(WATCH_REPOSITORIES_MS);
  const watches = fake.children.filter((child) => child.argv.includes("watch"));
  expect(watches).toHaveLength(2);
  expect(watches[0]?.isEndedByMod()).toBe(true);
  expect(watches[1]?.argv.slice(-2)).toEqual(["o/a", "o/b"]);
  fake.printAlways("records piece list", [piece("o/a", "x"), piece("o/b", "y")].join("\n"));
  await fake.advance(WATCH_REPOSITORIES_MS);
  expect(fake.children.filter((child) => child.argv.includes("watch"))).toHaveLength(2);
});

test("Given two pieces of one repository, when the clock advances 60000, then the watch restarts for no change of its set", async () => {
  const { fake } = await started([piece("o/a", "x")]);
  fake.print("records piece list", [piece("o/a", "x"), piece("o/a", "y")].join("\n"));
  await fake.advance(WATCH_REPOSITORIES_MS);
  expect(fake.children.filter((child) => child.argv.includes("watch"))).toHaveLength(1);
});

test("Given no piece's repository, when start runs and then a piece appears and the clock advances 60000, then the watch is not spawned at start and is spawned once the piece's repository is listed", async () => {
  const { fake } = await started();
  expect(fake.children.filter((child) => child.argv.includes("watch"))).toEqual([]);
  fake.print("records piece list", piece("o/a", "x"));
  await fake.advance(WATCH_REPOSITORIES_MS);
  const watches = fake.children.filter((child) => child.argv.includes("watch"));
  expect(watches).toHaveLength(1);
  expect(watches[0]?.argv.slice(-1)).toEqual(["o/a"]);
});

test("Given a conversation that is up, when stopRunning runs and the clock advances an hour, then the feeds ended and no call of the engine happens", async () => {
  const { fake, running } = await started([piece("o/a", "x")]);
  await stopRunning(fake.engine, running);
  await fake.settle();
  const calls = [fake.log.length, fake.children.length];
  await fake.advance(60 * 60 * 1000);
  expect(fake.children.every((child) => child.isEndedByMod())).toBe(true);
  expect([fake.log.length, fake.children.length]).toEqual(calls);
});
