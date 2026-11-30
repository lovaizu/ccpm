// How a notification looks: each a panel of a comic at the corner of the page, as the comment form's
// surface is, newest first.
import { Toast, ToastClose, ToastDescription, ToastRegion, ToastTitle } from "@ui-sdk/solid/toast";

/** Shows each notification that `toast()` raises anywhere on the page. Place it once. */
export default function Notifications() {
  return (
    <ToastRegion>
      {() => (
        <Toast class="flex-nowrap items-start gap-3 rounded-panel border-2 border-ink">
          <div class="flex-1">
            <ToastTitle />
            <ToastDescription />
          </div>
          <ToastClose />
        </Toast>
      )}
    </ToastRegion>
  );
}
