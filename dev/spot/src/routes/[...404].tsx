// The page of an address that names no page of spot.
import { REOPEN } from "../api/token";

export default function NotFound() {
  return (
    <section class="p-4">
      <h2 class="font-semibold">No such page</h2>
      <p class="text-sm text-zinc-600 dark:text-zinc-400">
        spot has no page at this address. {REOPEN}
      </p>
    </section>
  );
}
