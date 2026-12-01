// The page of an address that names no page of spot.
import { reopen } from "../api/token";
import { t } from "../i18n/language";

export default function NotFound() {
  return (
    <section class="p-4">
      <h2 class="font-semibold">{t("notice.notFound")}</h2>
      <p class="text-ink-muted">
        {t("notice.noPage")} {reopen()}
      </p>
    </section>
  );
}
