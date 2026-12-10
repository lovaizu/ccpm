// How the page talks to spot's server: each command goes as JSON with the token in a header, and
// what the server tells the page comes back as server-sent events on one stream.
import { t } from "../i18n/language";
import { tokenOf } from "./token";

// Also in spot's server, as server/guard.ts's TOKEN_HEADER.
const TOKEN_HEADER = "X-Spot-Token";

/** One server-sent event: its name and its data, read from JSON. */
export type ServerEvent = { event: string; data: unknown };

/** spot's server refused the page, as the token isn't the one it gave. */
export class Refused extends Error {}

function headers(): Record<string, string> {
  return { [TOKEN_HEADER]: tokenOf(location.hash) };
}

async function checked(response: Response): Promise<Response> {
  if (response.status === 401) {
    throw new Refused(t("notice.refused", t("notice.reopen")));
  }
  if (!response.ok) {
    throw new Error(t("notice.answered", response.status, await response.text()));
  }
  return response;
}

/**
 * Sends the command with its parameters to the server, and gives the id that its result comes back
 * under, as the event `result` on the stream of `events()`. Throws Refused where the server refuses
 * the page's token, and Error, naming the status and the server's answer, where it refuses the
 * command for another reason.
 */
export async function send(command: string, params: Record<string, unknown>): Promise<string> {
  const response = await checked(
    await fetch("/api/commands", {
      method: "POST",
      headers: { ...headers(), "Content-Type": "application/json" },
      body: JSON.stringify({ command, params }),
    }),
  );
  const { id } = (await response.json()) as { id: string };
  return id;
}

/**
 * Has the server take the thread `id` off the page, which it then tells as the event `resolved`.
 * Throws Refused where the server refuses the page's token, and Error, naming the status and the
 * server's answer, where it has no thread of that id or refuses for another reason.
 */
export async function resolveThread(id: string): Promise<void> {
  await checked(
    await fetch(`/api/threads/${encodeURIComponent(id)}`, { method: "DELETE", headers: headers() }),
  );
}

/**
 * Has the server stop Claude Code's work in the thread `id`, which the thread then shows interrupted
 * once the work ends. Throws Refused where the server refuses the page's token, and Error, naming the
 * status and the server's answer, where no work runs in the thread, where it has no thread of that
 * id, or where it refuses for another reason.
 */
export async function stopThread(id: string): Promise<void> {
  await checked(
    await fetch(`/api/threads/${encodeURIComponent(id)}/stop`, {
      method: "POST",
      headers: headers(),
    }),
  );
}

/**
 * Sends the user's `answers` for the open card of the comment or reply `id` to the server, for
 * Claude Code. Throws Refused where the server refuses the page's token, and Error, naming the
 * status and the server's answer, where it refuses the answers, as once the card ended.
 */
export async function answerChoice(id: string, answers: Record<string, string>): Promise<void> {
  await checked(
    await fetch("/api/choices", {
      method: "POST",
      headers: { ...headers(), "Content-Type": "application/json" },
      body: JSON.stringify({ id, answers }),
    }),
  );
}

/**
 * Sends the user's `decision` on the open permission request `request` of the comment or reply
 * `id` to the server, for Claude Code. Throws Refused where the server refuses the page's token, and
 * Error, naming the status and the server's answer, where it refuses the decision, as once the
 * request ended.
 */
export async function answerPermission(
  id: string,
  request: string,
  decision: "allow" | "deny",
): Promise<void> {
  await checked(
    await fetch("/api/permissions", {
      method: "POST",
      headers: { ...headers(), "Content-Type": "application/json" },
      body: JSON.stringify({ id, request, decision }),
    }),
  );
}

/**
 * Asks the server for the image at `path`, from the repository's top, and gives its answer as it
 * comes: the image, with its type, or, by its status, why the server refused it, as spot's
 * server/image.ts and server/guard.ts say. Throws MissingToken of token.ts where the address holds
 * no token, and TypeError where the server can't be reached.
 */
export function fetchImage(path: string): Promise<Response> {
  const encoded = path.split("/").map(encodeURIComponent).join("/");
  return fetch(`/api/images/${encoded}`, { headers: headers() });
}

/**
 * Gives the address, from the server's top, at which the HTML file at `path`, from the
 * repository's top, shows sandboxed and loads the files of its own folder and the folders under it,
 * as spot's server/html.ts gives it. Throws Refused where the server refuses the page's token, and
 * Error, naming the status and the server's answer, where it refuses for another reason.
 */
export async function htmlAddressOf(path: string): Promise<string> {
  const response = await checked(
    await fetch(`/api/html?${new URLSearchParams({ path })}`, { headers: headers() }),
  );
  const { address } = (await response.json()) as { address: string };
  return address;
}

// The last value sent to each path that the server keeps a value at, settled once it's answered.
const keeping = new Map<string, Promise<void>>();

/**
 * Has the server keep `value` as JSON at `path`, `/api/view` for where the user stands in the work
 * or `/api/preferences` for the user's preferences, in place of what it kept. It goes once the
 * value sent before to the same path is answered, so that the server keeps the last one sent.
 * Throws Refused where the server refuses the page's token, and Error, naming the status and the
 * server's answer, where it refuses the value.
 */
export function keep(path: "/api/view" | "/api/preferences", value: unknown): Promise<void> {
  const sent = (keeping.get(path) ?? Promise.resolve())
    .catch(() => undefined)
    .then(() => put(path, value));
  keeping.set(path, sent);
  return sent;
}

async function put(path: string, value: unknown): Promise<void> {
  await checked(
    await fetch(path, {
      method: "PUT",
      headers: { ...headers(), "Content-Type": "application/json" },
      body: JSON.stringify(value),
    }),
  );
}

/** Gives whether `value`, read from the JSON that the server sent, is an object, not a list. */
export function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

// One server-sent event, as spot's server/relay.ts writes it.
function eventOf(block: string): ServerEvent | undefined {
  let event = "message";
  let data = "";
  for (const line of block.split("\n")) {
    if (line.startsWith("event: ")) event = line.slice("event: ".length);
    if (line.startsWith("data: ")) data += line.slice("data: ".length);
  }
  return data === "" ? undefined : { event, data: JSON.parse(data) };
}

/**
 * Gives each event that the server sends, in the order sent, until `signal` aborts or the server
 * ends the stream. Throws Refused where the server refuses the page's token, and Error, naming
 * the status and the server's answer, where it refuses the stream for another reason.
 */
export async function* events(signal: AbortSignal): AsyncGenerator<ServerEvent> {
  const response = await checked(await fetch("/api/events", { headers: headers(), signal }));
  const reader = response.body!.pipeThrough(new TextDecoderStream()).getReader();
  let held = "";
  for (;;) {
    const { done, value } = await reader.read();
    if (done) return;
    held += value;
    const blocks = held.split("\n\n");
    held = blocks.pop() ?? /* istanbul ignore next -- split gives one part at least */ "";
    for (const block of blocks) {
      const event = eventOf(block);
      if (event !== undefined) yield event;
    }
  }
}
