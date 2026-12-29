import "../browser";
import { expect, test } from "bun:test";
import { createRoot, flush } from "solid-js";
import type { DraftPlace } from "../../../../src/features/feedback/feedback";
import { makeDrafts } from "../../../../src/page/drafts";

const PLACES: DraftPlace[] = [
  { comment: { path: "a.md", onDiff: false } },
  { comment: { path: "a.md", onDiff: true } },
  { comment: { onDiff: false } },
  { reply: { thread: "t1" } },
  { card: { message: "m1" } },
];

function written() {
  const drafts = createRoot(makeDrafts);
  PLACES.forEach((place, index) => drafts.at(place).write(`text ${index}`));
  drafts
    .at({ card: { message: "m1" } })
    .choose([{ labels: ["Red"], written: "", isUnknown: false }]);
  flush();
  const texts = () => PLACES.map((place) => drafts.at(place).text());
  return { drafts, texts };
}

test("Given what's written at each place, when each place is read, then each keeps its own", () => {
  expect(written().texts()).toEqual(["text 0", "text 1", "text 2", "text 3", "text 4"]);
});

test("Given what's written at each place, when one is cleared, as once it's sent or cancelled, then only that one goes", () => {
  const { drafts, texts } = written();
  drafts.at({ comment: { path: "a.md", onDiff: false } }).clear();
  flush();
  expect(texts()).toEqual(["", "text 1", "text 2", "text 3", "text 4"]);
});

test("Given a reply and picks in a thread, when the thread is resolved, then they go and the rest stays", () => {
  const { drafts, texts } = written();
  drafts.forget({
    id: "t1",
    exchanges: [
      { id: "t1", comment: "?", state: "done", messages: [{ id: "m1", text: "." }] },
      { id: "r1", comment: "And?", state: "waiting" },
    ],
  });
  flush();
  expect([texts(), drafts.at({ card: { message: "m1" } }).choices()]).toEqual([
    ["text 0", "text 1", "text 2", "", ""],
    [],
  ]);
});
