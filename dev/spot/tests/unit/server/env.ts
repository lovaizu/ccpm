// The settings of the environment that a case's own process reads, as git and `gh` take them from
// it, put back once the case ends.
import { afterEach, beforeEach } from "bun:test";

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

/** So that no case's git reads the machine's or the user's settings. */
export function useOwnGit(): void {
  beforeEach(() => useEnv({ GIT_CONFIG_GLOBAL: "/dev/null", GIT_CONFIG_NOSYSTEM: "1" }));
}
