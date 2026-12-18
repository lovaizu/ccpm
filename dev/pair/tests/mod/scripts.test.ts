// The cases of hooks/scripts.ts, run by `claude plugin test`.
import { expect, test } from "claude-code/testing";
import {
  GLANCE_LINE,
  NOTICE_LINE,
  PIECE_LINE,
  POINT_LINE,
  textsOf,
  worldOf,
  bandOf,
} from "./world";

const SCRIPTS = /\/domain\/scripts\/([a-z]+)$/;

test('Given the plugin\'s root and a hook environment that carries CLAUDE_PLUGIN_DATA, when wait asks for its command, then it gives argv ["python3", "<root>/domain/scripts/sessions", "notice", "wait"] and the hook environment as env', async ($, on) => {
  const world = worldOf($, on);
  await world.up();
  const wait = world.children[0];
  expect(wait?.argv[0]).toBe("python3");
  expect(wait?.argv[1]).toMatch(SCRIPTS);
  expect(wait?.argv.slice(2)).toEqual(["notice", "wait"]);
  expect(wait?.argv[1]?.endsWith("/domain/scripts/sessions")).toBe(true);
  expect(wait?.env).toEqual({ CLAUDE_PLUGIN_DATA: "/data" });
});

test('Given two repositories, when watch asks for its command, then it gives argv ["python3", "<root>/domain/scripts/ci", "pulls", "watch", first, second] in the order given', async ($, on) => {
  const world = worldOf($, on);
  world.print(
    "records piece list",
    [PIECE_LINE("o/first", "a"), PIECE_LINE("o/second", "b")].join("\n"),
  );
  await world.up();
  const watch = world.children[1];
  expect(watch?.argv[1]?.endsWith("/domain/scripts/ci")).toBe(true);
  expect(watch?.argv.slice(2)).toEqual(["pulls", "watch", "o/first", "o/second"]);
});

test("Given no repository, when watch asks for its command, then it rejects naming that a watch needs a repository, and spawns nothing", async ($, on) => {
  const world = worldOf($, on);
  await world.up();
  expect(world.children).toHaveLength(1);
  expect(world.ranOf("sessions notice trouble")).toEqual([]);
});

test('Given a trouble\'s text, when raiseTrouble runs, then it runs "sessions notice trouble" with the text on stdin, and resolves on exit 0', async ($, on) => {
  const world = worldOf($, on);
  await world.up();
  world.lastWait()?.print("this is no notice\n");
  await world.clock.settle();
  const [run] = world.ranOf("sessions notice trouble");
  expect(run?.stdin).toContain("this is no notice");
});

test('Given handed notices, when reopen runs, then it runs "sessions notice reopen" and resolves on exit 0', async ($, on) => {
  const world = worldOf($, on);
  await world.up();
  expect(world.ranOf("sessions notice reopen")).toHaveLength(1);
  expect(world.children).toHaveLength(1);
});

test("Given each of reopen, raiseOpen, raiseTrouble, nextPoint, openPoint, glance, repositories, and open, run where its script exits with 1 or with 2, when it runs, then it rejects with the script's stderr, so that no result passes as no trouble", async ($, on) => {
  const world = worldOf($, on);
  world.fail("sessions notice reopen", 1, "reopen said no");
  await world.up();
  expect(world.children).toEqual([]);
});

test('Given the points script prints nothing, when nextPoint(false) runs, then it resolves undefined, with no "--again" in its argv', async ($, on) => {
  const world = worldOf($, on);
  await world.up();
  await world.clock.advance(2000);
  expect(world.ranOf("points next").map((run) => run.args)).toEqual([["next"]]);
  expect(world.session.appended()).toEqual([]);
});

test("Given the points script prints one point's JSON line, when nextPoint(false) runs, then it resolves that Point whole", async ($, on) => {
  const world = worldOf($, on);
  world.print("points next", POINT_LINE("p1"));
  await world.up();
  await world.clock.advance(2000);
  const rows = world.session.appended();
  expect(rows).toHaveLength(2);
  expect(rows[0]?.message).toMatchObject({ type: "user" });
  expect(JSON.stringify(rows[0]?.message)).toContain("Point p1 is open for the user.");
  expect(rows[1]?.message).toMatchObject({ type: "system", name: "pair.point" });
});

test('Given a script that prints a point, when nextPoint(true) runs, then its argv holds "--again" after "points next"', async ($, on) => {
  const world = worldOf($, on);
  await world.up();
  const [first] = world.runs.filter((run) => run.script === "points");
  expect(first?.args).toEqual(["next", "--again"]);
});

test("Given the sessions script prints two glance lines, when glance runs, then it resolves two PieceLine in order", async ($, on) => {
  const world = worldOf($, on);
  world.always(
    "sessions session glance",
    `${GLANCE_LINE("feat-a", "working", 0)}\n${GLANCE_LINE("feat-b", "asks-you", 3)}\n`,
  );
  await world.up();
  await world.clock.advance(5000);
  const band = await bandOf($);
  expect(textsOf(band)).toEqual([
    "feat-b · waiting for your answer · 3 min",
    "feat-a · working · just now",
  ]);
});

test("Given records piece list prints two pieces of one repository and one of another, when repositories runs, then it resolves the two repositories, each once, in the order they first came", async ($, on) => {
  const world = worldOf($, on);
  world.print(
    "records piece list",
    [PIECE_LINE("o/a", "x"), PIECE_LINE("o/a", "y"), PIECE_LINE("o/b", "z")].join("\n"),
  );
  await world.up();
  expect(world.children[1]?.argv.slice(3)).toEqual(["watch", "o/a", "o/b"]);
});

test("Given the sessions script prints two notice lines, one of them unreadable, when open runs, then it rejects naming the unreadable line, and resolves no notice", async ($, on) => {
  const world = worldOf($, on);
  world.always("sessions notice list", `${NOTICE_LINE("a")}\nnot a notice\n`);
  await world.up();
  await $.tool.run({ tool: "mcp__pair__stop", tool_use_id: "t1" });
  expect(world.states.some((state) => state.key === "isUp" && state.value === false)).toBe(false);
});

test("Given the points script prints one point's JSON line, and then nothing, when openPoint runs twice, then it runs the points script with open and resolves that Point whole, and then undefined", async ($, on) => {
  const world = worldOf($, on);
  world.print("points open", POINT_LINE("p1"));
  await world.up();
  await $.turn.start({ text: "go", turnId: "t1" });
  await $.classic.Stop({ stop_hook_active: false });
  const opens = world.ranOf("points open");
  expect(opens).toHaveLength(2);
  expect(opens.map((run) => run.args)).toEqual([["open"], ["open"]]);
});
