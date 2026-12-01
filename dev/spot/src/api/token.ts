// The token that admits this page to spot's server, as the address that /spot:up gives carries it.
import { t } from "../i18n/language";

// As spot's hooks/register.ts makes the token and its server/settings.ts checks it.
const TOKEN = /^#token=([A-Za-z0-9_-]{22})$/;

/**
 * Gives what the user does to reach spot's server again, by an address with a token that it gave,
 * in the language in use.
 */
export function reopen(): string {
  return t("notice.reopen");
}

/** The address holds no token that spot's server could have given. */
export class MissingToken extends Error {}

/**
 * Gives the token of the address's hash, `#token=` and 22 characters of URL-safe Base64.
 * Throws MissingToken, naming what the address must hold, where the hash holds anything else.
 */
export function tokenOf(hash: string): string {
  const token = TOKEN.exec(hash)?.[1];
  if (token === undefined) {
    throw new MissingToken(t("notice.noToken", reopen()));
  }
  return token;
}
