import { type Accessor, createContext, useContext } from "solid-js";
import type { Preferences as KeptPreferences } from "../../../../plugins/spot/contract/preferences";
import type { Session } from "../../../../plugins/spot/contract/session";
import type { View } from "../../../../plugins/spot/contract/view";
import type { Client } from "../api/client";
import type { Changes } from "../app/changes";
import type { Ask } from "../app/commands";
import type { Link } from "../app/link";
import type { Preferences } from "../app/preferences";
import type { Threads } from "../app/threads";
import type { Translate } from "../features/sheet/open";
import type { Copied } from "./copied";
import type { Drafts } from "./drafts";
import type { PaneChoices } from "./panes";
import type { Reads } from "./reads";
import type { ViewState } from "./view";

export type FromApp = {
  client: Client;
  ask: Ask;
  threads: Threads;
  preferences: Preferences;
  changes: Changes;
  link: Link["state"];
  session: Accessor<Session>;
  version: Accessor<string>;
  kept: { view: View; preferences: KeptPreferences };
};

export type Page = FromApp & {
  view: ViewState;
  drafts: Drafts;
  reads: Reads;
  copied: Copied;
  translations: Translate & { askAgain(path: string): void };
  panes: PaneChoices;
};

export const PageContext = createContext<Page>();

export function usePage(): Page {
  return useContext(PageContext);
}
