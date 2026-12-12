// The token that admits this page to spot's server, as the address that /spot:up gives carries it.
import { t } from "../i18n/language";

// As spot's hooks/register.ts makes the token and its server/settings.ts checks it.
const TOKEN = /^#token=([A-Za-z0-9_-]{22})$/;

/** The address holds no token that spot's server could have given. */
export class MissingToken extends Error {}

export function tokenOf(hash: string): string {
  const token = TOKEN.exec(hash)?.[1];
  if (token === undefined) {
    throw new MissingToken(t("notice.noToken", t("notice.reopen")));
  }
  return token;
}
