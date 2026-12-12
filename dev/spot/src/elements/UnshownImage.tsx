// How an image that can't show looks in rendered Markdown, whatever its address.
import { t } from "../i18n/language";

export default function UnshownImage(props: { alt: string; why: string }) {
  return (
    <span>
      {props.alt} <span class="text-small text-danger">{t("image.unshown", props.why)}</span>
    </span>
  );
}
