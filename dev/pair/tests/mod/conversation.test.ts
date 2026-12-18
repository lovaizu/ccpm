// The cases of hooks/conversation.ts, run by `claude plugin test`. Each body is a return marked
// TODO(rn@ccpm) until the first task of development fills it from its title; the kit has no skip.
import { test } from "claude-code/testing";

test('Given the skill "up" of the plugin "pair", when calledOf reads it, then it gives "up"', () => {
  // TODO(rn@ccpm): the first task of development fills case 1 of conversation from its title.
  return;
});

test('Given the skill "pair:up" of the plugin "pair", when calledOf reads it, then it gives "up"', () => {
  // TODO(rn@ccpm): the first task of development fills case 2 of conversation from its title.
  return;
});

test('Given the skill "dn" of the plugin "pair", when calledOf reads it, then it gives "dn"', () => {
  // TODO(rn@ccpm): the first task of development fills case 3 of conversation from its title.
  return;
});

test('Given the skill "up" of the plugin "rn", and a skill of pair that is neither up nor dn, when calledOf reads each, then it gives undefined for each', () => {
  // TODO(rn@ccpm): the first task of development fills case 4 of conversation from its title.
  return;
});

test("Given a conversation that never saw /pair:up, when isUp asks, then it gives false", () => {
  // TODO(rn@ccpm): the first task of development fills case 5 of conversation from its title.
  return;
});

test('Given a conversation where markUp(true) ran, when isUp asks, then it gives true, and $.state.set was called with the mark and { lasts: "transcript" }', () => {
  // TODO(rn@ccpm): the first task of development fills case 6 of conversation from its title.
  return;
});

test("Given a conversation marked up where markUp(false) then ran, when isUp asks, then it gives false", () => {
  // TODO(rn@ccpm): the first task of development fills case 7 of conversation from its title.
  return;
});
