import type { Command } from "../../contract/commands";
import type { Session as Header, SessionStatus } from "../../contract/session";
import type { Decision } from "../../contract/thread";
import type { Diffs } from "./diff";

const MOST_TAKEN_BYTES_UNDER_ENGINE_4MIB = 3 * 1024 * 1024;

export class Session {
  #status: Pick<Header, "isBusy" | "context"> = { isBusy: false };
  #lastReadHeader: Pick<Header, "branch" | "pullRequest"> = {};
  #readsAsked = 0;
  #heldCommands: Command[] = [];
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
    return { ...this.#status, ...this.#lastReadHeader };
  }

  async tellStatus(status: SessionStatus): Promise<void> {
    const { isBusy, context = this.#status.context } = status;
    const wasBusy = this.#status.isBusy;
    this.#status = { isBusy, ...(context && { context }) };
    this.#tell(this.shown());
    if (wasBusy && !status.isBusy) await this.readHeader();
  }

  async readHeader(): Promise<void> {
    this.#diffs.forgetPullRequest();
    this.#readsAsked += 1;
    const read = this.#readsAsked;
    const header = await this.#diffs.header().catch((error: unknown) => {
      console.error(`spot: the header can't be read: ${String(error)}`);
      return {};
    });
    if (read !== this.#readsAsked) return;
    this.#lastReadHeader = header;
    this.#tell(this.shown());
  }

  hold(command: Command): void {
    this.#heldCommands.push(command);
  }

  take(): Command[] {
    let bytes = 0;
    const past = this.#heldCommands.findIndex((command, at) => {
      bytes += Buffer.byteLength(JSON.stringify(command));
      return at > 0 && bytes > MOST_TAKEN_BYTES_UNDER_ENGINE_4MIB;
    });
    return this.#heldCommands.splice(0, past === -1 ? this.#heldCommands.length : past);
  }

  decisionOn(request: string): Promise<Decision | undefined> {
    return new Promise((resolve) => this.#waiting.set(request, resolve));
  }

  settle(request: string, decision?: Decision): void {
    this.#waiting.get(request)?.(decision);
    this.#waiting.delete(request);
  }
}
