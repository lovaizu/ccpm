// Whether spot's server listens on every address of its machine, which settings.ts reads to name the
// host that the browser reaches the page at, and the mod's hooks/sandbox.ts reads to tell whether
// the page opens through a port published to the host of a Docker Sandbox (sbx). The mod imports it
// too, so it uses only what both Bun and the mod have.

/** Gives whether `address` is every IPv4 address, 0.0.0.0, or every IPv6 address, ::. */
export function isEveryAddress(address: string): boolean {
  return address === "0.0.0.0" || address === "::";
}
