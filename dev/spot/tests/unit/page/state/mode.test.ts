import { settle } from "../browser";
import { mountAt } from "../router";
import { expect, test } from "bun:test";
import { flush } from "solid-js";
import { useMode, type Mode } from "../../../../src/state/mode";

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
