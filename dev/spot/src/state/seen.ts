// Which of Claude Code's answers the user has seen, by the id of the comment or reply that each
// answers, kept with where the user stands in the work, so that a reload, or the page of the
// server's next run, shows as new only the answers that the user hasn't seen.
import { keepView, keptView, viewNow } from "./view";

/** Gives whether the user has seen the answer to the comment or reply `id`. */
export function isSeen(id: string): boolean {
  return keptView().seen.includes(id);
}

/** Counts the answers to the comments and replies `ids` as seen. */
export function see(ids: string[]): void {
  const seen = viewNow().seen;
  if (ids.every((id) => seen.includes(id))) return;
  keepView({ seen: [...new Set([...seen, ...ids])] });
}

/** Counts the answers to the comments and replies `ids` as not seen, so that the next shows as new. */
export function unsee(ids: string[]): void {
  const seen = viewNow().seen;
  const left = seen.filter((id) => !ids.includes(id));
  if (left.length < seen.length) keepView({ seen: left });
}

/**
 * Forgets each answer but those to the comments and replies `ids`, as the others' threads are gone
 * from the server for good, so that the server keeps no more than the page shows.
 */
export function keepOnly(ids: string[]): void {
  const seen = viewNow().seen;
  const present = seen.filter((id) => ids.includes(id));
  if (present.length < seen.length) keepView({ seen: present });
}
