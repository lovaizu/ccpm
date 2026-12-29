export const observing = new Set<() => void>();

export class Observer implements ResizeObserver {
  readonly #tell: () => void;
  constructor(callback: ResizeObserverCallback) {
    this.#tell = () => callback([], this);
  }
  observe(): void {
    observing.add(this.#tell);
  }
  unobserve(): void {
    observing.delete(this.#tell);
  }
  disconnect(): void {
    observing.delete(this.#tell);
  }
}
