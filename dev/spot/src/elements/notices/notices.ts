import { toast } from "@ui-sdk/solid/toast";

export function showError(error: unknown): void {
  if (!(error instanceof Error)) throw error;
  toast.error(error.message);
}
