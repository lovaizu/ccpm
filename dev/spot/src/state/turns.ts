// In what order the works that wait for a turn go, where only a few may go at once.

type InTurn = <T>(work: () => Promise<T>, ahead?: "ahead") => Promise<T>;

/**
 * First come, first served, so that the top of a file reads in the page's language soonest, and
 * those `ahead` before all others, so that a file opened while a long one's passages wait doesn't
 * wait behind them.
 */
export function createTurns(atOnce: number): InTurn {
  const waitingAhead: (() => void)[] = [];
  const waiting: (() => void)[] = [];
  let running = 0;
  const takeTurn = async (queue: (() => void)[]): Promise<void> => {
    if (running < atOnce) running += 1;
    else await new Promise<void>((resolve) => queue.push(resolve));
  };
  const passTurn = (): void => {
    const next = waitingAhead.shift() ?? waiting.shift();
    if (next === undefined) running -= 1;
    else next();
  };
  return async (work, ahead) => {
    await takeTurn(ahead === undefined ? waiting : waitingAhead);
    try {
      return await work();
    } finally {
      passTurn();
    }
  };
}
