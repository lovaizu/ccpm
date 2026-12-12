// The form of a card of a permission request, and its schemas. The server, the mod, and the page
// import it, so it uses only what JavaScript and the plugin's own files have.
import * as v from "../packages/valibot.js";
import { JsonObject, JsonRecord, Text } from "./message";

/** What the user answers a permission request with, as Claude Code takes it. */
export const Decision = v.picklist(["allow", "deny"]);

export type Decision = v.InferOutput<typeof Decision>;

const REQUEST = { request: Text(), tool: Text(), input: JsonRecord() };

/** A request of Claude Code's to use a tool, under the id `request` that the mod gave it. */
export const PermissionRequest = JsonObject(REQUEST);

export type PermissionRequest = v.InferOutput<typeof PermissionRequest>;

/**
 * A card of a permission request: open while it has no `ended`; once ended, with the page's
 * `decision`, or none where the request was settled elsewhere, as in the terminal's dialog.
 */
export const PERMISSION = {
  ...REQUEST,
  decision: v.optional(Decision),
  ended: v.optional(v.literal(true)),
};
