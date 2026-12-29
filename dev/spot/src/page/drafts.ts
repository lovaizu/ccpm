import { createSignal } from "solid-js";
import type { Thread } from "../../../../plugins/spot/contract/thread";
import type { Choices, Draft, DraftPlace } from "../features/feedback/feedback";

export type Drafts = { at(place: DraftPlace): Draft; forget(thread: Thread): void };

function keyOf(place: DraftPlace): string {
  if ("comment" in place) {
    return JSON.stringify(["comment", place.comment.path ?? null, place.comment.onDiff]);
  }
  if ("reply" in place) return JSON.stringify(["reply", place.reply.thread]);
  return JSON.stringify(["card", place.card.message]);
}

function makeDraft(): Draft {
  const [text, setText] = createSignal("");
  const [choices, setChoices] = createSignal<Choices>([]);
  return {
    text,
    write: (next) => setText(next),
    choices,
    choose: (next) => setChoices(() => next),
    clear() {
      setText("");
      setChoices([]);
    },
  };
}

export function makeDrafts(): Drafts {
  const drafts = new Map<string, Draft>();
  const at = (place: DraftPlace) => {
    const key = keyOf(place);
    const draft = drafts.get(key) ?? makeDraft();
    drafts.set(key, draft);
    return draft;
  };
  const drop = (place: DraftPlace) => {
    const key = keyOf(place);
    drafts.get(key)?.clear();
    drafts.delete(key);
  };
  return {
    at,
    forget(thread) {
      drop({ reply: { thread: thread.id } });
      for (const { messages = [] } of thread.exchanges) {
        for (const { id } of messages) drop({ card: { message: id } });
      }
    },
  };
}
