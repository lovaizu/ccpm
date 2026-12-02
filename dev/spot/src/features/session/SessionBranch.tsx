// How the header shows where the session's work stands in git: the branch checked out, after
// git's branch icon, and its pull request, linked, after the icon of its state in the color that
// GitHub gives it.
import { Show } from "solid-js";
import { Branch, PullRequest } from "../../elements/Icons";
import { t } from "../../i18n/language";
import { session } from "../../state/session";

/**
 * Shows the branch checked out, where one is, and its pull request's number, where it has one,
 * linked to it in a new tab, after an icon of its state: open, merged, or closed. The link names
 * the state to screen readers and while the pointer rests on it.
 */
export default function SessionBranch() {
  return (
    <span class="flex min-w-0 items-center gap-3 text-ink-muted">
      <Show when={session()?.branch}>
        <span class="flex min-w-0 items-center gap-1.5" title={t("header.branch")}>
          <Branch />
          <span class="truncate font-mono text-code">{session()?.branch}</span>
        </span>
      </Show>
      <Show when={session()?.pullRequest}>
        {(pullRequest) => {
          const named = () =>
            t("header.pullRequestIn", pullRequest().number, t(`header.${pullRequest().state}`));
          return (
            <a
              class="flex shrink-0 items-center gap-1.5 font-semibold text-ink underline"
              href={pullRequest().url}
              target="_blank"
              rel="noreferrer"
              aria-label={named()}
              title={named()}
            >
              <PullRequest state={pullRequest().state} />
              {t("header.pullRequest", pullRequest().number)}
            </a>
          );
        }}
      </Show>
    </span>
  );
}
