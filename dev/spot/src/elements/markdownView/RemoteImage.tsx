import { createSignal, Show } from "solid-js";
import { useWords } from "../../i18n/words";
import UnshownImage from "../images/UnshownImage";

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
