import goldenPath from "./recorded/golden-path/claude-code-2.1.345.json" with { type: "json" };
import prDiff from "./recorded/pr-diff/claude-code-2.1.345.json" with { type: "json" };
import question from "./recorded/question/claude-code-2.1.345.json" with { type: "json" };

export type Step = { after: number } & (
  | { post: "/states" | "/messages" | "/endings" | "/permissions"; body: Record<string, unknown> }
  | { files: Record<string, string> }
);

export type Work = { name: string; agent: string; asked: string; steps: Step[]; note: string };

export type Recording = { claudeCode: string; model: string; how: string; works: Work[] };

// The lane's width sends no message, so it takes the record of the golden path, on the same demo
// project. TypeScript reads a work that changed no file as one whose files may name another's
// paths with no text, so each record is read in this form.
const RECORDINGS: Readonly<Record<string, Recording>> = {
  "golden-path": goldenPath as Recording,
  question: question as Recording,
  "pr-diff": prDiff as Recording,
  "pr-diff-rendered": prDiff as Recording,
  "lane-width": goldenPath as Recording,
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
