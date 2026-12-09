import { asked, reply, settle } from "../browser";
import { mountAt } from "../router";
import { expect, test } from "bun:test";
import { flush } from "solid-js";
import { useKeptMode, useMode, type Mode } from "../../../../src/state/mode";
import { keptView, restoreView } from "../../../../src/state/view";

// The mode at the address `url`, and the function that chooses another, under the router.
async function modeAt(url: string) {
  let mode: () => Mode = () => "local";
  let choose: (mode: Mode) => void = () => {};
  const history = await mountAt(url, () => {
    [mode, choose] = useMode();
  });
  return { mode: () => mode(), choose: (next: Mode) => choose(next), history };
}

test("Given an address that names no mode, when the page reads it, then it's Local", async () => {
  expect((await modeAt("/?path=a.md")).mode()).toBe("local");
});

test("Given an address that names PR, when the page reads it, then it's PR", async () => {
  expect((await modeAt("/?mode=pr")).mode()).toBe("pr");
});

test("Given an address that names another mode, when the page reads it, then it's Local", async () => {
  expect((await modeAt("/?mode=split")).mode()).toBe("local");
});

test("Given a file open in Local, when the user chooses PR, then it's PR and the address names PR and the same file", async () => {
  const { mode, choose, history } = await modeAt("/?path=a.md");
  choose("pr");
  flush();
  await settle();
  expect([mode(), history.get()]).toEqual(["pr", "/?path=a.md&mode=pr"]);
});

test("Given PR, when the user chooses Local, then it's Local and the address names no mode", async () => {
  const { mode, choose, history } = await modeAt("/?path=a.md&mode=pr");
  choose("local");
  flush();
  await settle();
  expect([mode(), history.get()]).toEqual(["local", "/?path=a.md"]);
});

test("Given a restored page that kept PR, when the address names no mode, then the address names PR in place of the one in history", async () => {
  restoreView({ seen: [], picked: "a.md", mode: "pr" });
  asked.length = 0;
  const history = await mountAt("/?path=a.md", useKeptMode);
  const named = history.get();
  history.back();
  expect([named, history.get(), asked]).toEqual(["/?path=a.md&mode=pr", "/?path=a.md&mode=pr", []]);
});

test("Given a restored page that kept no mode, when the address names none, then nothing changes", async () => {
  restoreView({ seen: [] });
  asked.length = 0;
  const history = await mountAt("/", useKeptMode);
  expect([history.get(), asked]).toEqual(["/", []]);
});

test("Given a restored page that kept PR, when the address names PR, then nothing changes", async () => {
  restoreView({ seen: [], mode: "pr" });
  asked.length = 0;
  const history = await mountAt("/?mode=pr", useKeptMode);
  expect([history.get(), asked]).toEqual(["/?mode=pr", []]);
});

test("Given a restored page that kept no mode, when the address names PR, then the page keeps PR", async () => {
  restoreView({ seen: [], picked: "a.md" });
  reply("PUT /api/view");
  await mountAt("/?path=a.md&mode=pr", useKeptMode);
  expect(keptView()).toEqual({ seen: [], picked: "a.md", mode: "pr" });
});

test("Given a page opened in the PR it kept, when the user chooses Local, then the address names no mode and the page keeps none", async () => {
  restoreView({ seen: [], mode: "pr" });
  reply("PUT /api/view");
  let choose: (mode: Mode) => void = () => {};
  const history = await mountAt("/", () => {
    useKeptMode();
    [, choose] = useMode();
  });
  choose("local");
  flush();
  await settle();
  expect([history.get(), keptView()]).toEqual(["/", { seen: [], mode: undefined }]);
});
