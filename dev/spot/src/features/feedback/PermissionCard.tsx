// How a card of a permission request shows in its thread, open and once ended.
import { For, Match, Switch } from "solid-js";
import Button from "../../elements/Button";
import { t } from "../../i18n/language";
import { permit, type Decision, type Permission } from "../../state/feedback";
import { showError } from "../../state/notices";
import { fieldsOf } from "./permissions";

function Ended(props: { permission: Permission }) {
  return (
    <p class="text-ink-muted italic">
      <Switch fallback={t("permission.elsewhere")}>
        <Match when={props.permission.decision === "allow"}>{t("permission.allowed")}</Match>
        <Match when={props.permission.decision === "deny"}>{t("permission.denied")}</Match>
      </Switch>
    </p>
  );
}

/**
 * Shows `permission`, a card of the permission request that a turn or a subagent of the comment or
 * reply `id` made: the tool and each field of its input. While it's open, Allow and Deny send the
 * user's decision, notifying the user of why where the server refuses it, as once the terminal
 * answered first. Once ended, it shows the page's decision, or that the request was settled
 * elsewhere.
 */
export default function PermissionCard(props: { id: string; permission: Permission }) {
  const send = (decision: Decision) =>
    permit(props.id, props.permission.request, decision).catch(showError);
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
      <Switch fallback={<Ended permission={props.permission} />}>
        <Match when={props.permission.ended !== true}>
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
        </Match>
      </Switch>
    </section>
  );
}
