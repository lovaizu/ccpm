// How an image of another site shows in rendered Markdown: loaded from the site, as GitHub shows one
// through its proxy and VS Code shows one, telling the site nothing of the page it shows on, at most
// as wide as the text, or, where it can't be shown, as its alt text with why.
import { createSignal, Show } from "solid-js";
import { t } from "../i18n/language";
import UnshownImage from "./UnshownImage";

/**
 * Shows the image at `url`, an address of another site, named `alt` to screen readers and `title` on
 * hover, at the `width` and `height` that the text gives, where it gives them. A `https:` address
 * loads with no referrer; an `http:` one, which the page doesn't load, as it would travel unguarded,
 * or one that doesn't load, shows `alt` with why.
 */
export default function RemoteImage(props: {
  url: string;
  alt: string;
  title: string | undefined;
  width: string | undefined;
  height: string | undefined;
}) {
  const [failed, setFailed] = createSignal(false);
  const secure = () => /^https:/i.test(props.url);
  return (
    <Show
      when={secure() && !failed()}
      fallback={
        <UnshownImage alt={props.alt} why={secure() ? t("image.notLoaded") : t("image.insecure")} />
      }
    >
      <img
        class="inline max-w-full"
        src={props.url}
        alt={props.alt}
        title={props.title}
        width={props.width}
        height={props.height}
        referrerpolicy="no-referrer"
        loading="lazy"
        onError={() => setFailed(true)}
      />
    </Show>
  );
}
