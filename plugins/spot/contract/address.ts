export function isEveryAddress(address: string): boolean {
  return address === "0.0.0.0" || address === "::";
}

export const PUBLISHED_PORTS: readonly number[] = Array.from({ length: 10 }, (_, i) => 7531 + i);

const ANY_FREE_PORT = 0;

export function portsToTry(fixedPort: number | undefined): readonly number[] {
  return fixedPort === undefined ? [...PUBLISHED_PORTS, ANY_FREE_PORT] : [fixedPort];
}

export const TOKEN_HEADER = "X-Spot-Token";

const URL_SAFE_BASE64_OF_16_BYTES = /^[A-Za-z0-9_-]{22}$/;

const TOKEN_BYTES = 16;

export function isToken(text: string): boolean {
  return URL_SAFE_BASE64_OF_16_BYTES.test(text);
}

export function newToken(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(TOKEN_BYTES));
  return btoa(String.fromCharCode(...bytes))
    .replaceAll("+", "-")
    .replaceAll("/", "_")
    .replace(/=+$/, "");
}

const TOKEN_FRAGMENT = "#token=";

export function tokenFragmentOf(token: string): string {
  return `${TOKEN_FRAGMENT}${token}`;
}

export function tokenIn(fragment: string): string | undefined {
  const token = fragment.slice(TOKEN_FRAGMENT.length);
  return fragment.startsWith(TOKEN_FRAGMENT) && isToken(token) ? token : undefined;
}

export const PROBE_PATH = "/spot-probe";

export async function proofOf(token: string): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(token));
  return Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, "0")).join("");
}
