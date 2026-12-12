// Whether spot's server listens on every address of its machine. The mod imports it too, so it uses
// only what both Bun and the mod have.

export function isEveryAddress(address: string): boolean {
  return address === "0.0.0.0" || address === "::";
}
