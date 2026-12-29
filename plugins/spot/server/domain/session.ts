import type { Session as Header, SessionStatus } from "../../contract/session";
import type { Diffs } from "./diff";

export class Session {
  #status: Pick<Header, "isBusy" | "context"> = { isBusy: false };
  #lastReadHeader: Pick<Header, "branch" | "pullRequest"> = {};
  #readsAsked = 0;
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
}
