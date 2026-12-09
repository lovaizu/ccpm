import { expect, test } from "bun:test";
import { eventOf, nextOf, settle, type Engine } from "./engine";
import { postedTo, pull, started, up } from "./mod";

// The comment of the record whose turn asks, by its command's id.
const COMMENT = "16327cd5-aec0-48d6-8720-7627ac96265f";
const ASKED = eventOf("tool.call, AskUserQuestion of the main loop");
const COLOR = "Which color do you prefer?";
const FRUITS = "Which fruits do you like?";

/** Has the comment of the record go to the session while Claude Code is idle, its turn running. */
async function commentRunning(engine: Engine): Promise<void> {
  engine.answer("prompt.submit", "prompt.submit, taken");
  engine.during("prompt.submit", () =>
    engine.raise("turn.start", eventOf("turn.start, a comment of spot's")),
  );
  await pull(engine, "http.fetch, the commands, a comment");
}

/** Has the mod pull the page's answers `answers` to the card of the comment `id`. */
async function pullChoice(engine: Engine, id: string, answers: Record<string, string>) {
  engine.answerWith("http.fetch /commands", "http.fetch, the commands, none", {
    text: JSON.stringify([{ id, command: "choice", params: { answers } }]),
  });
  engine.tick();
  await settle();
}

/** Has the mod pull once with no command from the page. */
async function pullNone(engine: Engine): Promise<void> {
  await pull(engine, "http.fetch, the commands, none");
}

/** A dialog that the user never answers, as one that a hook's own result closes. */
const OPEN_DIALOG = () => new Promise<never>(() => {});

/**
 * Has the main loop ask the question of the record, which the user answers in the dialog, then the
 * mod pull once, and gives each call that went on to the dialog, what the hook gave, each card
 * posted, and each card's end posted.
 */
async function askAnswered(engine: Engine): Promise<unknown[]> {
  const given: unknown[] = [];
  const answered = await engine.raise("tool.call AskUserQuestion", ASKED, (e) => {
    given.push(e);
    return nextOf("tool.call, AskUserQuestion answered in the dialog");
  });
  await pullNone(engine);
  return [given, answered, postedTo(engine, "/questions"), postedTo(engine, "/choices")];
}

/** Has `asked` be raised, and gives each call that went on to the dialog, then each card posted. */
async function passedOn(engine: Engine, asked: unknown): Promise<unknown[]> {
  const given: unknown[] = [];
  await engine.raise("tool.call AskUserQuestion", asked, (e) => given.push(e));
  return [given, postedTo(engine, "/questions")];
}

test("Given a comment's turn running, when the main loop asks and the user answers in the dialog, then the card goes to the server, the dialog's answer reaches Claude Code, and the next pull ends the card with it", async () => {
  const engine = await started();
  await up(engine);
  await commentRunning(engine);
  expect(await askAnswered(engine)).toEqual([
    [ASKED],
    nextOf("tool.call, AskUserQuestion answered in the dialog"),
    [{ id: COMMENT, questions: ASKED.questions }],
    [{ id: COMMENT, answers: { [COLOR]: "Green", [FRUITS]: "Apple, Plum" } }],
  ]);
});

test("Given a card of a comment's turn open, when the page's answer comes before the dialog's, then it reaches Claude Code as the tool's result, with the dialog left pending, and the next pull ends the card with it", async () => {
  const engine = await started();
  await up(engine);
  await commentRunning(engine);
  const answers = { [COLOR]: "Red (Recommended)", [FRUITS]: "I don't know" };
  const asking = engine.raise("tool.call AskUserQuestion", ASKED, OPEN_DIALOG);
  await settle();
  await pullChoice(engine, COMMENT, answers);
  const answered = await asking;
  await pullNone(engine);
  expect([answered, postedTo(engine, "/choices")]).toEqual([
    { result: { questions: ASKED.questions, answers } },
    [{ id: COMMENT, answers }],
  ]);
});

test("Given a card of a comment's turn open, when the user closes the dialog by Esc, then the refusal reaches Claude Code and the next pull ends the card with no answers", async () => {
  const engine = await started();
  await up(engine);
  await commentRunning(engine);
  const answered = await engine.raise("tool.call AskUserQuestion", ASKED, () =>
    nextOf("tool.call, AskUserQuestion closed by Esc"),
  );
  await pullNone(engine);
  expect([answered, postedTo(engine, "/choices")]).toEqual([
    nextOf("tool.call, AskUserQuestion closed by Esc"),
    [{ id: COMMENT }],
  ]);
});

test("Given a card that the dialog's answer ended, when the page's answer comes after it, then the mod drops it and runs nothing", async () => {
  const engine = await started();
  await up(engine);
  await commentRunning(engine);
  await askAnswered(engine);
  await pullChoice(engine, COMMENT, { [COLOR]: "Blue", [FRUITS]: "Pear" });
  expect([postedTo(engine, "/choices"), postedTo(engine, "/results").length]).toEqual([
    [{ id: COMMENT, answers: { [COLOR]: "Green", [FRUITS]: "Apple, Plum" } }],
    1,
  ]);
});

test("Given no comment of the page in the session, when the main loop asks, then the call passes to the dialog as it came and nothing goes to the server", async () => {
  const engine = await started();
  await up(engine);
  expect(await askAnswered(engine)).toEqual([
    [ASKED],
    nextOf("tool.call, AskUserQuestion answered in the dialog"),
    [],
    [],
  ]);
});

test("Given a comment submitted whose turn hasn't started, when the main loop asks, then the call passes to the dialog as it came", async () => {
  const engine = await started();
  await up(engine);
  engine.answer("prompt.submit", "prompt.submit, taken");
  await pull(engine, "http.fetch, the commands, a comment");
  expect(await passedOn(engine, ASKED)).toEqual([[ASKED], []]);
});

test("Given a comment's turn running, when a subagent asks, then the call passes to the dialog as it came", async () => {
  const engine = await started();
  await up(engine);
  await commentRunning(engine);
  const asked = { ...ASKED, agentId: "a886c21a08b363afd" };
  expect(await passedOn(engine, asked)).toEqual([[asked], []]);
});

test("Given a comment's turn running and the server stopped from outside, when the main loop asks, then the call passes to the dialog as it came", async () => {
  const engine = await started();
  await up(engine, "process.spawn, the server ready, then stopped from outside");
  await commentRunning(engine);
  engine.stopProcesses();
  await settle();
  expect(await passedOn(engine, ASKED)).toEqual([[ASKED], []]);
});
