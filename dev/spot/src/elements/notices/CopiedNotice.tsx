import { Show } from "solid-js";
import { useWords } from "../../i18n/words";

export type Point = { x: number; y: number };

export default function CopiedNotice(props: { at: Point | undefined }) {
  const t = useWords();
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
