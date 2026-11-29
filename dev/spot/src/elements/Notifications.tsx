// How a notification looks: each in its own card at the corner of the page, newest first.
import { Toast, ToastClose, ToastDescription, ToastRegion, ToastTitle } from "@ui-sdk/solid/toast";

/** Shows each notification that `toast()` raises anywhere on the page. Place it once. */
export default function Notifications() {
  return (
    <ToastRegion>
      {() => (
        <Toast class="flex items-start gap-3 rounded-md border border-zinc-200 bg-white p-3 shadow-md data-[type=error]:border-red-300 dark:border-zinc-800 dark:bg-zinc-900">
          <div class="flex-1">
            <ToastTitle class="text-sm font-medium" />
            <ToastDescription class="text-sm text-zinc-600 dark:text-zinc-400" />
          </div>
          <ToastClose class="text-sm text-zinc-500" />
        </Toast>
      )}
    </ToastRegion>
  );
}
