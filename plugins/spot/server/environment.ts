// Which settings the mod hands the server in its environment, and the first free port.
import { isIP } from "node:net";
import { isAbsolute } from "node:path";
import { isEveryAddress, isToken, portsToTry } from "../contract/address";
import { hasCode } from "../contract/message";

// The longest path a Unix socket takes on macOS, whose limit is the lowest.
const SOCKET_BYTES = 103;

/**
 * Where the user sets SPOT_ADDRESS, as plugins/spot/README.md says, for a message that sends them
 * there.
 */
export const SETTINGS_PLACE = "the env of Claude Code's settings.json";

export type Settings = {
  token: string;
  address: string;
  /** In the order that the page's server tries them, 0 asking the system for a free port. */
  ports: readonly number[];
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
  if (!isToken(token)) {
    throw new WrongSetting("SPOT_TOKEN must be 22 characters of URL-safe Base64 without padding");
  }
  const address = env.SPOT_ADDRESS ?? "";
  if (isIP(address) === 0) {
    throw new WrongSetting(
      `SPOT_ADDRESS must be an IPv4 or IPv6 address, such as 127.0.0.1, not "${address}"; change it in ${SETTINGS_PLACE}`,
    );
  }
  const given = env.SPOT_PORT ?? "";
  const port = given === "" ? undefined : Number(given);
  if (port !== undefined && (!Number.isInteger(port) || port < 1 || port > 65535)) {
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
  return { token, address, ports: portsToTry(port), socket, data, working };
}

/**
 * A sandbox's published port, which a server on every address takes, is reached at the host's
 * 127.0.0.1.
 */
export function pageHostOf(address: string, port: number): string {
  const host = isEveryAddress(address) ? "127.0.0.1" : address;
  return `${isIP(host) === 6 ? `[${host}]` : host}:${port}`;
}

export function servedOnFirstFree(
  ports: readonly number[],
  serve: (port: number) => number,
): number | undefined {
  for (const port of ports) {
    try {
      return serve(port);
    } catch (error) {
      if (!hasCode(error, "EADDRINUSE")) throw error;
    }
  }
  return undefined;
}
