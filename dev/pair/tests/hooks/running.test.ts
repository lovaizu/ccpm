// The cases of hooks/running.ts, run by `bun test`.
import { expect, test } from "bun:test";
import {
  AGENT_LOOK_MS,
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
const POINT = JSON.stringify({
  id: "p1",
  piece: { repository: "o/r", branch: "feat-x" },
  text: "Merge it?\n1. Yes\n2. No",
  said: [],
});
const watchedOf = (fake: { children: { argv: readonly string[] }[] }) =>
  fake.children
    .filter((child) => child.argv.includes("watch"))
    .map((child) => child.argv.slice(-1));
const turn = (state: string, ends = 0) => JSON.stringify({ state, ends });
const glance = (name: string) =>
  JSON.stringify({ name, stage: "working", minutesInStage: 0, progress: null });

const NAMING = "the user names their private repository on each computer where pair runs";

async function started(pieces: string[] = [], isNamed = true, language?: string) {
  const fake = fakeEngine();
  fake.language = language;
  fake.printAlways("sessions notice-agent turn", turn("none"));
  if (!isNamed) fake.fail("records piece list", 1, NAMING);
  if (pieces.length > 0) fake.print("records piece list", pieces.join("\n"));
  const running = newRunning();
  await start(fake.engine, running);
  await fake.settle();
  return { fake, running };
}

test("Given a mod that starts a conversation, when start runs, then the tools are registered and no agent is, then reopen is called, then the wait and the watch are spawned, in that order", async () => {
  const { fake } = await started([piece("o/r", "feat-x")]);
  expect(fake.log.slice(0, 6)).toEqual([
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
  const before = [fake.registeredTools.length, fake.children.length];
  await start(fake.engine, running);
  await fake.advance(BAND_MS);
  expect([fake.registeredTools.length, fake.children.length]).toEqual(before);
  expect(fake.ranOf("sessions session glance")).toHaveLength(1);
});

test("Given a wait that prints a notice line and no turn of the agent running, when the line comes, then the notice goes at once to the agent as one word, by the sessions script's give, with the line on stdin", async () => {
  const { fake } = await started();
  fake.children[0]?.print(`${NOTICE}\n`);
  await fake.settle();
  const gave = fake.ranOf("sessions notice-agent give /work");
  expect(gave).toHaveLength(1);
  expect(gave[0]?.stdin).toBe(NOTICE);
});

test("Given a notice given and the agent's turn running, when the clock advances AGENT_LOOK_MS at a time, then no word is given until a look finds the turn ended, and then the notice goes once", async () => {
  const { fake } = await started();
  fake.printAlways("sessions notice-agent turn", turn("running"));
  fake.children[0]?.print(`${NOTICE}\n`);
  await fake.settle();
  await fake.advance(AGENT_LOOK_MS * 3);
  expect(fake.ranOf("sessions notice-agent give /work")).toEqual([]);
  fake.printAlways("sessions notice-agent turn", turn("ended", 1));
  await fake.advance(AGENT_LOOK_MS);
  expect(fake.ranOf("sessions notice-agent give /work")).toHaveLength(1);
  await fake.advance(AGENT_LOOK_MS * 3);
  expect(fake.ranOf("sessions notice-agent give /work")).toHaveLength(1);
});

test("Given no notice held or sent, when the clock advances ten looks, then the agent's turn is never asked, so that an idle conversation spends nothing", async () => {
  const { fake } = await started();
  await fake.advance(AGENT_LOOK_MS * 10);
  expect(fake.ranOf("sessions notice-agent turn")).toEqual([]);
});

test("Given a notice that the agent was given, when its turn ends with the notice left open, then it goes once more to the agent, and a second end that leaves it open raises it as a point", async () => {
  const { fake } = await started();
  fake.printAlways("sessions notice list", `${NOTICE}\n`);
  fake.children[0]?.print(`${NOTICE}\n`);
  await fake.settle();
  fake.printAlways("sessions notice-agent turn", turn("ended", 1));
  await fake.advance(AGENT_LOOK_MS);
  expect(fake.ranOf("sessions notice-agent give /work")).toHaveLength(2);
  fake.printAlways("sessions notice-agent turn", turn("ended", 2));
  await fake.advance(AGENT_LOOK_MS);
  expect(fake.ranOf("sessions notice raise-open n1")).toHaveLength(1);
  expect(fake.ranOf("sessions notice-agent give /work")).toHaveLength(2);
});

test("Given a wait that prints a line that is not a notice, when the line comes, then raiseTrouble is called once with a text that holds the line", async () => {
  const { fake } = await started();
  fake.children[0]?.print("this is no notice\n");
  await fake.settle();
  const troubles = fake.ranOf("sessions notice trouble");
  expect(troubles).toHaveLength(1);
  expect(troubles[0]?.stdin).toContain("this is no notice");
});

test('Given the language setting "日本語" and a wait that prints a line that is not a notice, and then ends with exit 3, when each comes, then each trouble reads in Japanese and holds the line and the code', async () => {
  const { fake } = await started([], true, "日本語");
  fake.children[0]?.print("this is no notice\n");
  await fake.settle();
  const child = fake.children.at(-1);
  child?.say("boom");
  child?.end(3);
  await fake.advance(RESPAWN_MS);
  const [line, ended] = fake.ranOf("sessions notice trouble");
  expect(line?.stdin).toBe("通知の待機が、通知ではない行を出力しました: this is no notice");
  expect(ended?.stdin).toBe("通知の待機が終了コード 3 で終わりました: boom");
});

test("Given no language setting, and a wait that ends with exit 3, when it ends, then the trouble reads in English", async () => {
  const { fake } = await started();
  const child = fake.children.at(-1);
  child?.say("boom");
  child?.end(3);
  await fake.advance(RESPAWN_MS);
  expect(fake.ranOf("sessions notice trouble")[0]?.stdin).toBe("The wait ended with exit 3: boom");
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
  expect(watchedOf(fake)).toEqual([["o/a"]]);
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

test("Given a point that waits and no turn running, when the clock advances POINT_POLL_MS, then the band's lines are written at once, the piece's alone and none of the point's, and not only at the next refresh", async () => {
  const { fake } = await started();
  fake.printAlways("sessions session glance", `${glance("feat-a")}\n`);
  fake.print("points open", POINT);
  fake.print("points next", POINT);
  await fake.advance(POINT_POLL_MS);
  const band = fake.writes.filter((write) => write.key === "band");
  expect(band).toHaveLength(1);
  expect(band[0]?.value).toEqual(["feat-a · working · just now"]);
});

test("Given the user has not named their private repository, when start runs, then it ends without throwing, the timers run, and no trouble is raised for it", async () => {
  const { fake } = await started([], false);
  await fake.advance(POINT_POLL_MS);
  expect(fake.ranOf("points next").length).toBeGreaterThan(0);
  await fake.advance(BAND_MS);
  expect(fake.ranOf("sessions session glance")).toHaveLength(1);
  expect(fake.ranOf("sessions notice trouble")).toEqual([]);
});

test("Given a start that ran before the user named the repository, when they name it and the clock advances WATCH_REPOSITORIES_MS, then the watch is spawned for it", async () => {
  const { fake } = await started([], false);
  fake.print("records piece list", piece("o/a", "x"));
  await fake.advance(WATCH_REPOSITORIES_MS);
  expect(watchedOf(fake)).toEqual([["o/a"]]);
});

for (const [exit, said, troubles] of [
  [1, NAMING, 0],
  [2, "the clone can't be read", 1],
] as const) {
  test(`Given a watch running, when a later look at the repositories ends with exit ${exit}, then ${troubles} trouble is raised with its words and the watch stays as it was`, async () => {
    const { fake } = await started([piece("o/a", "x")]);
    fake.fail("records piece list", exit, said);
    await fake.advance(WATCH_REPOSITORIES_MS);
    const raised = fake.ranOf("sessions notice trouble");
    expect(raised).toHaveLength(troubles);
    expect(JSON.stringify(raised).includes(said)).toBe(troubles > 0);
    const watches = fake.children.filter((child) => child.argv.includes("watch"));
    expect(watches).toHaveLength(1);
    expect(watches[0]?.isEndedByMod()).toBe(false);
  });
}

test("Given a start that throws partway, when the next start runs, then it starts whole, with the wait spawned once and the band refreshed", async () => {
  const fake = fakeEngine();
  fake.printAlways("sessions notice-agent turn", turn("none"));
  const running = newRunning();
  fake.fail("sessions notice reopen", 1, "reopen broke");
  await expect(start(fake.engine, running)).rejects.toThrow("reopen broke");
  expect(running.isUp).toBe(false);
  fake.printAlways("sessions notice reopen", "");
  await start(fake.engine, running);
  await fake.advance(BAND_MS);
  expect(fake.children.filter((child) => child.argv.includes("wait"))).toHaveLength(1);
  expect(fake.ranOf("sessions session glance")).toHaveLength(1);
});
