// How a card of a permission request shows in its thread, open and once ended.
import { For, Match, Show, Switch } from "solid-js";
import Button from "../../elements/Button";
import { showError } from "../../elements/notices";
import { useWords } from "../../i18n/words";
import type { Decision, Permission } from "../../../../../plugins/spot/contract/thread";
import type { Feedback } from "./feedback";
import { fieldsOf } from "./permissions";

function Ended(props: { permission: Permission }) {
  const t = useWords();
  return (
    <p class="text-ink-muted italic">
      <Switch fallback={t("permission.elsewhere")}>
        <Match when={props.permission.decision === "allow"}>{t("permission.allowed")}</Match>
        <Match when={props.permission.decision === "deny"}>{t("permission.denied")}</Match>
      </Switch>
    </p>
  );
}

// The terminal may answer the request first, so the server may refuse the page's decision.
export default function PermissionCard(props: {
  id: string;
  permission: Permission;
  onPermit: Feedback["permit"];
}) {
  const t = useWords();
  const send = (decision: Decision) =>
    props.onPermit(props.id, props.permission.request, decision).catch(showError);
  return (
    <section
      aria-label={t("permission.card")}
      class="flex flex-col gap-3 rounded-panel border border-rule p-3"
    >
      <p class="font-medium">{t("permission.asks", props.permission.tool)}</p>
      <dl class="flex flex-col gap-1">
        <For each={fieldsOf(props.permission.input)}>
          {(field) => (
            <>
              <dt class="text-ink-muted">{field.name}</dt>
              <dd>
                <pre class="max-h-40 overflow-auto rounded-control bg-hover p-2 font-mono text-code whitespace-pre-wrap">
                  {field.text}
                </pre>
              </dd>
            </>
          )}
        </For>
      </dl>
      <Show
        when={props.permission.ended !== true}
        fallback={<Ended permission={props.permission} />}
      >
        <div class="flex justify-end gap-2">
          <Button onClick={() => send("deny")} pendingAnnouncement={t("permission.sending")}>
            {t("permission.deny")}
          </Button>
          <Button
            primary
            onClick={() => send("allow")}
            pendingAnnouncement={t("permission.sending")}
          >
            {t("permission.allow")}
          </Button>
        </div>
      </Show>
    </section>
  );
}
