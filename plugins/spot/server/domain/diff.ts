import * as v from "../../packages/valibot.js";
import { hasCode, JsonObject, parsed, Text } from "../../contract/message";
import type { Diff, PullRequestFiles } from "../../contract/reads";
import type { Session } from "../../contract/session";
import type { Git } from "../infra/git";
import type { GitHub } from "../infra/github";
import { MOST_BYTES_DRAWN_FAST } from "./limits";
import { failedBy, Refusal } from "./refusal";

export type Diffs = {
  pullRequest(): Promise<PullRequestFiles>;
  diff(base: string, path: string): Promise<Diff>;
  header(): Promise<Pick<Session, "branch" | "pullRequest">>;
  forgetPullRequest(): void;
};

const FULL_HASH_NEVER_AN_OPTION = /^(?:[0-9a-f]{40}|[0-9a-f]{64})$/;
const DRAWN_BY_THE_BROWSER = /\.html?$/i;
const BINARY = /^Binary files .* differ$/m;

const BASE = '"base" must be the full hash of the commit that the pull request\'s files give';

const Params = JsonObject({
  base: v.pipe(v.string(BASE), v.regex(FULL_HASH_NEVER_AN_OPTION, BASE)),
  path: Text('"path" must be the path of a file from the repository\'s top, such as "README.md"'),
});

type Sides = NonNullable<Diff["sides"]>;

function firstHunk(lines: string[]): number {
  return lines.findIndex((line) => line.startsWith("@@ "));
}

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
  let sidesOfLineBefore: (keyof Sides)[] = [];
  for (const line of body) {
    if (line.startsWith("\\")) {
      for (const side of sidesOfLineBefore) sides[side] = sides[side].slice(0, -1);
      continue;
    }
    sidesOfLineBefore = SIDES_OF[line.slice(0, 1)] ?? [];
    for (const side of sidesOfLineBefore) sides[side] += `${line.slice(1)}\n`;
  }
  return sides;
}

function sidesOf(whole: string, path: string): Sides | null {
  const lines = whole.split("\n");
  const hunk = firstHunk(lines);
  if (hunk === -1) return null;
  const header = lines.slice(0, hunk);
  if (header.includes("--- /dev/null") || header.includes("+++ /dev/null")) return null;
  const sides = sidesIn(lines.slice(hunk + 1));
  const bytes = Buffer.byteLength(sides.old) + Buffer.byteLength(sides.new);
  return DRAWN_BY_THE_BROWSER.test(path) || bytes <= MOST_BYTES_DRAWN_FAST ? sides : null;
}

export function diffsOf(git: Git, github: GitHub): Diffs {
  const askedByBranch = new Map<string, ReturnType<GitHub["pullRequest"]>>();

  function onGitHub(branch: string): ReturnType<GitHub["pullRequest"]> {
    const before = askedByBranch.get(branch);
    if (before !== undefined) return before;
    const answer = github.pullRequest();
    askedByBranch.set(branch, answer);
    answer.catch(() => {
      if (askedByBranch.get(branch) === answer) askedByBranch.delete(branch);
    });
    return answer;
  }

  async function pullRequest(): Promise<PullRequestFiles> {
    const answer = await onGitHub((await git.branch()) ?? "").catch(failedBy("EGH"));
    const upstream = `${answer.base}@{upstream}`;
    const base = await git
      .mergeBase(upstream)
      .catch(
        failedBy(
          "EGIT",
          `git finds no commit where HEAD left ${upstream}, the remote branch that the pull request's base branch ${answer.base} follows`,
        ),
      );
    const { changed, added } = await git
      .changedSince(base)
      .catch(failedBy("EGIT", `git can't list the files changed since ${base}`));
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
    const bytes = await (
      added.length === 0 ? git.diff(base, path) : git.diffFromNothing(path)
    ).catch(failed);
    if (!DRAWN_BY_THE_BROWSER.test(path) && bytes.byteLength > MOST_BYTES_DRAWN_FAST) {
      throw new Refusal(
        "unfit",
        `the diff of ${path} holds ${bytes.byteLength} bytes; spot shows diffs of at most ${MOST_BYTES_DRAWN_FAST}`,
      );
    }
    const text = bytes.toString();
    if (BINARY.test(text)) {
      throw new Refusal(
        "unfit",
        `${path} is a binary file; spot shows the diffs of text files only`,
      );
    }
    const sides =
      added.length === 0 && text !== ""
        ? sidesOf((await git.diff(base, path, "whole file").catch(failed)).toString(), path)
        : null;
    return { diff: withPath(text, path), sides };
  }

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

  return { pullRequest, diff, header, forgetPullRequest: () => askedByBranch.clear() };
}
