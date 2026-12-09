import { asked, notices, reply, settle } from "../browser";
import { expect, test } from "bun:test";
import { flush } from "solid-js";
import { isRestored, keepView, keptView, restoreView, viewNow } from "../../../../src/state/view";
import { thrown } from "../../thrown";

test("Given a view that isn't one, when the page takes it as what the server kept, then it refuses, saying it can't read it", () => {
  const bad = [
    null,
    { seen: "a" },
    { seen: [1] },
    { seen: [], picked: 1 },
    { seen: [], open: "form" },
    { seen: [], rendered: "yes" },
    { seen: [], mode: "local" },
  ];
  expect(bad.map((value) => thrown(() => restoreView(value)))).toEqual(
    bad.map(() => ({
      type: Error,
      message: "spot: the server sent a view state that the page can't read",
    })),
  );
});

test("Given what the server kept, when the page takes it, then the page stands there and is restored", () => {
  const kept = {
    seen: ["c1"],
    picked: "README.md",
    open: { kind: "thread", id: "c1" },
    rendered: false,
    mode: "pr",
  };
  restoreView(kept);
  flush();
  expect([isRestored(), keptView(), viewNow()] as unknown).toEqual([true, kept, kept]);
});

test("Given a restored page, when two changes come in one moment, then both hold, a field set to undefined is left out, and the server keeps each in turn", async () => {
  restoreView({ seen: ["c1"], picked: "README.md" });
  asked.length = 0;
  reply("PUT /api/view", "PUT /api/view");
  keepView({ open: { kind: "form" } });
  keepView({ picked: undefined });
  flush();
  await settle();
  expect([keptView(), asked.map((each) => each.body)]).toEqual([
    { seen: ["c1"], open: { kind: "form" }, picked: undefined },
    [
      '{"seen":["c1"],"picked":"README.md","open":{"kind":"form"}}',
      '{"seen":["c1"],"open":{"kind":"form"}}',
    ],
  ]);
});

test("Given a restored page, when the server refuses a change, then the user is told why", async () => {
  restoreView({ seen: [] });
  reply("PUT /api/view, refused");
  keepView({ seen: ["x"] });
  await settle();
  expect((await notices()).at(-1)).toEqual({
    type: "error",
    title:
      'spot: the server returned 400: spot: a view\'s "seen" must be a list of the ids of comments and replies',
  });
});
