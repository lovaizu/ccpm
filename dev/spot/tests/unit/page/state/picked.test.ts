import { asked, bodyOf, reply, settle } from "../browser";
import { mountAt } from "../router";
import { expect, test } from "bun:test";
import { flush } from "solid-js";
import { open, settle as settleResult } from "../../../../src/state/commands";
import {
  headingOn,
  landed,
  useCloseFile,
  useFileLinks,
  useKeptPick,
  usePicked,
} from "../../../../src/state/picked";
import { keptView, restoreView } from "../../../../src/state/view";

const TREE = JSON.parse(bodyOf("POST /api/commands, tree")).id as string;

test("Given an address that names a file, when the page reads it and the user picks another, then it gives the first, then the other, which the address names", async () => {
  let picked: () => string | undefined = () => undefined;
  let pick: (path: string) => void = () => {};
  const history = await mountAt("/?path=a.md", () => {
    [picked, pick] = usePicked();
  });
  const first = picked();
  pick("docs/b c.md");
  flush();
  await settle();
  expect([first, picked(), history.get()]).toEqual(["a.md", "docs/b c.md", "/?path=docs%2Fb+c.md"]);
});

test("Given an address that names a file twice, when the page reads it, then it names none", async () => {
  let picked: () => string | undefined = () => "x";
  await mountAt("/?path=a.md&path=b.md", () => {
    [picked] = usePicked();
  });
  expect(picked()).toBeUndefined();
});

test("Given a file open with a card, when the user closes it, then the address names none and the page keeps no file and no card", async () => {
  restoreView({ seen: [], picked: "a.md", open: { kind: "form" } });
  reply("PUT /api/view");
  let close: () => void = () => {};
  const history = await mountAt("/?path=a.md", () => {
    close = useCloseFile();
  });
  close();
  flush();
  await settle();
  expect([history.get(), keptView()]).toEqual(["/", { seen: [] }]);
});

test("Given a restored page whose address names the file kept, when the kept pick is followed, then nothing changes", async () => {
  restoreView({ seen: [], picked: "a.md" });
  asked.length = 0;
  const history = await mountAt("/?path=a.md", useKeptPick);
  expect([history.get(), asked]).toEqual(["/?path=a.md", []]);
});

test("Given a restored page whose address names another file, when the kept pick is followed, then the page keeps that file, with no card open", async () => {
  restoreView({ seen: [], picked: "a.md", open: { kind: "form" } });
  reply("PUT /api/view");
  await mountAt("/?path=b.md", useKeptPick);
  expect(keptView()).toEqual({ seen: [], picked: "b.md" });
});

test("Given a restored page with no file kept and an address that names none, when the kept pick is followed, then it asks for nothing", async () => {
  restoreView({ seen: [] });
  asked.length = 0;
  const history = await mountAt("/", useKeptPick);
  expect([history.get(), asked]).toEqual(["/", []]);
});

// Follows the kept pick of `kept` at the address `/`, the repository's files being `paths`.
async function keptPickWith(kept: string, paths: unknown) {
  restoreView({ seen: [], picked: kept });
  open();
  reply("POST /api/commands, tree", "PUT /api/view");
  const history = await mountAt("/", useKeptPick);
  settleResult(TREE, paths);
  await settle();
  return history;
}

test("Given a file kept that's still in the repository, when the address names none, then the address names the kept file in place of the one in history", async () => {
  const history = await keptPickWith("a.md", { paths: ["a.md", "b.md"] });
  const named = history.get();
  history.back();
  expect([named, history.get()]).toEqual(["/?path=a.md", "/?path=a.md"]);
});

test("Given a file kept that's gone from the repository, when the address names none, then the page lets it go with no card open", async () => {
  const history = await keptPickWith("gone.md", { paths: ["a.md"] });
  expect([history.get(), keptView()]).toEqual(["/", { seen: [] }]);
});

test("Given the repository's files that don't come, when the address names none, then the page keeps the file kept and the address names none", async () => {
  const history = await keptPickWith("a.md", { error: "spot: tree: git can't list the files" });
  expect([history.get(), keptView()]).toEqual(["/", { seen: [], picked: "a.md" }]);
});

test("Given the user picks a file while the repository's files come, when they come, then the address keeps the user's pick", async () => {
  restoreView({ seen: [], picked: "a.md" });
  open();
  reply("POST /api/commands, tree", "PUT /api/view");
  let pick: (path: string) => void = () => {};
  const history = await mountAt("/", () => {
    useKeptPick();
    [, pick] = usePicked();
  });
  pick("b.md");
  flush();
  await settle();
  settleResult(TREE, { paths: ["a.md", "b.md"] });
  await settle();
  expect(history.get()).toBe("/?path=b.md");
});

test("Given a link to a file of the repository, when the page gives its address, then it names the file and keeps the token", async () => {
  let links = { href: (path: string) => path };
  await mountAt("/", () => {
    links = useFileLinks();
  });
  expect(links.href("docs/a b.md")).toBe(`?path=docs%2Fa+b.md${location.hash}`);
});

test("Given a link to a heading of a file, when the user opens it, then the address names the file and the page waits to scroll to the heading on that file alone", async () => {
  let links: ReturnType<typeof useFileLinks> | undefined;
  const history = await mountAt("/", () => {
    links = useFileLinks();
  });
  links?.open("guide.md", "get-started");
  flush();
  await settle();
  expect([history.get(), headingOn("guide.md"), headingOn("other.md")]).toEqual([
    "/?path=guide.md",
    "get-started",
    undefined,
  ]);
});

test("Given a heading waiting, when the page has scrolled to it, then none waits", async () => {
  let links: ReturnType<typeof useFileLinks> | undefined;
  await mountAt("/", () => {
    links = useFileLinks();
  });
  links?.open("guide.md", "get-started");
  landed();
  flush();
  expect(headingOn("guide.md")).toBeUndefined();
});

test("Given a heading waiting, when the user opens a link to a file with no heading, then none waits", async () => {
  let links: ReturnType<typeof useFileLinks> | undefined;
  await mountAt("/", () => {
    links = useFileLinks();
  });
  links?.open("guide.md", "get-started");
  links?.open("other.md", undefined);
  flush();
  expect(headingOn("guide.md")).toBeUndefined();
});
