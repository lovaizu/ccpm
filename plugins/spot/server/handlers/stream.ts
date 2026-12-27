// How events reach every open page.
import type { EventName, Ready, ServerEvents } from "../../contract/events";

// A stream with nothing to send is cut by proxies and browsers that wait too long, so a comment
// goes on it this often.
const KEEP_ALIVE_MS = 10_000;

// One server-sent event, as the page reads it.
function eventText<E extends EventName>(event: E, data: ServerEvents[E]): string {
  return `event: ${event}\ndata: ${JSON.stringify(data)}\n\n`;
}

export class Stream {
  #pages = new Set<ReadableStreamDefaultController<string>>();

  tell<E extends EventName>(event: E, data: ServerEvents[E]): void {
    const message = eventText(event, data);
    for (const page of this.#pages) page.enqueue(message);
  }

  /** `signal` aborts once the page leaves. */
  open(signal: AbortSignal, ready: Ready): ReadableStream<string> {
    const pages = this.#pages;
    let beat: ReturnType<typeof setInterval>;
    return new ReadableStream<string>({
      start(page) {
        pages.add(page);
        page.enqueue(eventText("ready", ready));
        beat = setInterval(() => page.enqueue(": keep-alive\n\n"), KEEP_ALIVE_MS);
        signal.addEventListener("abort", () => {
          clearInterval(beat);
          pages.delete(page);
          page.close();
        });
      },
    });
  }
}
