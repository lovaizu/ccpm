// How the page talks to spot's server: each command goes as JSON with the token in a header, and
// what the server tells the page comes back as server-sent events on one stream.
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
    throw new Refused(
      "spot: the server refused this page's token. Run /spot in Claude Code and open the address it gives.",
    );
  }
  if (!response.ok) {
    throw new Error(`spot: the server answered ${response.status}: ${await response.text()}`);
  }
  return response;
}

// TODO: `send(command, params)`, which posts a command and its parameters as JSON to
// /api/commands with the token, for the page's comment on a file's lines.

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
    held = blocks.pop() ?? "";
    for (const block of blocks) {
      const event = eventOf(block);
      if (event !== undefined) yield event;
    }
  }
}
