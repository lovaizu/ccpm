import { Popover, PopoverContent, PopoverTitle, PopoverTrigger } from "@ui-sdk/solid/popover";
import { Show } from "solid-js";
import { useWords } from "../../i18n/words";

const REPOSITORY = "https://github.com/lovaizu/ccpm";
const BUNDLED_LICENSES = "/LICENSES.md";

const LINK = "underline decoration-input underline-offset-2 hover:decoration-ink";

export default function About(props: { version: string }) {
  const t = useWords();
  return (
    <Popover>
      <PopoverTrigger
        aria-label={t("about.open")}
        class="-mx-2 h-8 rounded-control border-transparent bg-transparent px-2 text-title font-semibold hover:bg-hover active:translate-y-px"
      >
        spot
      </PopoverTrigger>
      <PopoverContent align="start" class="flex w-64 flex-col gap-1 rounded-panel p-3 text-body">
        <PopoverTitle class="text-body font-semibold">
          spot
          <Show when={props.version}>
            {(shown) => (
              <span class="font-normal text-ink-muted"> {t("about.version", shown())}</span>
            )}
          </Show>
        </PopoverTitle>
        <a class={LINK} href={REPOSITORY} target="_blank" rel="noreferrer">
          {t("about.copyright")}
        </a>
        <p class="text-ink-muted">{t("about.license")}</p>
        <a class={LINK} href={BUNDLED_LICENSES} target="_blank" rel="noreferrer">
          {t("about.thirdParty")}
        </a>
      </PopoverContent>
    </Popover>
  );
}
