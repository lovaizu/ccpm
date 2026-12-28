import { afterEach, beforeEach } from "bun:test";
import { OWN_GIT } from "../folders";

const before = new Map<string, string | undefined>();

function put(name: string, value: string | undefined): void {
  if (value === undefined) delete process.env[name];
  else process.env[name] = value;
}

export function useEnv(more: Record<string, string>): void {
  for (const [name, value] of Object.entries(more)) {
    if (!before.has(name)) before.set(name, process.env[name]);
    put(name, value);
  }
}

afterEach(() => {
  for (const [name, value] of before) put(name, value);
  before.clear();
});

export function useOwnGit(): void {
  beforeEach(() => useEnv(OWN_GIT));
}
