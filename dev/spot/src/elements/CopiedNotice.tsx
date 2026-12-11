// How the short notice of a copy looks: a word on a small raised label, just above the point where
// the user ended the selection that the page copied, as a tooltip lies by what it names.
import { Show } from "solid-js";
import { t } from "../i18n/language";
import type { Point } from "../state/copied";

/** Shows the notice above `at`, a point of the viewport, or nothing where `at` is undefined. */
export default function CopiedNotice(props: { at: Point | undefined }) {
  return (
    <Show when={props.at}>
      {(at) => (
        <p
          role="status"
          class="pointer-events-none fixed z-50 -translate-x-1/2 -translate-y-[calc(100%+0.5rem)] rounded-control border border-rule bg-raised px-2 py-0.5 text-small text-ink"
          style={{ left: `${at().x}px`, top: `${at().y}px` }}
        >
          {t("notice.copied")}
        </p>
      )}
    </Show>
  );
}
