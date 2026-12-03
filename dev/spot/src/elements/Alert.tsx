// How one of GitHub's alerts looks in rendered Markdown: a quote whose line at its left, its icon
// and its title take the color of its kind, as GitHub shows a note, a tip, what's important, a
// warning, and a caution, the title in the language in use.
import type { JSX } from "@solidjs/web";
import type { ParentProps } from "solid-js";
import { t } from "../i18n/language";
import { Bulb, Info, Speech, Stop, Warning } from "./Icons";
import type { AlertKind } from "./rendered";

// The color, the icon and the title of each kind: GitHub's hues, as App.css dulls them toward the
// page's grays, a warning and a caution in the colors of a state.
const KINDS: Record<AlertKind, { color: string; icon: () => JSX.Element; title: () => string }> = {
  note: { color: "border-note text-note", icon: Info, title: () => t("markdown.note") },
  tip: { color: "border-tip text-tip", icon: Bulb, title: () => t("markdown.tip") },
  important: {
    color: "border-important text-important",
    icon: Speech,
    title: () => t("markdown.important"),
  },
  warning: { color: "border-warn text-warn", icon: Warning, title: () => t("markdown.warning") },
  caution: { color: "border-danger text-danger", icon: Stop, title: () => t("markdown.caution") },
};

/** Shows `children`, the content of an alert of the kind `kind`, under its icon and title. */
export default function Alert(props: ParentProps<{ kind: AlertKind }>) {
  const kind = () => KINDS[props.kind];
  return (
    <div class={["border-l-4 py-1 pl-4", kind().color]}>
      <p class="mb-2 flex items-center gap-2 font-semibold">
        {kind().icon()}
        {kind().title()}
      </p>
      <div class="text-ink">{props.children}</div>
    </div>
  );
}
