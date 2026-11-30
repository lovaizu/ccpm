// The page of an address that names no page of spot.
import { REOPEN } from "../api/token";

export default function NotFound() {
  return (
    <section class="p-4">
      <h2 class="font-semibold">No such page</h2>
      <p class="text-ink-muted">spot has no page at this address. {REOPEN}</p>
    </section>
  );
}
