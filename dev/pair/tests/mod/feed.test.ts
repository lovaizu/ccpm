// The cases of hooks/feed.ts, run by `claude plugin test`. Each body is a return marked
// TODO(rn@ccpm) until the first task of development fills it from its title; the kit has no skip.
import { test } from "claude-code/testing";

test('Given a child that prints \'{"id":"1"}\\n{"id":\' and then \'"2"}\\n\', when the feed runs, then onLine gets \'{"id":"1"}\' and then \'{"id":"2"}\', the second only once its newline came', () => {
  // TODO(rn@ccpm): the first task of development fills case 1 of feed from its title.
  return;
});

test("Given a child that exits 0 after one line, when the clock advances 0, then command is asked again and a new child is spawned", () => {
  // TODO(rn@ccpm): the first task of development fills case 2 of feed from its title.
  return;
});

test("Given a child that exits with 0 or with 1 and no line, when the clock advances 1999 and then 1 more, then no new spawn after the first advance and one after the second, so that no crash loop spawns faster than every RESPAWN_MS", () => {
  // TODO(rn@ccpm): the first task of development fills case 3 of feed from its title.
  return;
});

test('Given a child that exits 1 three times saying "boom" and then once saying "bang", when the feed keeps running, then onTrouble is called once with { code: 1, said: "boom" } and once with "bang", and not for the repeats', () => {
  // TODO(rn@ccpm): the first task of development fills case 4 of feed from its title.
  return;
});

test("Given command rejects, when the feed starts, then onTrouble is called with its message, and no spawn happens until RESPAWN_MS has passed", () => {
  // TODO(rn@ccpm): the first task of development fills case 5 of feed from its title.
  return;
});

test("Given a running feed, when stop is called and the clock advances an hour, then the child is ended and no spawn follows", () => {
  // TODO(rn@ccpm): the first task of development fills case 6 of feed from its title.
  return;
});

test("Given a running feed with its child printing nothing, when restart is called, then the child is ended and command is asked again and a new child spawned at once, with no pause", () => {
  // TODO(rn@ccpm): the first task of development fills case 7 of feed from its title.
  return;
});
