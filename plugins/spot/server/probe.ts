// What spot's server answers the mod's probe with, which the mod asks from inside a Docker Sandbox
// (sbx) through the host's published port: a digest of the token, from which the mod tells that
// the server it reached is its own, while the token itself goes nowhere. The mod's
// hooks/published.ts imports it too, so it uses only what both Bun and the mod have.

/**
 * The path that the mod's probe asks, answered whatever its Host and Origin are, as the request
 * comes through the sandbox's proxy, not from the page.
 */
export const PROBE_PATH = "/spot-probe";

/**
 * Gives the answer to the probe: the SHA-256 digest of `token` in lowercase hexadecimal.
 */
export async function proofOf(token: string): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(token));
  return Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, "0")).join("");
}
