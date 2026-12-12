// How a notification looks.
import { Toast, ToastClose, ToastDescription, ToastRegion, ToastTitle } from "@ui-sdk/solid/toast";
import { t } from "../i18n/language";

/** Placed once on the page. */
export default function Notifications() {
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
