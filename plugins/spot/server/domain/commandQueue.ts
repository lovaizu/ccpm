import type { Command } from "../../contract/commands";

const MOST_TAKEN_BYTES_UNDER_ENGINE_4MIB = 3 * 1024 * 1024;

export class CommandQueue {
  #held: Command[] = [];

  hold(command: Command): void {
    this.#held.push(command);
  }

  take(): Command[] {
    let bytes = 0;
    const past = this.#held.findIndex((command, at) => {
      bytes += Buffer.byteLength(JSON.stringify(command));
      return at > 0 && bytes > MOST_TAKEN_BYTES_UNDER_ENGINE_4MIB;
    });
    return this.#held.splice(0, past === -1 ? this.#held.length : past);
  }
}
