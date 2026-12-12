// Which of the workers' messages the user has seen, kept with where the user stands in the work, so
// that a reload, or the page of the server's next run, shows as new only the messages that the user
// hasn't seen.
import { keepView, keptView, viewNow } from "./view";

export function isSeen(id: string): boolean {
  return keptView().seen.includes(id);
}

export function see(ids: string[]): void {
  const seen = viewNow().seen;
  if (ids.every((id) => seen.includes(id))) return;
  keepView({ seen: [...new Set([...seen, ...ids])] });
}

// The other messages' threads are gone from the server for good, and the server keeps no more than
// the page shows.
export function keepOnly(ids: string[]): void {
  const seen = viewNow().seen;
  const present = seen.filter((id) => ids.includes(id));
  if (present.length < seen.length) keepView({ seen: present });
}
