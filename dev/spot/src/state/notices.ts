// How the page tells the user of an error that stopped what they asked for: a notification of its
// message, which the page's own code writes for the user, as Notifications shows it.
import { toast } from "@ui-sdk/solid/toast";

/**
 * Notifies the user of the message of `error` where it's an Error, and throws anything else again,
 * as no code of the page throws it for the user to read.
 */
export function showError(error: unknown): void {
  if (!(error instanceof Error)) throw error;
  toast.error(error.message);
}
