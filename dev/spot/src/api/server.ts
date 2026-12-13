// How the page talks to spot's server, and reads what it answers.
import * as v from "valibot";
import { shown, WrongMessage } from "../../../../plugins/spot/server/message";
import { t } from "../i18n/language";
import { tokenOf } from "./token";

// Also in spot's server, as server/guard.ts's TOKEN_HEADER.
const TOKEN_HEADER = "X-Spot-Token";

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

export async function send(
  id: string,
  command: string,
  params: Record<string, unknown>,
): Promise<void> {
  const response = await checked(
    await fetch("/api/commands", {
      method: "POST",
      headers: { ...headers(), "Content-Type": "application/json" },
      body: JSON.stringify({ id, command, params }),
    }),
  );
  // A response left unread holds its connection, and the browser opens six at most to the server,
  // one of them the stream.
  await response.text();
}

export async function resolveThread(id: string): Promise<void> {
  await checked(
    await fetch(`/api/threads/${encodeURIComponent(id)}`, { method: "DELETE", headers: headers() }),
  );
}

export async function stopThread(id: string): Promise<void> {
  await checked(
    await fetch(`/api/threads/${encodeURIComponent(id)}/stop`, {
      method: "POST",
      headers: headers(),
    }),
  );
}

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

export function fetchImage(path: string): Promise<Response> {
  const encoded = path.split("/").map(encodeURIComponent).join("/");
  return fetch(`/api/images/${encoded}`, { headers: headers() });
}

export async function htmlAddressOf(path: string): Promise<string> {
  const response = await checked(
    await fetch(`/api/html?${new URLSearchParams({ path })}`, { headers: headers() }),
  );
  const notAddress = t("notice.notText", "html", "address");
  return readAnswer(v.object({ address: v.string(notAddress) }, notAddress), await response.json())
    .address;
}

const keeping = new Map<string, Promise<void>>();

/**
 * A value goes once the one sent before to the same path is answered, so that the server keeps the
 * last one sent.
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

/**
 * Each message of `schema` is in the page's language, as the page shows the refusal, and names what
 * `value` must be, as the refusal goes on to show what came.
 */
export function readAnswer<const TSchema extends v.GenericSchema>(
  schema: TSchema,
  value: unknown,
): v.InferOutput<TSchema> {
  const result = v.safeParse(schema, value, { abortEarly: true });
  if (result.success) return result.output;
  const [issue] = result.issues;
  throw new Error(t("notice.came", issue.message, shown(issue.input), v.getDotPath(issue)));
}

/** For a check of spot's server, whose message `unreadable` gives in the page's language. */
export function readByServer<T>(
  read: (value: unknown) => T,
  value: unknown,
  unreadable: (why: string) => string,
): T {
  try {
    return read(value);
  } catch (error) {
    /* istanbul ignore if -- the server's checks throw WrongMessage alone */
    if (!(error instanceof WrongMessage)) throw error;
    throw new Error(unreadable(error.message));
  }
}

/** A field of an answer that may be no object, as the page reads each field by its own check. */
export function fieldOf(value: unknown, field: string, message: string): unknown {
  return readAnswer(v.record(v.string(), v.unknown(), message), value)[field];
}

// As spot's server/relay.ts writes an event.
function eventOf(block: string): ServerEvent | undefined {
  let event = "message";
  let data = "";
  for (const line of block.split("\n")) {
    if (line.startsWith("event: ")) event = line.slice("event: ".length);
    if (line.startsWith("data: ")) data += line.slice("data: ".length);
  }
  return data === "" ? undefined : { event, data: JSON.parse(data) };
}

export async function* events(signal: AbortSignal): AsyncGenerator<ServerEvent> {
  const response = await checked(await fetch("/api/events", { headers: headers(), signal }));
  const body =
    response.body ??
    /* istanbul ignore next -- the server answers the stream with a body */ new ReadableStream();
  const reader = body.pipeThrough(new TextDecoderStream()).getReader();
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
