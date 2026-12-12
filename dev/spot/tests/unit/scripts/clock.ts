// Preloaded into a script's process, so that a wait for a program that never answers, such as gh's
// 10 seconds, ends at once: the case checks what the script does once the wait is over, not the time.
const spawnSync = Bun.spawnSync;
// Reflect.set, as Bun's own type of spawnSync holds overloads that the scripts' one form doesn't.
Reflect.set(Bun, "spawnSync", (command: string[], options?: Parameters<typeof spawnSync>[1]) =>
  spawnSync(command, options?.timeout === undefined ? options : { ...options, timeout: 1 }),
);
