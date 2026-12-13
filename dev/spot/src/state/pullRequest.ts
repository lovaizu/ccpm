// What the page knows of the pull request of the session's branch, which it shows in PR mode, asked
// again as the server tells changes, one asking at a time.
import { createMemo, createRoot, refresh } from "solid-js";
import * as v from "valibot";
import { fieldOf, readAnswer } from "../api/server";
import { t } from "../i18n/language";
import { ask, stringsOf, textOf } from "./commands";
import { hearChanges } from "./files";

/** `base` is the commit where the branch left its base branch, which each diff starts from. */
export type PullRequest = { base: string; paths: string[] };

// Asked again only while a part of the page shows it, as each asking runs gh over the network.
let isShown = false;

async function askPullRequest(): Promise<PullRequest> {
  isShown = true;
  const result = await ask("pr", {});
  return { base: textOf(result, "base", "pr"), paths: stringsOf(result, "paths", "pr") };
}

/** One for the whole page, so that its parts in PR mode share each asking. */
export const pullRequest = createRoot(() =>
  createMemo(askPullRequest, { lazy: true, unobserved: () => (isShown = false) }),
);

// A change of any file may change the pull request's files. A refresh asked while the asking before
// is out waits for it, then asks once for all the changes that came meanwhile.
hearChanges(() => {
  if (isShown) void refresh(pullRequest);
});

/** `sides` let the page show the unchanged lines that the diff leaves out. */
export type Diff = { diff: string; sides: { old: string; new: string } | null };

function sidesOf(result: unknown): Diff["sides"] {
  const notSides = t("notice.notSides");
  const side = v.string(notSides);
  return readAnswer(
    v.nullable(v.object({ old: side, new: side }, notSides)),
    fieldOf(result, "sides", notSides),
  );
}

export async function diffOf(base: string, path: string): Promise<Diff> {
  const result = await ask("diff", { base, path });
  return { diff: textOf(result, "diff", "diff"), sides: sidesOf(result) };
}
