// What the page knows of the pull request of the session's branch, which it shows in PR mode, asked
// again as the server tells changes, one asking at a time.
import { t } from "../i18n/language";
import { ask, stringsOf, textOf } from "./commands";
import { changesOfAny } from "./files";

/** `base` is the commit where the branch left its base branch, which each diff starts from. */
export type PullRequest = { base: string; paths: string[] };

async function askPullRequest(): Promise<PullRequest> {
  const result = await ask("pr", {});
  return { base: textOf(result, "base", "pr"), paths: stringsOf(result, "paths", "pr") };
}

let latest: { count: number; given: Promise<PullRequest> } | undefined;
let queue: Promise<unknown> = Promise.resolve();
const PASSED = Symbol("passed");

/**
 * Reads the count of the changes that the server told, so that a computation that calls it calls it
 * again on each.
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

/** `sides` let the page show the unchanged lines that the diff leaves out. */
export type Diff = { diff: string; sides: { old: string; new: string } | null };

function sidesOf(result: unknown): Diff["sides"] {
  const { sides } = result as Record<string, unknown>;
  if (sides === null) return null;
  const given = (sides ?? {}) as Record<string, unknown>;
  if (typeof given.old !== "string" || typeof given.new !== "string") {
    throw new Error(t("notice.noSides"));
  }
  return { old: given.old, new: given.new };
}

export async function diffOf(base: string, path: string): Promise<Diff> {
  const result = await ask("diff", { base, path });
  return { diff: textOf(result, "diff", "diff"), sides: sidesOf(result) };
}
