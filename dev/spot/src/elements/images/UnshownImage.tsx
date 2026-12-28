import { useWords } from "../../i18n/words";

export default function UnshownImage(props: { alt: string; why: string }) {
  const t = useWords();
  return (
    <span>
      {props.alt} <span class="text-small text-danger">{t("image.unshown", props.why)}</span>
    </span>
  );
}
