// What a card of questions to choose works out without drawing.
import type { Question } from "../../../../../plugins/spot/contract/thread";

export type Pick = { labels: string[]; written: string; isUnknown: boolean };

export const NOTHING: Pick = { labels: [], written: "", isUnknown: false };

export const UNKNOWN: Pick = { labels: [], written: "", isUnknown: true };

export function withOption(question: Question, pick: Pick, label: string): Pick {
  if (!question.multiSelect) return { labels: [label], written: "", isUnknown: false };
  const labels = pick.labels.includes(label)
    ? pick.labels.filter((each) => each !== label)
    : [...pick.labels, label];
  return { labels, written: pick.written, isUnknown: false };
}

export function withWritten(question: Question, pick: Pick, written: string): Pick {
  return { labels: question.multiSelect ? pick.labels : [], written, isUnknown: false };
}

export function withUnknown(pick: Pick): Pick {
  return pick.isUnknown ? NOTHING : UNKNOWN;
}

function answerOf(question: Question, pick: Pick, unknown: string): string | undefined {
  if (pick.isUnknown) return unknown;
  const picked = question.options
    .map((option) => option.label)
    .filter((label) => pick.labels.includes(label));
  const written = pick.written.trim();
  const parts = written === "" ? picked : [...picked, written];
  return parts.length === 0 ? undefined : parts.join(", ");
}

export function replyOf(questions: Question[], picks: Pick[], unknown: string): string | undefined {
  const lines: string[] = [];
  for (const [index, question] of questions.entries()) {
    const answer = answerOf(question, picks[index] ?? NOTHING, unknown);
    if (answer === undefined) return undefined;
    lines.push(questions.length === 1 ? answer : `${question.question}: ${answer}`);
  }
  return lines.join("\n");
}
