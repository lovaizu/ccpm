import { asked, notices, reply, settle } from "../browser";
import { expect, test } from "bun:test";
import { flush } from "solid-js";
import { isRestored, keepView, keptView, restoreView, viewOf } from "../../../../src/state/view";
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
  expect(bad.map((value) => thrown(() => viewOf(value)))).toEqual(
    bad.map(() => ({
      type: Error,
      message: "spot: the server sent a view state that the page can't read",
    })),
  );
});

test("Given what the server kept, when the page takes it, then the page stands there and is restored", () => {
  const kept: Parameters<typeof restoreView>[0] = {
    seen: ["c1"],
    picked: "README.md",
    open: { kind: "thread", id: "c1" },
    rendered: false,
    mode: "pr",
  };
  restoreView(kept);
  flush();
  expect([isRestored(), keptView()] as unknown).toEqual([true, kept]);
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

test("Given a change not yet shown, when a change given a function comes in the same moment, then it starts from the first, and the server keeps each in turn", async () => {
  restoreView({ seen: ["c1"] });
  asked.length = 0;
  reply("PUT /api/view", "PUT /api/view");
  keepView({ seen: ["c1", "c2"] });
  keepView(({ seen }) => ({ seen: [...seen, "c3"] }));
  flush();
  await settle();
  expect([keptView(), asked.map((each) => each.body)]).toEqual([
    { seen: ["c1", "c2", "c3"] },
    ['{"seen":["c1","c2"]}', '{"seen":["c1","c2","c3"]}'],
  ]);
});

test("Given a page whose view the server's kept view takes in the same moment, when the user stands somewhere, then the server keeps it", async () => {
  asked.length = 0;
  reply("PUT /api/view");
  restoreView({ seen: [] });
  keepView({ picked: "a.md" });
  flush();
  await settle();
  expect(asked.map((each) => each.body)).toEqual(['{"seen":[],"picked":"a.md"}']);
});

test("Given a restored page, when the server refuses a change, then the user is told why", async () => {
  restoreView({ seen: [] });
  reply("PUT /api/view, refused");
  keepView({ seen: ["x"] });
  await settle();
  expect((await notices()).at(-1)).toEqual({
    type: "error",
    title:
      'spot: the server returned 400: spot: a view\'s "seen" must be a list of the ids of messages',
  });
});
