// Which addresses and ports a page may stand on, and how a server proves that it's the one.

export function isEveryAddress(address: string): boolean {
  return address === "0.0.0.0" || address === "::";
}

// The ports that spot's page listens on where the mod gives none, so that a user who publishes them
// to the host of a sandbox once opens every page that they run there at once.
export const PUBLISHED_PORTS: readonly number[] = Array.from({ length: 10 }, (_, i) => 7531 + i);

// Where every published port is in use, a page still starts, on a port that the user publishes alone.
const ANY_FREE_PORT = 0;

export function portsToTry(fixedPort: number | undefined): readonly number[] {
  return fixedPort === undefined ? [...PUBLISHED_PORTS, ANY_FREE_PORT] : [fixedPort];
}

// The mod asks the probe from inside a Docker Sandbox (sbx) through the host's published port, and
// the server answers with a digest of the token, from which the mod tells that the server it reached
// is its own, while the token itself goes nowhere.

/**
 * The path that the mod's probe asks, answered whatever its Host and Origin are, as the request
 * comes through the sandbox's proxy, not from the page.
 */
export const PROBE_PATH = "/spot-probe";

export async function proofOf(token: string): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(token));
  return Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, "0")).join("");
}
