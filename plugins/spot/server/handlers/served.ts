import type { CommandQueue } from "../domain/commandQueue";
import type { Diffs } from "../domain/diff";
import type { Files } from "../domain/files";
import type { PermissionWaits } from "../domain/permissionWaits";
import type { Session } from "../domain/session";
import type { UserSettings } from "../domain/settings";
import type { Threads } from "../domain/threads";

export type Served = {
  threads: Threads;
  session: Session;
  commands: CommandQueue;
  permissions: PermissionWaits;
  files: Files;
  diffs: Diffs;
  settings: UserSettings;
};
