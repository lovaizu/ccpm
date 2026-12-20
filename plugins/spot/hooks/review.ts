// How what was said on spot's page reads to Claude Code, so that the main loop and each worker read
// it in the same words.
import * as v from "../packages/valibot.js";
import type { Question } from "../server/choice";
import { jsonOf, parsed } from "../server/message";
import { Thread, type Said } from "../server/thread";
import { placeOf, selectedOf } from "./commands";

/**
 * One thing said in a thread, the user's or a worker's. `key` is the id of the user's comment or
 * reply, so that the one that a work is given apart can be left out by it.
 */
type Spoken = { key: string; words: string };

/** A thread of the review, and the part of its talk that goes to a reader. */
export type Talk = { thread: Thread; spoken: Spoken[] };

const REVIEW = "the server's review must be the list of the threads that it keeps";

function questionWords({ question, options, multiSelect, recommended }: Question): string {
  const asked = multiSelect
    ? `On a card, any of whose options the user may pick: ${question}`
    : `On a card: ${question}`;
  const listed = options.map(
    ({ label, description }) =>
      `- ${label}${description === "" ? "" : `: ${description}`}${label === recommended ? " (recommended)" : ""}`,
  );
  return [asked, ...listed].join("\n");
}

function wordsOf(said: Said): string {
  return "text" in said ? said.text : said.questions.map(questionWords).join("\n\n");
}

function spokenIn(thread: Thread): Spoken[] {
  return thread.exchanges.flatMap((exchange) => [
    { key: exchange.id, words: `<user>\n${exchange.comment}\n</user>` },
    ...(exchange.messages ?? []).map(({ id, ...said }) => ({
      key: `${exchange.id}/${id}`,
      words: `<worker>\n${wordsOf(said)}\n</worker>`,
    })),
  ]);
}

export function reviewOf(text: string): Talk[] {
  const threads = parsed(v.array(Thread), jsonOf(text, "the server's review"), REVIEW);
  return threads.map((thread) => ({ thread, spoken: spokenIn(thread) }));
}

// The parameters that hooks/commands.ts names a comment's place by, as server/threads.ts gives them.
function threadWords({ thread, spoken }: Talk): string {
  const params = {
    ...(thread.path !== undefined && { path: thread.path }),
    ...(thread.diff !== undefined && { diff: thread.diff }),
    ...thread.lines,
  };
  const where = placeOf("comment", params)?.where ?? "no file";
  const resolved = thread.resolved === true ? ", resolved" : "";
  const talk = spoken.map(({ words }) => words).join("\n\n");
  return `<thread>\nOn ${where}${resolved}.${selectedOf(params)}\n\n${talk}\n</thread>`;
}

// A thread whose talk the reader has all heard goes unsaid.
function reviewWords(review: Talk[]): string | undefined {
  const told = review.filter(({ spoken }) => spoken.length > 0);
  if (told.length === 0) return undefined;
  return `<review>\n${told.map(threadWords).join("\n\n")}\n</review>`;
}

/** What the main loop is told of the review as its conversation starts. */
export function reviewTold(review: Talk[]): string | undefined {
  const words = reviewWords(review);
  return words === undefined
    ? undefined
    : `What was said on spot's page in this working tree, each thread in the order it opened, its talk in the order said:\n\n${words}`;
}

export function withReview(prompt: string, review: Talk[]): string {
  const words = reviewWords(review);
  return words === undefined
    ? prompt
    : `What was said on spot's page before this comment, each thread in the order it opened, its talk in the order said:\n\n${words}\n\n${prompt}`;
}

export function withNews(reply: string, news: Talk[]): string {
  const words = reviewWords(news);
  return words === undefined
    ? reply
    : `What was said in spot's page's other threads since you last heard from the page:\n\n${words}\n\n${reply}`;
}

/** What the main loop is told of a worker's message, `where` absent for a thread on no file. */
export function messageTold(where: string | undefined, said: Said): string {
  return `spot's worker wrote in the thread on ${where ?? "no file"}:\n\n${wordsOf(said)}`;
}
