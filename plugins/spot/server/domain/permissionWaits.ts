import type { Decision } from "../../contract/thread";

export class PermissionWaits {
  #waiting = new Map<string, (decision: Decision | undefined) => void>();

  decisionOn(request: string): Promise<Decision | undefined> {
    return new Promise((resolve) => this.#waiting.set(request, resolve));
  }

  settle(request: string, decision?: Decision): void {
    this.#waiting.get(request)?.(decision);
    this.#waiting.delete(request);
  }
}
