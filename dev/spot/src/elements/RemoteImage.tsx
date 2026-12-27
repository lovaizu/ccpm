// How an image of another site shows in rendered Markdown: loaded from the site, as GitHub shows one
// through its proxy and VS Code shows one, telling the site nothing of the page it shows on.
import { createSignal, Show } from "solid-js";
import { useWords } from "../i18n/words";
import UnshownImage from "./UnshownImage";

/** An `http:` address isn't loaded, as it would travel unguarded. */
export default function RemoteImage(props: {
  url: string;
  alt: string;
  title: string | undefined;
  width: string | undefined;
  height: string | undefined;
}) {
  const t = useWords();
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
