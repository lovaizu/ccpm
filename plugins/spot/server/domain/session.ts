// What waits between the page and the session, for this run alone.
import type { Command } from "../../contract/commands";
import type { Session as Header, SessionStatus } from "../../contract/session";
import type { Decision } from "../../contract/thread";
import type { Diffs } from "./diff";

// Claude Code gives the mod no answer longer than 4 MiB.
const MOST_TAKEN_BYTES = 3 * 1024 * 1024;

export class Session {
  #status: Pick<Header, "isBusy" | "context"> = { isBusy: false };
  // A copy of the last read, as `gh` may take seconds and a change of `isBusy` must show meanwhile.
  #header: Pick<Header, "branch" | "pullRequest"> = {};
  #reads = 0;
  #held: Command[] = [];
  #waiting = new Map<string, (decision: Decision | undefined) => void>();
  #diffs: Pick<Diffs, "header" | "forgetPullRequest">;
  #tell: (session: Header) => void;

  constructor(from: {
    diffs: Pick<Diffs, "header" | "forgetPullRequest">;
    tell: (session: Header) => void;
  }) {
    this.#diffs = from.diffs;
    this.#tell = from.tell;
  }

  shown(): Header {
    return { ...this.#status, ...this.#header };
  }

  async tellStatus(status: SessionStatus): Promise<void> {
    const { isBusy, context = this.#status.context } = status;
    const wasBusy = this.#status.isBusy;
    this.#status = { isBusy, ...(context && { context }) };
    this.#tell(this.shown());
    if (wasBusy && !status.isBusy) await this.readHeader();
  }

  // Claude Code's work may have made or changed the pull request, so it's asked for anew.
  async readHeader(): Promise<void> {
    this.#diffs.forgetPullRequest();
    this.#reads += 1;
    const read = this.#reads;
    // Nothing waits for this read, so an error that passed from here would end the server.
    const header = await this.#diffs.header().catch((error: unknown) => {
      console.error(`spot: the header can't be read: ${String(error)}`);
      return {};
    });
    // A later read was asked for meanwhile, whose answer is newer.
    if (read !== this.#reads) return;
    this.#header = header;
    this.#tell(this.shown());
  }

  hold(command: Command): void {
    this.#held.push(command);
  }

  // The passages of a long file each carry the whole file, so together they may pass the bound.
  take(): Command[] {
    let bytes = 0;
    const past = this.#held.findIndex((command, at) => {
      bytes += Buffer.byteLength(JSON.stringify(command));
      return at > 0 && bytes > MOST_TAKEN_BYTES;
    });
    return this.#held.splice(0, past === -1 ? this.#held.length : past);
  }

  decisionOn(request: string): Promise<Decision | undefined> {
    return new Promise((resolve) => this.#waiting.set(request, resolve));
  }

  settle(request: string, decision?: Decision): void {
    this.#waiting.get(request)?.(decision);
    this.#waiting.delete(request);
  }
}
