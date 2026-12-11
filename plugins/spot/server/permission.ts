// The form of a card of a permission request, and its checks. The server, the mod, and the page
// import it, so it uses only what JavaScript itself has.
import { isObject, isText } from "./message";

/** What the user answers a permission request with, as Claude Code takes it. */
export type Decision = "allow" | "deny";

/**
 * A request of Claude Code's to use the tool `tool` with `input`, its arguments as Claude Code
 * names them, under the id `request` that the mod gave it.
 */
export type PermissionRequest = { request: string; tool: string; input: Record<string, unknown> };

/**
 * A card of a permission request: open while it has no `ended`; once ended, with the page's
 * `decision`, or none where the request was settled elsewhere, as in the terminal's dialog.
 */
export type Permission = PermissionRequest & { decision?: Decision; ended?: true };

/** Gives whether `value` is a Decision. */
export function isDecision(value: unknown): value is Decision {
  return value === "allow" || value === "deny";
}

/** Gives whether `value` is in the form of PermissionRequest. */
export function isPermissionRequest(value: unknown): value is PermissionRequest {
  return isObject(value) && isText(value.request) && isText(value.tool) && isObject(value.input);
}

/** Gives whether `value` is in the form of Permission. */
export function isPermission(value: unknown): value is Permission {
  return (
    isObject(value) &&
    (value.decision === undefined || isDecision(value.decision)) &&
    (value.ended === undefined || value.ended === true) &&
    isPermissionRequest(value)
  );
}
