// What a card of questions to choose works out without drawing: the user's picks, the answers that
// they give, and the reply that sends them.
import type { Question } from "../../state/feedback";

/**
 * What the user picked for a question: the labels of the options picked, the answer they wrote,
 * and whether they said that they don't know.
 */
export type Pick = { labels: string[]; written: string; isUnknown: boolean };

/** What the user picked for a question that they haven't answered yet. */
export const NOTHING: Pick = { labels: [], written: "", isUnknown: false };

/** What the user picked for a question once they say that they don't know. */
export const UNKNOWN: Pick = { labels: [], written: "", isUnknown: true };

/**
 * Gives what the user picked for `question` once they press the option of `label`: for a question
 * that takes several, that option added, or taken out where `pick` holds it, beside what they wrote;
 * for any other, that option alone, in place of what they wrote. Either way, no "I don't know".
 */
export function withOption(question: Question, pick: Pick, label: string): Pick {
  if (!question.multiSelect) return { labels: [label], written: "", isUnknown: false };
  const labels = pick.labels.includes(label)
    ? pick.labels.filter((each) => each !== label)
    : [...pick.labels, label];
  return { labels, written: pick.written, isUnknown: false };
}

/**
 * Gives what the user picked for `question` once they write `written` as their own answer: for a
 * question that takes several, beside the options picked; for any other, in place of the option
 * picked. Either way, no "I don't know".
 */
export function withWritten(question: Question, pick: Pick, written: string): Pick {
  return { labels: question.multiSelect ? pick.labels : [], written, isUnknown: false };
}

/**
 * Gives what the user picked for a question once they press "I don't know": where `pick` doesn't
 * say it, that alone, in place of the options picked and what they wrote; where it does, as when
 * they untick it on a question that takes several, nothing, so that the question has no answer.
 */
export function withUnknown(pick: Pick): Pick {
  return pick.isUnknown ? NOTHING : UNKNOWN;
}

/**
 * Gives the answer that `pick` gives `question`: `unknown`, the words of "I don't know" in the
 * page's language, where the user said so; else the labels picked,
 * in the order of the question's options, then what they wrote, its spaces at either end left off,
 * joined by `, `; or undefined where that's nothing.
 */
function answerOf(question: Question, pick: Pick, unknown: string): string | undefined {
  if (pick.isUnknown) return unknown;
  const picked = question.options
    .map((option) => option.label)
    .filter((label) => pick.labels.includes(label));
  const written = pick.written.trim();
  const parts = written === "" ? picked : [...picked, written];
  return parts.length === 0 ? undefined : parts.join(", ");
}

/**
 * Gives the text of the reply that answers `questions` by `picks`, in the same order, each answer
 * as answerOf gives it: to one question, its answer alone; to several, each question's text and its
 * answer, `<question>: <answer>`, a line each; or undefined while any question has no answer, or no
 * pick, so that the card is sent only once every question is answered.
 */
export function replyOf(questions: Question[], picks: Pick[], unknown: string): string | undefined {
  const lines: string[] = [];
  for (const [index, question] of questions.entries()) {
    const answer = answerOf(question, picks[index] ?? NOTHING, unknown);
    if (answer === undefined) return undefined;
    lines.push(questions.length === 1 ? answer : `${question.question}: ${answer}`);
  }
  return lines.join("\n");
}
