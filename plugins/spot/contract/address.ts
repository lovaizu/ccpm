// Which addresses and ports a page may stand on, which token admits it, and how a server proves that
// it's the one.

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

// The mod makes the token, hands it to the server as it starts it, and to the page in the fragment of
// its address, which a browser sends to no server. The page sends it back with each request of the
// API.

/** The header of a request that carries the token. */
export const TOKEN_HEADER = "X-Spot-Token";

// 22 characters of URL-safe Base64 without padding, which 16 bytes make.
const TOKEN = /^[A-Za-z0-9_-]{22}$/;

export function isToken(text: string): boolean {
  return TOKEN.test(text);
}

export function newToken(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  return btoa(String.fromCharCode(...bytes))
    .replaceAll("+", "-")
    .replaceAll("/", "_")
    .replace(/=+$/, "");
}

const TOKEN_FRAGMENT = "#token=";

export function tokenFragmentOf(token: string): string {
  return `${TOKEN_FRAGMENT}${token}`;
}

/** Undefined where the fragment of the page's address holds no token. */
export function tokenIn(fragment: string): string | undefined {
  const token = fragment.slice(TOKEN_FRAGMENT.length);
  return fragment.startsWith(TOKEN_FRAGMENT) && isToken(token) ? token : undefined;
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
