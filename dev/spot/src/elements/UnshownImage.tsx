// How an image that can't show looks in rendered Markdown, whatever its address: its alt text, then
// why it doesn't show, small, in the color of what failed.
import { t } from "../i18n/language";

/** Shows `alt`, the alt text of an image that can't show, and `why`, the reason, in a phrase. */
export default function UnshownImage(props: { alt: string; why: string }) {
  return (
    <span>
      {props.alt} <span class="text-small text-danger">{t("image.unshown", props.why)}</span>
    </span>
  );
}
