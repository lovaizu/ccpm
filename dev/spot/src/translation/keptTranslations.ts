import * as v from "valibot";
import {
  type Name,
  NameList,
  type PassageAsked,
  WAY_OF_NAMES,
  WAY_OF_PASSAGES,
} from "../../../../plugins/spot/contract/translation";
import type { FileProse } from "../features/prose/fileProse";

export type Written = Pick<PassageAsked, "language" | "model"> & Pick<FileProse, "path" | "form">;

type Named = Pick<Written, "language" | "path">;

const KEPT = "spot.translation:";

function blockKeyOf({ model, language, form, path }: Written, text: string): string {
  return JSON.stringify(["block", WAY_OF_PASSAGES, model, language, form, path, text]);
}

export function namesKeyOf({ language, path }: Named): string {
  return JSON.stringify(["names", WAY_OF_NAMES, language, path]);
}

function keptIn(key: string): string | undefined {
  return localStorage.getItem(KEPT + key) ?? undefined;
}

function forgetKept(): void {
  for (const name of Object.keys(localStorage)) {
    if (name.startsWith(KEPT)) localStorage.removeItem(name);
  }
}

function keepIn(key: string, value: string): void {
  try {
    localStorage.setItem(KEPT + key, value);
  } catch (error) {
    /* istanbul ignore if -- setItem() throws QuotaExceededError alone */
    if (!(error instanceof DOMException) || error.name !== "QuotaExceededError") throw error;
    forgetKept();
    localStorage.setItem(KEPT + key, value);
  }
}

export function keptTranslation(by: Written, text: string): string | undefined {
  return keptIn(blockKeyOf(by, text));
}

export function keepTranslation(by: Written, text: string, translation: string): void {
  keepIn(blockKeyOf(by, text), translation);
}

export function keptNames(by: Named, sides: readonly FileProse[]): Name[] | undefined {
  const kept = keptIn(namesKeyOf(by));
  if (kept === undefined) return undefined;
  const names = v.parse(NameList, JSON.parse(kept));
  const words = sides
    .flatMap(({ blocks }) => blocks)
    .map(({ text }) => text)
    .join("\n")
    .toLowerCase();
  const told = names.filter(({ written }) => words.includes(written.toLowerCase()));
  return told.length * 2 < names.length ? undefined : names;
}

export function keepNames(by: Named, names: readonly Name[]): void {
  keepIn(namesKeyOf(by), JSON.stringify(names));
}
