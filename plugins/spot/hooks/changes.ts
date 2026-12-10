// Which change that Claude Code hands to a subagent goes now: one at a time, in the order they came,
// as two subagents that change files at once may clash in the same file.

/** Gives whether an Agent call of the description `description` asks for a change, as HANDOFF asks. */
export function isChange(description: string): boolean {
  return description.startsWith("Change:");
}

/** The changes handed to subagents: the one that runs, and those held behind it, oldest first. */
export class Changes<T> {
  #isRunning = false;
  #agentId: string | undefined;
  #held: T[] = [];

  /**
   * Gives true, counting `change` as the one that runs, where none runs; else holds it behind each
   * change held and gives false.
   */
  runOrHold(change: T): boolean {
    if (!this.#isRunning) {
      this.#isRunning = true;
      return true;
    }
    this.#held.push(change);
    return false;
  }

  /** Takes `agentId` as the subagent of the change that runs. */
  started(agentId: string): void {
    this.#agentId = agentId;
  }

  /** Gives whether `agentId` is the subagent of the change that runs. */
  isRunning(agentId: string): boolean {
    return this.#agentId === agentId;
  }

  /**
   * Takes each held change that `isDropped` gives true for out of the queue, and gives them, oldest
   * first, [] where it gives true for none; leaves the change that runs as it is.
   */
  drop(isDropped: (change: T) => boolean): T[] {
    const dropped = this.#held.filter(isDropped);
    this.#held = this.#held.filter((change) => !isDropped(change));
    return dropped;
  }

  /**
   * Ends the change that runs, as its subagent reported or never started, and gives the change held
   * longest, counted as the one that runs now, or undefined where none is held.
   */
  next(): T | undefined {
    this.#agentId = undefined;
    const next = this.#held.shift();
    this.#isRunning = next !== undefined;
    return next;
  }
}
