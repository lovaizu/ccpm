import { asked, reply, settle } from "../browser";
import { expect, test } from "bun:test";
import { flush } from "solid-js";
import { isSeen, keepOnly, see } from "../../../../src/state/seen";
import { keptView, restoreView } from "../../../../src/state/view";

test("Given an answer the user has seen, when the page asks, then it's seen and another isn't", () => {
  restoreView({ seen: ["a"] });
  flush();
  expect([isSeen("a"), isSeen("b")]).toEqual([true, false]);
});

test("Given answers seen, when the user sees one more and one again, then each is counted once and the server keeps them", async () => {
  restoreView({ seen: ["a"] });
  asked.length = 0;
  reply("PUT /api/view");
  see(["a", "b", "b"]);
  flush();
  await settle();
  expect([keptView().seen, asked.map((each) => each.body)]).toEqual([
    ["a", "b"],
    ['{"seen":["a","b"]}'],
  ]);
});

test("Given answers seen, when the user sees only those again, then the server is told nothing", async () => {
  restoreView({ seen: ["a"] });
  asked.length = 0;
  see(["a"]);
  await settle();
  expect(asked).toEqual([]);
});

test("Given answers seen of threads now gone, when the page keeps only those of the threads it shows, then the others are forgotten", async () => {
  restoreView({ seen: ["a", "gone"] });
  asked.length = 0;
  reply("PUT /api/view");
  keepOnly(["a", "b"]);
  flush();
  await settle();
  expect([keptView().seen, asked.length]).toEqual([["a"], 1]);
});

test("Given every answer seen still shown, when the page keeps only those shown, then the server is told nothing", async () => {
  restoreView({ seen: ["a"] });
  asked.length = 0;
  keepOnly(["a"]);
  await settle();
  expect(asked).toEqual([]);
});
