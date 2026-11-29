// What the page knows of the Claude Code session that spot serves: whether its link to the session
// stands, as the stream of the server's events says.
import { toast } from "@ui-sdk/solid/toast";
import { createSignal } from "solid-js";
import { events, Refused } from "../api/server";
import { MissingToken } from "../api/token";

/** The link to the session: being made, standing, or ended. */
type Link = "connecting" | "open" | "lost";

const [link, setLink] = createSignal<Link>("connecting");

const LOST =
  "spot: the link to Claude Code ended. Run /spot in Claude Code and open the address it gives.";

function lose(message: string): void {
  setLink("lost");
  toast.error(message);
}

async function follow(signal: AbortSignal): Promise<void> {
  try {
    for await (const { event } of events(signal)) {
      if (event === "ready") setLink("open");
      // TODO: hand each command's result and each change to a file to the features that show them.
    }
    lose(LOST);
  } catch (error) {
    if (signal.aborted) return;
    if (error instanceof MissingToken || error instanceof Refused) return lose(error.message);
    // fetch throws a TypeError where it can't reach the server.
    if (error instanceof TypeError) return lose(LOST);
    throw error;
  }
}

/** Gives the link to the session as it stands now. */
export { link };

/**
 * Opens the stream of the server's events, keeping `link()` up to date and notifying the user,
 * with what to do, where the address has no token, the server refuses it, or the link ends.
 * Gives the function that closes the stream.
 */
export function connect(): () => void {
  const stop = new AbortController();
  void follow(stop.signal);
  return () => stop.abort();
}
