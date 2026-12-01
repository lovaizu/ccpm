// How a notification looks: each a card at the corner of the page, set apart by a 1px edge as the
// comment form's card is, newest first.
import { Toast, ToastClose, ToastDescription, ToastRegion, ToastTitle } from "@ui-sdk/solid/toast";

/** Shows each notification that `toast()` raises anywhere on the page. Place it once. */
export default function Notifications() {
  return (
    <ToastRegion>
      {() => (
        <Toast class="flex-nowrap items-start gap-3 rounded-panel border border-rule">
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
