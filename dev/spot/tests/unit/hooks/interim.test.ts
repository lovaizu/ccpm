import { expect, test } from "bun:test";
import { interimAsk, interimText } from "../../../../../plugins/spot/hooks/interim";
import { resultOf } from "./engine";

test("Given the page's prompt, when the fork's question is made of it, then the prompt stands quoted between the ask and the rules, a blank line as > alone", () => {
  expect(interimAsk("A reply from spot on a.md (x):\n\nChange it.")).toBe(
    [
      "While you're at work on the turn above, this comment came in from spot's page. It waits until that turn ends:",
      "> A reply from spot on a.md (x):\n>\n> Change it.",
      "You have no tools here. Answer the user straight away, without thinking it over, in one or two short sentences of plain text in the language of the comment, speaking as yourself in the first person: say what you're busy with now, and that you'll answer the comment once that's done. Don't answer the comment itself.",
    ].join("\n\n"),
  );
});

test("Given the fork's answer, when its text for the thread is read, then it is the answer's text", () => {
  const forked = resultOf("model.fork, answered");
  expect(interimText(forked)).toBe(forked.text.trim());
});

test("Given an answer of spaces alone, when its text for the thread is read, then there is none", () => {
  expect(interimText({ ...resultOf("model.fork, answered"), text: " \n" })).toBeUndefined();
});

test("Given a session with nothing to fork, when the fork's text for the thread is read, then there is none", () => {
  expect(interimText(resultOf("model.fork, nothing to fork"))).toBeUndefined();
});
