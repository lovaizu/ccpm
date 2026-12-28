import { notices, settle } from "../browser";
import { mountAt } from "../router";
import { expect, test } from "bun:test";
import { flush } from "solid-js";
import type { View } from "../../../../../../plugins/spot/contract/view";
import { type IsFile, makeView, type ViewState } from "../../../../src/page/view";

const never: IsFile = () => new Promise(() => {});

async function viewAt(url: string, kept: View = { seen: [] }, isFile: IsFile = never) {
  const sent: View[] = [];
  let made: ViewState | undefined;
  const history = await mountAt(url, () => {
    made = makeView(kept, (view) => sent.push(view), isFile);
  });
  if (made === undefined) throw new Error("the route rendered nothing");
  const view = made;
  const act = async (does: (view: ViewState) => void) => {
    does(view);
    flush();
    await settle();
    flush();
  };
  return { view, sent, history, act };
}

test("Given an address that names a file, when the page reads it and the user picks another, then it gives the first, then the other, which the address names", async () => {
  const { view, history, act } = await viewAt("/?path=a.md");
  const first = view.picked();
  await act(({ pick }) => pick("docs/b c.md"));
  expect([first, view.picked(), history.get()]).toEqual([
    "a.md",
    "docs/b c.md",
    "/?path=docs%2Fb+c.md",
  ]);
});

test("Given an address that names a file twice, when the page reads it, then it names none", async () => {
  expect((await viewAt("/?path=a.md&path=b.md")).view.picked()).toBeUndefined();
});

test.each([
  ["no mode", "/?path=a.md", "local"],
  ["PR", "/?mode=pr", "pr"],
  ["another mode", "/?mode=split", "local"],
])("Given an address that names %s, when the page reads it, then it's %s", async (_, url, mode) => {
  expect((await viewAt(url)).view.mode()).toBe(mode === "pr" ? "pr" : "local");
});

test("Given a file open in Local, when the user chooses PR and then Local, then the address names each mode and the same file, and the server keeps each", async () => {
  const { view, sent, history, act } = await viewAt("/?path=a.md", { seen: [], picked: "a.md" });
  await act(({ chooseMode }) => chooseMode("pr"));
  const inPr = [view.mode(), history.get()];
  await act(({ chooseMode }) => chooseMode("local"));
  expect([inPr, view.mode(), history.get(), sent]).toEqual([
    ["pr", "/?path=a.md&mode=pr"],
    "local",
    "/?path=a.md",
    [
      { seen: [], picked: "a.md", mode: "pr" },
      { seen: [], picked: "a.md" },
    ],
  ]);
});

test("US10. Given the server kept PR, when the address names no mode, then the address names PR in place of the one in history, and the server is told nothing", async () => {
  const { sent, history } = await viewAt("/?path=a.md", { seen: [], picked: "a.md", mode: "pr" });
  const named = history.get();
  history.back();
  expect([named, history.get(), sent]).toEqual(["/?path=a.md&mode=pr", "/?path=a.md&mode=pr", []]);
});

test("Given a page opened in the PR it kept, when the user chooses Local, then the address names no mode and the page keeps none", async () => {
  const { sent, history, act } = await viewAt("/", { seen: [], mode: "pr" });
  await act(({ chooseMode }) => chooseMode("local"));
  expect([history.get(), sent.at(-1)]).toEqual(["/", { seen: [] }]);
});

test("Given a file open with a card, when the user closes it, then the address names none and the page keeps no file and no card", async () => {
  const kept: View = { seen: [], picked: "a.md", open: { kind: "form" } };
  const { sent, history, act } = await viewAt("/?path=a.md", kept);
  await act(({ close }) => close());
  expect([history.get(), sent.at(-1)]).toEqual(["/", { seen: [] }]);
});

test("US10. Given a file kept with a card, when the address names that file, then its card is open and the server is told nothing", async () => {
  const kept: View = { seen: [], picked: "a.md", open: { kind: "form" } };
  const { view, sent } = await viewAt("/?path=a.md", kept);
  expect([view.card(), sent]).toEqual([{ kind: "form" }, []]);
});

test("Given a file kept with a card, when the address names another file, then no card is open and the page keeps that file", async () => {
  const kept: View = { seen: [], picked: "a.md", open: { kind: "form" } };
  const { view, sent } = await viewAt("/?path=b.md", kept);
  expect([view.card(), sent]).toEqual([undefined, [{ seen: [], picked: "b.md" }]]);
});

test("Given a card open and Translate on, when the user picks another file and then the first again, then no card is open and Translate is off", async () => {
  const { view, act } = await viewAt("/?path=a.md");
  await act(({ setCard, setTranslated }) => {
    setCard({ kind: "form" });
    setTranslated(true);
  });
  const before = [view.card(), view.translated()];
  await act(({ pick }) => pick("b.md"));
  await act(({ pick }) => pick("a.md"));
  expect([before, view.card(), view.translated()]).toEqual([
    [{ kind: "form" }, true],
    undefined,
    false,
  ]);
});

test("Given Translate on, when the user turns to PR, then Translate is off", async () => {
  const { view, act } = await viewAt("/?path=a.md");
  await act(({ setTranslated }) => setTranslated(true));
  await act(({ chooseMode }) => chooseMode("pr"));
  expect(view.translated()).toBe(false);
});

test("US10. Given the rendered view, when the user turns to the source, then the server keeps that", async () => {
  const { view, sent, act } = await viewAt("/");
  const first = view.rendered();
  await act(({ setRendered }) => setRendered(false));
  expect([first, view.rendered(), sent]).toEqual([true, false, [{ seen: [], rendered: false }]]);
});

