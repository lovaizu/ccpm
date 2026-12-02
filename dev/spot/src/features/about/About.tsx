// What the header tells of spot itself, as a developer tool keeps it in About: a press on spot's
// name opens a small panel under it with spot's version, who made it with a link to its
// repository, its license, and the licenses of what its page bundles.
import { Popover, PopoverContent, PopoverTitle, PopoverTrigger } from "@ui-sdk/solid/popover";
import { Show } from "solid-js";
import { t } from "../../i18n/language";
import { version } from "../../state/session";

// spot's repository, where its source and its license lie.
const REPOSITORY = "https://github.com/lovaizu/ccpm";
// The licenses of the packages that the page bundles, which its build writes beside the page.
const THIRD_PARTY = "/LICENSES.md";

const LINK = "underline decoration-input underline-offset-2 hover:decoration-ink";

/**
 * Shows spot's name as a button that opens, under it, spot's version, as the server tells it, a
 * link to its repository by its maker's name, its license, and a link to the licenses of what the
 * page bundles, each link in a new tab. Escape, or a press outside, closes it.
 */
export default function About() {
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
          <Show when={version()}>
            {(shown) => (
              <span class="font-normal text-ink-muted"> {t("about.version", shown())}</span>
            )}
          </Show>
        </PopoverTitle>
        <a class={LINK} href={REPOSITORY} target="_blank" rel="noreferrer">
          {t("about.copyright")}
        </a>
        <p class="text-ink-muted">{t("about.license")}</p>
        <a class={LINK} href={THIRD_PARTY} target="_blank" rel="noreferrer">
          {t("about.thirdParty")}
        </a>
      </PopoverContent>
    </Popover>
  );
}
