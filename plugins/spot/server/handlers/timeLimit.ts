export type Timeouts = { timeout(request: Request, seconds: number): void };

const NO_TIME_LIMIT = 0;

export function liftTimeLimit(request: Request, timeouts: Timeouts): void {
  timeouts.timeout(request, NO_TIME_LIMIT);
}
