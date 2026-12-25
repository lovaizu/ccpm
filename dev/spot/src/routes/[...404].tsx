import BelowHeader from "../elements/BelowHeader";
import { t } from "../i18n/language";

export default function NotFound() {
  return (
    <BelowHeader>
      <section class="p-4">
        <h2 class="font-semibold">{t("notice.notFound")}</h2>
        <p class="text-ink-muted">
          {t("notice.noPage")} {t("notice.reopen")}
        </p>
      </section>
    </BelowHeader>
  );
}
