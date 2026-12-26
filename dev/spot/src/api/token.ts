// The token that admits this page to spot's server, as the address that /spot:up gives carries it.
import { tokenIn } from "../../../../plugins/spot/contract/address";
import { t } from "../i18n/language";

/** The address holds no token that spot's server could have given. */
export class MissingToken extends Error {}

export function tokenOf(hash: string): string {
  const token = tokenIn(hash);
  if (token === undefined) {
    throw new MissingToken(t("notice.noToken", t("notice.reopen")));
  }
  return token;
}
