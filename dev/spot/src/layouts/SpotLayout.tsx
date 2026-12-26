// Where each part of the page sits.
import { Preferences } from "@ui-sdk/solid/preferences";
import { Match, onSettled, type ParentProps, Switch } from "solid-js";
import CopiedNotice from "../elements/CopiedNotice";
import IconButton from "../elements/IconButton";
import { Bot, Globe, Moon, Screen, Sun } from "../elements/Icons";
import Notifications from "../elements/Notifications";
import Segments from "../elements/Segments";
import About from "../features/about/About";
import ContextUsed from "../features/session/ContextUsed";
import SessionBranch from "../features/session/SessionBranch";
import SessionLink from "../features/session/SessionLink";
import { nextModel } from "../../../../plugins/spot/contract/models";
import { nextScheme } from "../../../../plugins/spot/contract/preferences";
import { LANGUAGE_NAMES, nextLanguage, t } from "../i18n/language";
import { copiedAt } from "../state/copied";
import { readKeys } from "../state/keys";
import { useKeptMode, useMode } from "../state/mode";
import { useKeptPick } from "../state/picked";
import {
  type ModelName,
  scheme,
  type SchemeName,
  useLanguage,
  useModel,
  useScheme,
} from "../state/preferences";
import { connect } from "../state/session";
import FilesBeside from "./FilesBeside";

function modes() {
  return [
    { value: "local", name: t("header.local") },
    { value: "pr", name: t("header.pr") },
  ] as const;
}

function nameOf(name: SchemeName | ModelName): string {
  return t(`header.${name}`);
}

export default function SpotLayout(props: ParentProps) {
  const [mode, chooseMode] = useMode();
  const [inUse, turnScheme] = useScheme();
  const [language, turnLanguage] = useLanguage();
  const [model, turnModel] = useModel();
  useKeptPick();
  useKeptMode();
  onSettled(() => {
    const disconnect = connect();
    void readKeys();
    return disconnect;
  });
  return (
    <Preferences preferences={[scheme]}>
      <div class="grid h-full grid-rows-[auto_1fr]">
        <header class="flex flex-wrap items-center gap-x-3 gap-y-2 border-b border-rule bg-canvas px-4 py-2">
          <h1>
            <About />
          </h1>
          <Segments
            label={t("header.mode")}
            options={modes()}
            value={mode()}
            onChoose={chooseMode}
          />
          <div class="flex min-w-0 flex-1">
            <SessionBranch />
          </div>
          <SessionLink />
          <ContextUsed />
          <IconButton
            label={t("header.model", nameOf(model()), nameOf(nextModel(model())))}
            code={nameOf(model())}
            onClick={turnModel}
          >
            <Bot />
          </IconButton>
          {/* The two buttons of how the page shows, close together as one group. */}
          <div class="flex items-center gap-0.5">
            <IconButton
              label={t(
                "header.language",
                LANGUAGE_NAMES[language()],
                LANGUAGE_NAMES[nextLanguage(language())],
              )}
              code={t("header.languageCode")}
              onClick={turnLanguage}
            >
              <Globe />
            </IconButton>
            <IconButton
              label={t("header.scheme", nameOf(inUse()), nameOf(nextScheme(inUse())))}
              onClick={turnScheme}
            >
              <Switch>
                <Match when={inUse() === "system"}>
                  <Screen />
                </Match>
                <Match when={inUse() === "light"}>
                  <Sun />
                </Match>
                <Match when={inUse() === "dark"}>
                  <Moon />
                </Match>
              </Switch>
            </IconButton>
          </div>
        </header>
        <FilesBeside>{props.children}</FilesBeside>
        <Notifications />
        <CopiedNotice at={copiedAt()} />
      </div>
    </Preferences>
  );
}
