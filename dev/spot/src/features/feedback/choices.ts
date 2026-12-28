import type { Question } from "../../../../../plugins/spot/contract/thread";

export type Choice = { labels: string[]; written: string; isUnknown: boolean };

export const NOTHING: Choice = { labels: [], written: "", isUnknown: false };

export const UNKNOWN: Choice = { labels: [], written: "", isUnknown: true };

export function withOption(question: Question, choice: Choice, label: string): Choice {
  if (!question.multiSelect) return { labels: [label], written: "", isUnknown: false };
  const labels = choice.labels.includes(label)
    ? choice.labels.filter((each) => each !== label)
    : [...choice.labels, label];
  return { labels, written: choice.written, isUnknown: false };
}

export function withWritten(question: Question, choice: Choice, written: string): Choice {
  return { labels: question.multiSelect ? choice.labels : [], written, isUnknown: false };
}

export function withUnknown(choice: Choice): Choice {
  return choice.isUnknown ? NOTHING : UNKNOWN;
}

function answerOf(question: Question, choice: Choice, unknown: string): string | undefined {
  if (choice.isUnknown) return unknown;
  const picked = question.options
    .map((option) => option.label)
    .filter((label) => choice.labels.includes(label));
  const written = choice.written.trim();
  const parts = written === "" ? picked : [...picked, written];
  return parts.length === 0 ? undefined : parts.join(", ");
}

export function replyOf(
  questions: Question[],
  choices: Choice[],
  unknown: string,
): string | undefined {
  const lines: string[] = [];
  for (const [index, question] of questions.entries()) {
    const answer = answerOf(question, choices[index] ?? NOTHING, unknown);
    if (answer === undefined) return undefined;
    lines.push(questions.length === 1 ? answer : `${question.question}: ${answer}`);
  }
  return lines.join("\n");
}
