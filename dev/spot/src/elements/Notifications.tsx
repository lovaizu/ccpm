// How a notification looks.
import { Toast, ToastClose, ToastDescription, ToastRegion, ToastTitle } from "@ui-sdk/solid/toast";
import { useWords } from "../i18n/words";

/** Placed once on the page. */
export default function Notifications() {
  const t = useWords();
  return (
    <ToastRegion aria-label={t("notice.region")}>
      {() => (
        <Toast class="flex-nowrap items-start gap-3 rounded-panel border border-rule">
          <div class="flex-1">
            <ToastTitle />
            <ToastDescription />
          </div>
          <ToastClose aria-label={t("notice.close")} />
        </Toast>
      )}
    </ToastRegion>
  );
}
