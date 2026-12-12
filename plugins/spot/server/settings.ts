// What spot's server is started with, read from the environment that the mod gives it.
import { isIP } from "node:net";
import { isAbsolute } from "node:path";
import { isEveryAddress } from "./every";

// The longest path a Unix socket takes on macOS, whose limit is the lowest.
const SOCKET_BYTES = 103;

// The port that the page's server listens on first where the mod gives no port, as a port that
// stays the same is published to the host of a sandbox once.
const FIRST_PORT = 7531;

/**
 * Where the user sets SPOT_ADDRESS, as plugins/spot/README.md says, for a message that sends them
 * there.
 */
export const SETTINGS_PLACE = "the env of Claude Code's settings.json";

export type Settings = {
  /** As hooks/register.ts makes it and the page's api/token.ts reads it. */
  token: string;
  address: string;
  port: number;
  isPortFixed: boolean;
  /** The Unix socket that the mod reaches the server on. */
  socket: string;
  /** spot's data folder, where the user's preferences are kept. */
  data: string;
  /** The comments and replies whose work the mod still runs, from the server before. */
  working: string[];
};

/**
 * A setting that the server can't start with, named with what it accepts: SPOT_ADDRESS as the
 * user sets it in SETTINGS_PLACE, or as the mod picks it, the others as the mod gives them.
 */
export class WrongSetting extends Error {}

function required(env: Record<string, string | undefined>, name: string): string {
  const value = env[name];
  if (value === undefined || value === "") throw new WrongSetting(`${name} is missing`);
  return value;
}

export function settingsOf(env: Record<string, string | undefined>): Settings {
  const token = required(env, "SPOT_TOKEN");
  if (!/^[A-Za-z0-9_-]{22}$/.test(token)) {
    throw new WrongSetting("SPOT_TOKEN must be 22 characters of URL-safe Base64 without padding");
  }
  const address = env.SPOT_ADDRESS ?? "";
  if (isIP(address) === 0) {
    throw new WrongSetting(
      `SPOT_ADDRESS must be an IPv4 or IPv6 address, such as 127.0.0.1, not "${address}"; change it in ${SETTINGS_PLACE}`,
    );
  }
  const given = env.SPOT_PORT ?? "";
  const isPortFixed = given !== "";
  const port = isPortFixed ? Number(given) : FIRST_PORT;
  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw new WrongSetting(
      `SPOT_PORT must be empty or a whole number from 1 to 65535, not "${given}"`,
    );
  }
  const socket = required(env, "SPOT_SOCKET");
  if (!isAbsolute(socket) || Buffer.byteLength(socket) > SOCKET_BYTES) {
    throw new WrongSetting(
      `SPOT_SOCKET must be an absolute path of at most ${SOCKET_BYTES} bytes, not "${socket}"`,
    );
  }
  const data = required(env, "SPOT_DATA");
  if (!isAbsolute(data))
    throw new WrongSetting(`SPOT_DATA must be an absolute path, not "${data}"`);
  const listed = env.SPOT_WORKING ?? "";
  const working = listed === "" ? [] : listed.split(",");
  if (working.includes("")) {
    throw new WrongSetting(
      `SPOT_WORKING must be empty or the ids of comments and replies separated by commas, not "${listed}"`,
    );
  }
  return { token, address, port, isPortFixed, socket, data, working };
}

/**
 * A sandbox's published port, which a server on every address takes, is reached at the host's
 * 127.0.0.1.
 */
export function pageHostOf(settings: Settings): string {
  const host = isEveryAddress(settings.address) ? "127.0.0.1" : settings.address;
  return `${isIP(host) === 6 ? `[${host}]` : host}:${settings.port}`;
}
