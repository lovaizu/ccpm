// The ports that spot's page listens on where the mod gives none, so that a user who publishes them
// to the host of a sandbox once opens every page that they run there at once. The mod imports it
// too, so it uses only what both Bun and the mod have.
import { hasCode } from "./message";

export const PUBLISHED_PORTS: readonly number[] = Array.from({ length: 10 }, (_, i) => 7531 + i);

// Where every published port is in use, a page still starts, on a port that the user publishes alone.
const ANY_FREE_PORT = 0;

export function portsToTry(fixedPort: number | undefined): readonly number[] {
  return fixedPort === undefined ? [...PUBLISHED_PORTS, ANY_FREE_PORT] : [fixedPort];
}

export function servedOnFirstFree(
  ports: readonly number[],
  serve: (port: number) => number,
): number | undefined {
  for (const port of ports) {
    try {
      return serve(port);
    } catch (error) {
      if (!hasCode(error, "EADDRINUSE")) throw error;
    }
  }
  return undefined;
}
