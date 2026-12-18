// The cases of hooks/conversation.ts, run by `claude plugin test`. Each body is empty and fails
// until the first task of development fills it from its title.
import { test } from "claude-code/testing";

test('Given the skill "up" of the plugin "pair", when calledOf reads it, then it gives "up"', () => {
  throw new Error("empty case 1 of conversation: the first task of development fills it");
});

test('Given the skill "pair:up" of the plugin "pair", when calledOf reads it, then it gives "up"', () => {
  throw new Error("empty case 2 of conversation: the first task of development fills it");
});

test('Given the skill "dn" of the plugin "pair", when calledOf reads it, then it gives "dn"', () => {
  throw new Error("empty case 3 of conversation: the first task of development fills it");
});

test('Given the skill "up" of the plugin "rn", and a skill of pair that is neither up nor dn, when calledOf reads each, then it gives undefined for each', () => {
  throw new Error("empty case 4 of conversation: the first task of development fills it");
});

test("Given a conversation that never saw /pair:up, when isUp asks, then it gives false", () => {
  throw new Error("empty case 5 of conversation: the first task of development fills it");
});

test('Given a conversation where markUp(true) ran, when isUp asks, then it gives true, and $.state.set was called with the mark and { lasts: "transcript" }', () => {
  throw new Error("empty case 6 of conversation: the first task of development fills it");
});

test("Given a conversation marked up where markUp(false) then ran, when isUp asks, then it gives false", () => {
  throw new Error("empty case 7 of conversation: the first task of development fills it");
});