test("Given no file kept and an address that names none, when the page opens, then it asks for nothing", async () => {
  const asked: string[] = [];
  const { history } = await viewAt("/", { seen: [] }, async (path) => {
    asked.push(path);
    return true;
  });
  expect([history.get(), asked]).toEqual(["/", []]);
});

const KEPT: View = { seen: [], picked: "a.md", open: { kind: "form" } };

test("Given a file kept with a card that's still in the repository, when the address names none, then no card is open while the page finds out, and the address then names the file in place of the one in history, with its card", async () => {
  const found = Promise.withResolvers<boolean>();
  const { view, sent, history, act } = await viewAt("/", KEPT, () => found.promise);
  const meanwhile = view.card();
  await act(() => found.resolve(true));
  const named = history.get();
  history.back();
  expect([meanwhile, named, history.get(), view.card(), sent]).toEqual([
    undefined,
    "/?path=a.md",
    "/?path=a.md",
    { kind: "form" },
    [],
  ]);
});

test("Given a file kept that's gone from the repository, when the address names none, then the page lets it go with no card open", async () => {
  const { view, sent, history } = await viewAt("/", KEPT, async () => false);
  expect([history.get(), view.card(), sent.at(-1)]).toEqual(["/", undefined, { seen: [] }]);
});

test("Given the repository's files that don't come, when the address names none, then the page keeps the file and its card, and the address names none", async () => {
  const before = (await notices()).length;
  const { sent, history } = await viewAt("/", KEPT, () => Promise.reject(new Error("git failed")));
  expect([history.get(), sent, (await notices()).length]).toEqual(["/", [], before]);
});

test("Given the user picks a file while the page finds out about the kept one, when the answer comes, then the address keeps the user's pick", async () => {
  const found = Promise.withResolvers<boolean>();
  const { history, act } = await viewAt("/", KEPT, () => found.promise);
  await act(({ pick }) => pick("b.md"));
  await act(() => found.resolve(true));
  expect(history.get()).toBe("/?path=b.md");
});

test("Given answers seen, when the user sees one more and one again, then each is counted once and the server keeps them", async () => {
  const { view, sent, act } = await viewAt("/", { seen: ["a"] });
  const before = [view.isSeen("a"), view.isSeen("b")];
  await act(({ see }) => see(["a", "b", "b"]));
  expect([before, view.isSeen("b"), sent]).toEqual([[true, false], true, [{ seen: ["a", "b"] }]]);
});

test("Given no answer seen, when the user sees one and then another in one moment, then the server is told both", async () => {
  const { view, sent, act } = await viewAt("/");
  await act(({ see }) => {
    see(["a"]);
    see(["b"]);
  });
  expect([view.isSeen("a"), view.isSeen("b"), sent]).toEqual([true, true, [{ seen: ["a", "b"] }]]);
});

test("Given a change that the server lacks, when the user sees an answer and the page sends what it holds in one moment, then the server is told that answer too", async () => {
  const { sent, act } = await viewAt("/");
  await act(({ see, resend }) => {
    see(["a"]);
    resend(["a"]);
  });
  expect(sent.at(-1)).toEqual({ seen: ["a"] });
});

test("US10. Given answers seen, when the user sees only those again, then the server is told nothing", async () => {
  const { sent, act } = await viewAt("/", { seen: ["a"] });
  await act(({ see }) => see(["a"]));
  expect(sent).toEqual([]);
});

const CUTS: Array<{ given: string; shown: string[]; then: View[] }> = [
  { given: "of threads now gone", shown: ["a", "b"], then: [{ seen: ["a"] }] },
  { given: "all still shown", shown: ["a", "gone"], then: [] },
];

test.each(CUTS)(
  "Given answers seen $given, when the page keeps only those of the threads it shows, then the server is told of each that's forgotten",
  async ({ shown, then }) => {
    const { sent, act } = await viewAt("/", { seen: ["a", "gone"] });
    await act(({ keepSeen }) => keepSeen(shown));
    expect(sent).toEqual(then);
  },
);

test("Given a change that the server lacks, when the page sends what it holds, then the server is told the whole view, the answers seen cut to those shown", async () => {
  const { sent, act } = await viewAt("/?path=a.md", { seen: ["a", "gone"], picked: "a.md" });
  await act(({ resend }) => resend(["a"]));
  expect(sent.at(-1)).toEqual({ seen: ["a"], picked: "a.md" });
});

test("Given a link to a file of the repository, when the page gives its address, then it names the file and keeps the token", async () => {
  const { view } = await viewAt("/");
  expect(view.links.newTabHref("docs/a b.md")).toBe(`?path=docs%2Fa+b.md${location.hash}`);
});

test("Given a link to a heading of a file, when the user opens it, then the address names the file and the page waits to scroll to the heading on that file alone, until it lands", async () => {
  const { view, history, act } = await viewAt("/");
  await act(({ links }) => links.open("guide.md", "get-started"));
  const waiting = [history.get(), view.headingOn("guide.md"), view.headingOn("other.md")];
  await act(({ landed }) => landed());
  expect([waiting, view.headingOn("guide.md")]).toEqual([
    ["/?path=guide.md", "get-started", undefined],
    undefined,
  ]);
});

test("Given a heading waiting, when the user opens a link to a file with no heading, then none waits", async () => {
  const { view, act } = await viewAt("/");
  await act(({ links }) => links.open("guide.md", "get-started"));
  await act(({ links }) => links.open("other.md", undefined));
  expect(view.headingOn("guide.md")).toBeUndefined();
});

test("US10. Given a view that the server gave with its fields in another order, when the page opens on it, then the server is told nothing", async () => {
  const { sent } = await viewAt("/?path=a.md", { picked: "a.md", rendered: false, seen: [] });
  expect(sent).toEqual([]);
});
