// How the header shows where the session's work stands in git: the branch checked out, and its pull
// request, linked.
import { Show } from "solid-js";
import { t } from "../../i18n/language";
import { session } from "../../state/session";

/**
 * Shows the branch checked out, where one is, and its pull request's number, linked to it in a new
 * tab, with its state where it isn't open, where it has one.
 */
export default function SessionBranch() {
  return (
    <span class="flex min-w-0 items-center gap-3 text-ink-muted">
      <Show when={session()?.branch}>
        <span class="truncate font-mono text-code" title={t("header.branch")}>
          {session()?.branch}
        </span>
      </Show>
      <Show when={session()?.pullRequest}>
        {(pullRequest) => (
          <a
            class="shrink-0 font-semibold text-ink underline"
            href={pullRequest().url}
            target="_blank"
            rel="noreferrer"
          >
            {t("header.pullRequest", pullRequest().number)}
            <Show when={pullRequest().state !== "open"}>
              {" "}
              ({pullRequest().state === "merged" ? t("header.merged") : t("header.closed")})
            </Show>
          </a>
        )}
      </Show>
    </span>
  );
}
