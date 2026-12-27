// How one of GitHub's alerts looks in rendered Markdown, as GitHub shows each kind.
import type { JSX } from "@solidjs/web";
import type { ParentProps } from "solid-js";
import { useWords } from "../i18n/words";
import { Bulb, Info, Speech, Stop, Warning } from "./Icons";
import type { AlertKind } from "./rendered";

// GitHub's hues, as App.css dulls them toward the page's grays, but a warning and a caution in the
// colors of a state.
const KINDS: Record<
  AlertKind,
  { color: string; icon: () => JSX.Element; title: `markdown.${AlertKind}` }
> = {
  note: { color: "border-note text-note", icon: Info, title: "markdown.note" },
  tip: { color: "border-tip text-tip", icon: Bulb, title: "markdown.tip" },
  important: {
    color: "border-important text-important",
    icon: Speech,
    title: "markdown.important",
  },
  warning: { color: "border-warn text-warn", icon: Warning, title: "markdown.warning" },
  caution: { color: "border-danger text-danger", icon: Stop, title: "markdown.caution" },
};

export default function Alert(props: ParentProps<{ kind: AlertKind }>) {
  const t = useWords();
  const kind = () => KINDS[props.kind];
  return (
    <div class={["border-l-4 py-1 pl-4", kind().color]}>
      <p class="mb-2 flex items-center gap-2 font-semibold">
        {kind().icon()}
        {t(kind().title)}
      </p>
      <div class="text-ink">{props.children}</div>
    </div>
  );
}
