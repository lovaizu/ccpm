import { isDeepStrictEqual } from "node:util";
import goldenPath from "./recorded/golden-path/claude-code-2.1.345.json" with { type: "json" };
import prDiff from "./recorded/pr-diff/claude-code-2.1.345.json" with { type: "json" };
import question from "./recorded/question/claude-code-2.1.345.json" with { type: "json" };
import replies from "../../video/replies.json" with { type: "json" };
import stays from "./recorded/stays/claude-code-2.1.358.json" with { type: "json" };
import * as v from "valibot";
import { parsed } from "../../../../plugins/spot/contract/message";

const Step = v.union([
  v.object({
    after: v.number(),
    post: v.picklist(["/states", "/messages", "/endings", "/permissions"]),
    body: v.record(v.string(), v.unknown()),
  }),
  v.object({ after: v.number(), files: v.record(v.string(), v.string()) }),
]);
export type Step = v.InferOutput<typeof Step>;

const Work = v.object({
  name: v.string(),
  agent: v.string(),
  asked: v.string(),
  steps: v.array(Step),
  note: v.string(),
});
export type Work = v.InferOutput<typeof Work>;

const Answer = v.object({
  command: v.picklist(["passage", "names"]),
  asked: v.record(v.string(), v.unknown()),
  parts: v.array(v.unknown()),
  result: v.unknown(),
});
export type Answer = v.InferOutput<typeof Answer>;

const Recording = v.object({
  claudeCode: v.string(),
  model: v.string(),
  how: v.string(),
  works: v.array(Work),
  answers: v.optional(v.array(Answer)),
});
export type Recording = v.InferOutput<typeof Recording>;

function recordingIn(json: unknown, slug: string): Recording {
  const message = `recorded/${slug}'s record must hold the works as record.ts writes them`;
  return parsed(Recording, json, message);
}

const GOLDEN_PATH_RECORD = recordingIn(goldenPath, "golden-path");
const PR_DIFF_RECORD = recordingIn(prDiff, "pr-diff");
const QUESTION_RECORD = recordingIn(question, "question");
const STAYS_RECORD = recordingIn(stays, "stays");
const REPLIES_RECORD = recordingIn(
  { ...replies, answers: replies.translated.answers },
  "video's replies",
);
const LAYOUT_RECORD: Recording = {
  ...GOLDEN_PATH_RECORD,
  works: [...GOLDEN_PATH_RECORD.works, ...QUESTION_RECORD.works, ...PR_DIFF_RECORD.works],
  answers: REPLIES_RECORD.answers,
};
const RECORDINGS: Readonly<Record<string, Recording>> = {
  "golden-path": GOLDEN_PATH_RECORD,
  question: QUESTION_RECORD,
  "pr-diff": PR_DIFF_RECORD,
  "pr-diff-rendered": PR_DIFF_RECORD,
  "pr-diff-html": GOLDEN_PATH_RECORD,
  "lane-width": GOLDEN_PATH_RECORD,
  "html-file": GOLDEN_PATH_RECORD,
  "json-file": GOLDEN_PATH_RECORD,
  draft: GOLDEN_PATH_RECORD,
  stays: STAYS_RECORD,
  return: REPLIES_RECORD,
  translation: REPLIES_RECORD,
  cards: REPLIES_RECORD,
  layout: LAYOUT_RECORD,
};

export function recordingOf(slug: string): Recording {
  const recording = RECORDINGS[slug];
  if (recording === undefined) throw new Error(`no record holds the works of the case ${slug}`);
  return recording;
}

export function workOf(recording: Recording, name: string): Work {
  const work = recording.works.find((each) => each.name === name);
  if (work === undefined) throw new Error(`the record holds no work on the ${name}`);
  return work;
}

export function workTo(recording: Recording, agent: string, asked: string): Work | undefined {
  return recording.works.find((work) => work.agent === agent && work.asked === asked);
}

export function workerOf(recording: Recording, prompt: string): string | undefined {
  return recording.works.find((work) => work.asked === prompt)?.agent;
}

const STAND_IN = "<demo project>";

export function inProject(body: Record<string, unknown>, project: string): Record<string, unknown> {
  const written = JSON.stringify(body).replaceAll(STAND_IN, JSON.stringify(project).slice(1, -1));
  return v.parse(v.record(v.string(), v.unknown()), JSON.parse(written));
}

export function answerTo(
  recording: Recording,
  command: string,
  asked: unknown,
): Answer | undefined {
  return recording.answers?.find(
    (each) => each.command === command && isDeepStrictEqual(each.asked, asked),
  );
}
