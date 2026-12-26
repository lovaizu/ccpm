import { hasCode } from "../contract/message";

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
