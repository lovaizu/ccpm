// What the page knows of the pull request of the session's branch, which it shows in PR mode: the
// files that it changes and the diff of each, from where the branch left the pull request's base
// branch to the working tree, as spot's scripts/pr.ts and scripts/diff.ts give them, asked again
// as the server tells changes, one asking at a time.
import { t } from "../i18n/language";
import { ask, stringsOf } from "./commands";
import { changesOfAny } from "./files";

/**
 * The pull request as the page shows it: `base`, the commit where the branch left its base branch,
 * which each diff starts from, and `paths`, each file that it changes, from the repository's top,
 * in order.
 */
export type PullRequest = { base: string; paths: string[] };

// The result's field of text, as spot's scripts/pr.ts and scripts/diff.ts write it.
function textOf(result: unknown, field: string, command: string): string {
  const value = (result as Record<string, unknown> | null)?.[field];
  if (typeof value !== "string") throw new Error(t("notice.noText", command, field));
  return value;
}

async function askPullRequest(): Promise<PullRequest> {
  const result = await ask("pr", {});
  return { base: textOf(result, "base", "pr"), paths: stringsOf(result, "paths", "pr") };
}

// The count of changes that the page asked at last, with what it gives at that count.
let latest: { count: number; given: Promise<PullRequest> } | undefined;
// Settles once the asking that runs or waits last ends, which the next waits for.
let queue: Promise<unknown> = Promise.resolve();
// What an asking that a later count took the place of gives in place of a pull request.
const PASSED = Symbol("passed");

/**
 * Gives the pull request of the session's branch, as the server tells it, reading the count of the
 * changes that the server told, so that a computation that calls it calls it again on each. Calls
 * at the same count share one asking; at a new count, it asks again, once the asking before ends,
 * and calls at counts that came while it waited share the asking of the last of them. Throws what
 * `ask()` of commands.ts throws, such as spot's refusal where the branch has no pull request, and
 * Error where the result holds no base or no paths.
 */
export function pullRequest(): Promise<PullRequest> {
  const count = changesOfAny();
  if (latest?.count === count) return latest.given;
  const turn = queue.then<PullRequest | typeof PASSED>(() =>
    latest?.count === count ? askPullRequest() : PASSED,
  );
  queue = turn.catch(() => undefined);
  const given = turn.then((got) => (got === PASSED ? pullRequest() : got));
  latest = { count, given };
  return given;
}

/**
 * The diff of a file as the page shows it: `diff`, its unified diff as git writes it, or "" where
 * the file is the same on both sides; and `sides`, the file's whole text where the diff starts,
 * `old`, and in the working tree, `new`, from which the page shows the unchanged lines that the
 * diff leaves out, or null where spot gives none, as for a file added or removed.
 */
export type Diff = { diff: string; sides: { old: string; new: string } | null };

// The sides of `result`, which holds a diff, as spot's scripts/diff.ts writes them.
function sidesOf(result: unknown): Diff["sides"] {
  const { sides } = result as Record<string, unknown>;
  if (sides === null) return null;
  const given = (sides ?? {}) as Record<string, unknown>;
  if (typeof given.old !== "string" || typeof given.new !== "string") {
    throw new Error(t("notice.noSides"));
  }
  return { old: given.old, new: given.new };
}

/**
 * Gives the diff of the file at `path`, from the repository's top, from the commit `base` to the
 * working tree. Throws what `ask()` of commands.ts throws, such as spot's refusal of a binary file,
 * and Error where the result holds no diff, or no sides of null or of old and new text.
 */
export async function diffOf(base: string, path: string): Promise<Diff> {
  const result = await ask("diff", { base, path });
  return { diff: textOf(result, "diff", "diff"), sides: sidesOf(result) };
}
