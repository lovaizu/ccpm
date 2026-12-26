// Where the pull request starts, what it changes, and how long GitHub's word holds.
import * as v from "../../packages/valibot.js";
import { hasCode, JsonObject, parsed, Text } from "../../contract/message";
import type { Diff, PullRequestFiles } from "../../contract/reads";
import type { Session } from "../../contract/session";
import type { Git } from "../infra/git";
import type { GitHub } from "../infra/github";
import { failedBy, Refusal } from "./refusal";

export type Diffs = {
  pullRequest(): Promise<PullRequestFiles>;
  diff(base: string, path: string): Promise<Diff>;
  header(): Promise<Pick<Session, "branch" | "pullRequest">>;
  forgetPullRequest(): void;
};

// A larger diff would make the page slow to draw.
const MOST_BYTES = 1024 * 1024;
// A full hash alone, which git can't take for an option either.
const FULL_HASH = /^(?:[0-9a-f]{40}|[0-9a-f]{64})$/;
const BINARY = /^Binary files .* differ$/m;

const BASE = '"base" must be the full hash of the commit that the pull request\'s files give';

const Params = JsonObject({
  base: v.pipe(v.string(BASE), v.regex(FULL_HASH, BASE)),
  path: Text('"path" must be the path of a file from the repository\'s top, such as "README.md"'),
});

type Sides = NonNullable<Diff["sides"]>;

function firstHunk(lines: string[]): number {
  return lines.findIndex((line) => line.startsWith("@@ "));
}

// git quotes a path with an unusual character and puts a tab after one with a space, where the page
// takes the path as the list of the pull request's files gives it.
function withPath(diff: string, path: string): string {
  const lines = diff.split("\n");
  const hunk = firstHunk(lines);
  return lines
    .map((line, at) => {
      if (hunk !== -1 && at >= hunk) return line;
      if (line.startsWith("diff --git ")) return `diff --git a/${path} b/${path}`;
      if (line.startsWith("--- ") && line !== "--- /dev/null") return `--- a/${path}`;
      if (line.startsWith("+++ ") && line !== "+++ /dev/null") return `+++ b/${path}`;
      return line;
    })
    .join("\n");
}

const SIDES_OF: Record<string, (keyof Sides)[]> = {
  "-": ["old"],
  "+": ["new"],
  " ": ["old", "new"],
};

function sidesIn(body: string[]): Sides {
  const sides: Sides = { old: "", new: "" };
  // The sides of the line before, which git's note of a missing line's end is on.
  let on: (keyof Sides)[] = [];
  for (const line of body) {
    if (line.startsWith("\\")) {
      for (const side of on) sides[side] = sides[side].slice(0, -1);
      continue;
    }
    // The diff's text ends with a line's end, after which "" lies on no side.
    on = SIDES_OF[line.slice(0, 1)] ?? [];
    for (const side of on) sides[side] += `${line.slice(1)}\n`;
  }
  return sides;
}

// /dev/null names the side where the file isn't, as in a diff of one side whole.
function sidesOf(whole: string): Sides | null {
  const lines = whole.split("\n");
  const hunk = firstHunk(lines);
  if (hunk === -1) return null;
  const header = lines.slice(0, hunk);
  if (header.includes("--- /dev/null") || header.includes("+++ /dev/null")) return null;
  const sides = sidesIn(lines.slice(hunk + 1));
  return Buffer.byteLength(sides.old) + Buffer.byteLength(sides.new) > MOST_BYTES ? null : sides;
}

export function diffsOf(git: Git, github: GitHub): Diffs {
  // By the branch's name, as `gh` may take seconds, and the promise, so that two asks at once run
  // `gh` once.
  const asked = new Map<string, ReturnType<GitHub["pullRequest"]>>();

  function onGitHub(branch: string): ReturnType<GitHub["pullRequest"]> {
    const before = asked.get(branch);
    if (before !== undefined) return before;
    const answer = github.pullRequest();
    asked.set(branch, answer);
    answer.catch(() => {
      // Its own entry alone, as a later ask may have taken its place.
      if (asked.get(branch) === answer) asked.delete(branch);
    });
    return answer;
  }

  async function pullRequest(): Promise<PullRequestFiles> {
    const answer = await onGitHub((await git.branch()) ?? "").catch(failedBy("EGH"));
    // GitHub's Files changed starts at the merge base. The remote branch is where the base stands
    // as of the last fetch, where the local one may lag.
    const upstream = `${answer.base}@{upstream}`;
    const base = await git
      .mergeBase(upstream)
      .catch(
        failedBy(
          "EGIT",
          `git finds no commit where HEAD left ${upstream}, the remote branch that the pull request's base branch ${answer.base} follows`,
        ),
      );
    // git's diff leaves out the files git doesn't hold yet, which a fix may have just made.
    const { changed, added } = await git
      .changedSince(base)
      .catch(failedBy("EGIT", `git can't list the files changed since ${base}`));
    // A file taken out of the index alone, by `git rm --cached`, is in both lists.
    return { base, paths: [...new Set([...changed, ...added])].sort() };
  }

  async function diff(base: string, path: string): Promise<Diff> {
    parsed(Params, { base, path });
    const failed = failedBy("EGIT", `git can't give the diff of ${path} since ${base}`);
    const { changed, added } = await git.changedSince(base, path).catch(failed);
    if ([...changed, ...added].some((file) => file !== path)) {
      throw new Refusal(
        "unfit",
        `${path} is a folder; "path" must be the path of a file from the repository's top, as the pull request's files give it`,
      );
    }
    // git diff leaves out a file that git doesn't hold yet, which is diffed from nothing.
    const bytes = await (
      added.length === 0 ? git.diff(base, path) : git.diffFromNothing(path)
    ).catch(failed);
    if (bytes.byteLength > MOST_BYTES) {
      throw new Refusal(
        "unfit",
        `the diff of ${path} holds ${bytes.byteLength} bytes; spot shows diffs of at most ${MOST_BYTES}`,
      );
    }
    const text = bytes.toString();
    if (BINARY.test(text)) {
      throw new Refusal(
        "unfit",
        `${path} is a binary file; spot shows the diffs of text files only`,
      );
    }
    // A file that git doesn't hold yet is added whole, and "" shows no line of the file.
    const sides =
      added.length === 0 && text !== ""
        ? sidesOf((await git.diff(base, path, "whole file").catch(failed)).toString())
        : null;
    return { diff: withPath(text, path), sides };
  }

  // A failure of gh leaves the pull request out, as the header shows what it has.
  async function header() {
    const branch = await git.branch();
    if (branch === undefined) return {};
    try {
      const { number, url, state } = await onGitHub(branch);
      return { branch, pullRequest: { number, url, state } };
    } catch (error) {
      if (!hasCode(error, "EGH")) throw error;
      return { branch };
    }
  }

  return { pullRequest, diff, header, forgetPullRequest: () => asked.clear() };
}
