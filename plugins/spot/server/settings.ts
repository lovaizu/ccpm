// What spot's server is started with, read from the environment that the mod gives it.
import { isIP } from "node:net";
import { isAbsolute } from "node:path";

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

/** The server's settings, each read and checked. */
export type Settings = {
  /**
   * The token that admits the page: 22 characters of URL-safe Base64, as hooks/register.ts makes
   * it and the page's api/token.ts reads it.
   */
  token: string;
  /** The address that the page's server listens on, an IPv4 or IPv6 address. */
  address: string;
  /** The port that the page's server listens on, from 1 to 65535. */
  port: number;
  /**
   * Whether the server listens on `port` alone, as where the mod gives the port that a server
   * kept, or else takes a free port where another program uses `port`.
   */
  isPortFixed: boolean;
  /** The absolute path, of at most 103 bytes, of the Unix socket that the mod reaches the server on. */
  socket: string;
  /** The absolute path of spot's data folder, where the user's preferences are kept. */
  data: string;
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

/**
 * Gives the settings of SPOT_TOKEN, SPOT_ADDRESS, SPOT_PORT, SPOT_SOCKET, and SPOT_DATA in
 * `env`: where SPOT_PORT is unset or empty, port 7531, which the server leaves for a free one where
 * it's in use.
 * Throws WrongSetting, naming the setting or the variable and what it accepts, where one is
 * missing or wrong.
 */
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
  return { token, address, port, isPortFixed, socket, data };
}

/**
 * Gives the host, as `<host>:<port>`, that the browser reaches the page at: the address itself, or
 * 127.0.0.1 where the server listens on every address, as a sandbox's published port is reached
 * at the host's 127.0.0.1. An IPv6 address stands in brackets.
 */
export function pageHostOf(settings: Settings): string {
  const everywhere = settings.address === "0.0.0.0" || settings.address === "::";
  const host = everywhere ? "127.0.0.1" : settings.address;
  return `${isIP(host) === 6 ? `[${host}]` : host}:${settings.port}`;
}
