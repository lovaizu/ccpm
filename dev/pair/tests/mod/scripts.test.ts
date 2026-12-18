// The cases of hooks/scripts.ts, run by `claude plugin test`. Each body is empty and fails
// until the first task of development fills it from its title.
import { test } from "claude-code/testing";

test('Given the plugin\'s root and a hook environment that carries CLAUDE_PLUGIN_DATA, when wait asks for its command, then it gives argv ["python3", "<root>/domain/scripts/sessions", "notice", "wait"] and the hook environment as env', () => {
  throw new Error("empty case 1 of scripts: the first task of development fills it");
});

test('Given two repositories, when watch asks for its command, then it gives argv ["python3", "<root>/domain/scripts/ci", "pulls", "watch", first, second] in the order given', () => {
  throw new Error("empty case 2 of scripts: the first task of development fills it");
});

test("Given no repository, when watch asks for its command, then it rejects naming that a watch needs a repository, and spawns nothing", () => {
  throw new Error("empty case 3 of scripts: the first task of development fills it");
});

test('Given two ids, when raiseOpen runs, then it runs "sessions notice raise-open" with the two ids as arguments, and resolves on exit 0', () => {
  throw new Error("empty case 4 of scripts: the first task of development fills it");
});

test('Given a trouble\'s text, when raiseTrouble runs, then it runs "sessions notice trouble" with the text on stdin, and resolves on exit 0', () => {
  throw new Error("empty case 5 of scripts: the first task of development fills it");
});

test('Given handed notices, when reopen runs, then it runs "sessions notice reopen" and resolves on exit 0', () => {
  throw new Error("empty case 6 of scripts: the first task of development fills it");
});

test("Given each of reopen, raiseOpen, raiseTrouble, nextPoint, glance, repositories, and open, run where its script exits with 1 or with 2, when it runs, then it rejects with the script's stderr, so that no result passes as no trouble", () => {
  throw new Error("empty case 7 of scripts: the first task of development fills it");
});

test('Given the points script prints nothing, when nextPoint(false) runs, then it resolves undefined, with no "--again" in its argv', () => {
  throw new Error("empty case 8 of scripts: the first task of development fills it");
});

test("Given the points script prints one point's JSON line, when nextPoint(false) runs, then it resolves that Point whole", () => {
  throw new Error("empty case 9 of scripts: the first task of development fills it");
});

test('Given a script that prints a point, when nextPoint(true) runs, then its argv holds "--again" after "points next"', () => {
  throw new Error("empty case 10 of scripts: the first task of development fills it");
});

test("Given the sessions script prints two glance lines, when glance runs, then it resolves two PieceLine in order", () => {
  throw new Error("empty case 11 of scripts: the first task of development fills it");
});

test("Given records piece list prints two pieces of one repository and one of another, when repositories runs, then it resolves the two repositories, each once, in the order they first came", () => {
  throw new Error("empty case 12 of scripts: the first task of development fills it");
});

test("Given the sessions script prints two notice lines, one of them unreadable, when open runs, then it rejects naming the unreadable line, and resolves no notice", () => {
  throw new Error("empty case 13 of scripts: the first task of development fills it");
});
