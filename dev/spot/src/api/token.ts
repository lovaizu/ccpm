// The token that admits this page to spot's server, as the address that /spot gives carries it.

// As spot's hooks/register.ts makes the token.
const TOKEN = /^#token=([0-9a-f]{64})$/;

/** The address holds no token that spot's server could have given. */
export class MissingToken extends Error {}

/**
 * Gives the token of the address's hash, such as `#token=` and 64 hexadecimal digits.
 * Throws MissingToken, naming what the address must hold, where the hash holds anything else.
 */
export function tokenOf(hash: string): string {
  const token = TOKEN.exec(hash)?.[1];
  if (token === undefined) {
    throw new MissingToken(
      "spot: this address has no token. Open the address that /spot gives in Claude Code.",
    );
  }
  return token;
}
