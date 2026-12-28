import { expect, test } from "bun:test";
import * as v from "../../../../../plugins/spot/packages/valibot.js";
import {
  commandsOf,
  pageCommandOf,
  SlashRan,
  stopParamsOf,
  Taken,
  whyRefused,
} from "../../../../../plugins/spot/contract/commands";
import { WrongMessage } from "../../../../../plugins/spot/contract/message";
import { thrown } from "../thrown";

const WHOLE = [{ id: 1, text: "It keeps each note." }];
const NAMES_ASKED = { language: "ja", form: "markdown", whole: WHOLE } as const;
const PASSAGE = { ...NAMES_ASKED, model: "haiku", blocks: WHOLE } as const;
const LINES = { path: "a.md", start: 2, end: 3 };

const sent = (command: string, params: unknown) => pageCommandOf({ id: "c1", command, params });

test.each([
  ["comment", { ...LINES, comment: "Why?" }],
  ["comment", { comment: "What is this repository for?" }],
  ["comment", { ...LINES, diff: true, side: "old", comment: "Why?" }],
  ["reply", { thread: "t1", comment: "And now?" }],
  ["again", { exchange: "c0" }],
  ["passage", PASSAGE],
  ["names", NAMES_ASKED],
  ["compact", {}],
  ["clear", {}],
])(
  "Given the page's %s of %j, when pageCommandOf reads it, then it gives the id, the command, and what it carries",
  (command, params) => {
    expect<unknown>(sent(command, params)).toEqual({ id: "c1", command, params });
  },
);

test("Given a comment with spaces at its ends and a parameter that no comment carries, when pageCommandOf reads it, then it gives the words alone, under the id that the page made to wait for its result before the result can come", () => {
  expect<unknown>(sent("comment", { comment: " Why?\n", thread: "t1" })).toEqual({
    id: "c1",
    command: "comment",
    params: { comment: "Why?" },
  });
});

const COMMENT = 'a comment\'s "comment" must be the text that the user wrote';

test.each([
  ["comment", { comment: " " }, `${COMMENT}, not " "`],
  [
    "comment",
    { start: 1, end: 1, comment: "Why?" },
    'a comment on lines must name their file by its "path"',
  ],
  [
    "reply",
    { comment: "And now?" },
    'a reply\'s "thread" must be the id of a thread on the page, not left out',
  ],
  [
    "again",
    {},
    'a command to send again must name by its "exchange" the id of a comment or reply on the page whose work failed or was stopped, not left out',
  ],
  ["passage", {}, 'a passage\'s "language" must be "en" or "ja", not left out'],
])(
  "Given the page's %s of %j, when pageCommandOf reads it, then it refuses, naming what it must carry",
  (command, params, message) => {
    expect(thrown(() => sent(command, params))).toEqual({ type: WrongMessage, message });
  },
);

const PAGE_NAMES =
  'a command\'s "command" must be one of "comment", "reply", "again", "passage", "names", "compact", "clear"';

test.each(["tree", "stop"])(
  "Given %s, which the page may not give, when pageCommandOf reads it, then it refuses, naming the page's commands",
  (command) => {
    expect(thrown(() => sent(command, {}))).toEqual({
      type: WrongMessage,
      message: `${PAGE_NAMES}, not "${command}"`,
    });
  },
);

test("Given a command with no id, when pageCommandOf reads it, then it refuses, naming the id", () => {
  expect(thrown(() => pageCommandOf({ command: "clear", params: {} }))).toEqual({
    type: WrongMessage,
    message: `a command's "id" must be a command's id, not left out`,
  });
});

test("Given a command with no parameters, when pageCommandOf reads it, then it refuses, naming the parameters", () => {
  expect(thrown(() => pageCommandOf({ id: "c1", command: "clear" }))).toEqual({
    type: WrongMessage,
    message: `a command's "params" must be a JSON object, not left out`,
  });
});

test("Given every command that the mod pulls, when commandsOf reads them, then it gives each with what it carries, in order", () => {
  const commands = [
    { id: "c1", command: "comment", params: { ...LINES, comment: "Why?" } },
    { id: "c2", command: "reply", params: { ...LINES, thread: "c1", comment: "And now?" } },
    { id: "c3", command: "passage", params: PASSAGE },
    { id: "c4", command: "names", params: NAMES_ASKED },
    { id: "c5", command: "compact", params: {} },
    { id: "c6", command: "clear", params: {} },
    { id: "c1", command: "stop", params: { exchanges: ["c2"] } },
  ];
  expect<unknown>(commandsOf(commands)).toEqual(commands);
});

test("Given a command to send again, which the server pulls no command as, when commandsOf reads it, then it refuses, naming the commands it pulls", () => {
  const again = { id: "c1", command: "again", params: { exchange: "c0" } };
  expect(thrown(() => commandsOf([again]))).toEqual({
    type: WrongMessage,
    message:
      'a command\'s "command" must be one of "comment", "reply", "passage", "names", "compact", "clear", "stop", not "again"',
  });
});

test("Given no list, when commandsOf reads it, then it refuses, saying a list must come", () => {
  expect(thrown(() => commandsOf({}))).toEqual({
    type: WrongMessage,
    message: "the commands must be a list, not {}",
  });
});

test("Given the works to stop, when stopParamsOf reads them, then it gives them", () => {
  expect(stopParamsOf({ exchanges: ["c1", "c2"] })).toEqual({ exchanges: ["c1", "c2"] });
});

test("Given a comment that a worker took, when its result is read as taken, then it is", () => {
  expect(v.is(Taken, { taken: true })).toBe(true);
});

test("Given a refused command's result, when it is read as taken, then it isn't", () => {
  expect(v.is(Taken, { error: "no" })).toBe(false);
});

test("Given what Claude Code said to compact, when its result is read, then it is a slash command's", () => {
  expect(v.is(SlashRan, { text: "Compacted." })).toBe(true);
});

test("Given an object whose error is text, when whyRefused reads it, then it gives the error", () => {
  expect(whyRefused({ error: "no" })).toBe("no");
});

test("Given an object whose error is no text, when whyRefused reads it, then it gives no reason", () => {
  expect(whyRefused({ error: 1 })).toBeUndefined();
});

test("Given text, when whyRefused reads it, then it gives no reason", () => {
  expect(whyRefused("error")).toBeUndefined();
});

test("Given a work to stop whose id is no text, when stopParamsOf reads it, then it refuses, naming the list's form", () => {
  expect(thrown(() => stopParamsOf({ exchanges: [1] }))).toEqual({
    type: WrongMessage,
    message:
      'a stop\'s "exchanges" must be a list of the ids of comments and replies, not 1 at exchanges.0',
  });
});

test.each([
  [
    "stop",
    { exchanges: "c2" },
    'a stop\'s "exchanges" must be a list of the ids of comments and replies, not "c2"',
  ],
  [
    "reply",
    { comment: "And now?" },
    'a reply\'s "thread" must be the id of a thread on the page, not left out',
  ],
  ["reply", { thread: "t1", comment: " " }, `${COMMENT}, not " "`],
])(
  "Given a pulled %s of %j, when commandsOf reads it, then it refuses, naming what it must carry",
  (command, params, message) => {
    expect(thrown(() => commandsOf([{ id: "c1", command, params }]))).toEqual({
      type: WrongMessage,
      message,
    });
  },
);
