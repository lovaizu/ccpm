// The cases of hooks/scripts.ts, run by `claude plugin test`. Each body is a return marked
// TODO(rn@ccpm) until the first task of development fills it from its title; the kit has no skip.
import { test } from "claude-code/testing";

test('Given the plugin\'s root and a hook environment that carries CLAUDE_PLUGIN_DATA, when wait asks for its command, then it gives argv ["python3", "<root>/domain/scripts/sessions", "notice", "wait"] and the hook environment as env', () => {
  // TODO(rn@ccpm): the first task of development fills case 1 of scripts from its title.
  return;
});

test('Given two repositories, when watch asks for its command, then it gives argv ["python3", "<root>/domain/scripts/ci", "pulls", "watch", first, second] in the order given', () => {
  // TODO(rn@ccpm): the first task of development fills case 2 of scripts from its title.
  return;
});

test("Given no repository, when watch asks for its command, then it rejects naming that a watch needs a repository, and spawns nothing", () => {
  // TODO(rn@ccpm): the first task of development fills case 3 of scripts from its title.
  return;
});

test('Given two ids, when raiseOpen runs, then it runs "sessions notice raise-open" with the two ids as arguments, and resolves on exit 0', () => {
  // TODO(rn@ccpm): the first task of development fills case 4 of scripts from its title.
  return;
});

test('Given a trouble\'s text, when raiseTrouble runs, then it runs "sessions notice trouble" with the text on stdin, and resolves on exit 0', () => {
  // TODO(rn@ccpm): the first task of development fills case 5 of scripts from its title.
  return;
});

test('Given handed notices, when reopen runs, then it runs "sessions notice reopen" and resolves on exit 0', () => {
  // TODO(rn@ccpm): the first task of development fills case 6 of scripts from its title.
  return;
});

test("Given each of reopen, raiseOpen, raiseTrouble, nextPoint, openPoint, glance, repositories, and open, run where its script exits with 1 or with 2, when it runs, then it rejects with the script's stderr, so that no result passes as no trouble", () => {
  // TODO(rn@ccpm): the first task of development fills case 7 of scripts from its title.
  return;
});

test('Given the points script prints nothing, when nextPoint(false) runs, then it resolves undefined, with no "--again" in its argv', () => {
  // TODO(rn@ccpm): the first task of development fills case 8 of scripts from its title.
  return;
});

test("Given the points script prints one point's JSON line, when nextPoint(false) runs, then it resolves that Point whole", () => {
  // TODO(rn@ccpm): the first task of development fills case 9 of scripts from its title.
  return;
});

test('Given a script that prints a point, when nextPoint(true) runs, then its argv holds "--again" after "points next"', () => {
  // TODO(rn@ccpm): the first task of development fills case 10 of scripts from its title.
  return;
});

test("Given the sessions script prints two glance lines, when glance runs, then it resolves two PieceLine in order", () => {
  // TODO(rn@ccpm): the first task of development fills case 11 of scripts from its title.
  return;
});

test("Given records piece list prints two pieces of one repository and one of another, when repositories runs, then it resolves the two repositories, each once, in the order they first came", () => {
  // TODO(rn@ccpm): the first task of development fills case 12 of scripts from its title.
  return;
});

test("Given the sessions script prints two notice lines, one of them unreadable, when open runs, then it rejects naming the unreadable line, and resolves no notice", () => {
  // TODO(rn@ccpm): the first task of development fills case 13 of scripts from its title.
  return;
});

test("Given the points script prints one point's JSON line, and then nothing, when openPoint runs twice, then it runs the points script with open and resolves that Point whole, and then undefined", () => {
  // TODO(rn@ccpm): the first task of development fills case 14 of scripts from its title.
  return;
});
