import goldenPath from "./recorded/golden-path/claude-code-2.1.345.json" with { type: "json" };
import prDiff from "./recorded/pr-diff/claude-code-2.1.345.json" with { type: "json" };
import question from "./recorded/question/claude-code-2.1.345.json" with { type: "json" };
import * as v from "valibot";
import { parsed } from "../../../../plugins/spot/server/message";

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

const Recording = v.object({
  claudeCode: v.string(),
  model: v.string(),
  how: v.string(),
  works: v.array(Work),
});
export type Recording = v.InferOutput<typeof Recording>;

function recordingIn(json: unknown, slug: string): Recording {
  const message = `recorded/${slug}'s record must hold the works as record.ts writes them`;
  return parsed(Recording, json, message);
}

// The lane's width sends no message, so it takes the record of the golden path, on the same demo
// project.
const GOLDEN_PATH_RECORD = recordingIn(goldenPath, "golden-path");
const PR_DIFF_RECORD = recordingIn(prDiff, "pr-diff");
const RECORDINGS: Readonly<Record<string, Recording>> = {
  "golden-path": GOLDEN_PATH_RECORD,
  question: recordingIn(question, "question"),
  "pr-diff": PR_DIFF_RECORD,
  "pr-diff-rendered": PR_DIFF_RECORD,
  "lane-width": GOLDEN_PATH_RECORD,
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
