// What a card of questions to choose works out without drawing: how an option shows, its name apart
// from Claude Code's mark of the one it recommends, what the user picked for each question as they
// pick, and the answers that the picks give, in the form that the terminal's dialog gives them.
import type { Question } from "../../state/feedback";

/**
 * What the user picked for a question: the labels of the options picked, the answer they wrote,
 * and whether they said that they don't know.
 */
export type Pick = { labels: string[]; written: string; isUnknown: boolean };

/** A question that the user hasn't answered yet: no option picked, none written, and no "I don't know". */
export const NOTHING: Pick = { labels: [], written: "", isUnknown: false };

// The words that Claude Code ends the label of the option it recommends with, as AskUserQuestion
// has no field for a recommendation.
const RECOMMENDED = /\s*\(Recommended\)$/;

/**
 * Gives the name that the option of `label` shows, without the words `(Recommended)` at its end,
 * and whether Claude Code recommends it, as those words say.
 */
export function optionOf(label: string): { name: string; isRecommended: boolean } {
  return { name: label.replace(RECOMMENDED, ""), isRecommended: RECOMMENDED.test(label) };
}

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

/** What the user picked for a question once they say that they don't know: that alone. */
export const UNKNOWN: Pick = { labels: [], written: "", isUnknown: true };

/**
 * Gives what the user picked for a question once they press "I don't know": where `pick` doesn't
 * say it, that alone, in place of the options picked and what they wrote; where it does, as when
 * they untick it on a question that takes several, nothing, so that the question has no answer.
 */
export function withUnknown(pick: Pick): Pick {
  return pick.isUnknown ? NOTHING : UNKNOWN;
}

/**
 * Gives the answer that `pick` gives `question`, as the terminal's dialog gives it: `unknown`, the
 * words of "I don't know" in the page's language, where the user said so; else the labels picked,
 * in the order of the question's options, then what they wrote, its spaces at either end left off,
 * joined by `, `; or undefined where that's nothing.
 */
export function answerOf(question: Question, pick: Pick, unknown: string): string | undefined {
  if (pick.isUnknown) return unknown;
  const picked = question.options
    .map((option) => option.label)
    .filter((label) => pick.labels.includes(label));
  const written = pick.written.trim();
  const parts = written === "" ? picked : [...picked, written];
  return parts.length === 0 ? undefined : parts.join(", ");
}

/**
 * Gives each question's text of `questions` mapped to the answer that its pick of `picks`, in the
 * same order, gives it, as answerOf gives it; or undefined while any question has no answer, or no
 * pick, so that the card is sent only once every question is answered.
 */
export function answersOf(
  questions: Question[],
  picks: Pick[],
  unknown: string,
): Record<string, string> | undefined {
  const answers: Record<string, string> = {};
  for (const [index, question] of questions.entries()) {
    const answer = answerOf(question, picks[index] ?? NOTHING, unknown);
    if (answer === undefined) return undefined;
    answers[question.question] = answer;
  }
  return answers;
}
