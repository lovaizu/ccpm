import BelowHeader from "../elements/panes/BelowHeader";
import { useWords } from "../i18n/words";

export default function NotFound() {
  const t = useWords();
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
