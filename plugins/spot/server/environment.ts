import { isIP } from "node:net";
import { isAbsolute } from "node:path";
import { isEveryAddress, isToken, portsToTry } from "../contract/address";
import { hasCode } from "../contract/message";

const MOST_SOCKET_PATH_BYTES_ON_MACOS = 103;

export const SETTINGS_PLACE = "the env of Claude Code's settings.json";

export type Settings = {
  token: string;
  address: string;
  ports: readonly number[];
  socket: string;
  data: string;
  working: string[];
};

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
  if (!isAbsolute(socket) || Buffer.byteLength(socket) > MOST_SOCKET_PATH_BYTES_ON_MACOS) {
    throw new WrongSetting(
      `SPOT_SOCKET must be an absolute path of at most ${MOST_SOCKET_PATH_BYTES_ON_MACOS} bytes, not "${socket}"`,
    );
  }
  const data = required(env, "SPOT_DATA");
  if (!isAbsolute(data))
    throw new WrongSetting(`SPOT_DATA must be an absolute path, not "${data}"`);
  const listed = env.SPOT_WORKING ?? "";
  const working = listed === "" ? [] : listed.split(",");
  return { token, address, ports: portsToTry(port), socket, data, working };
}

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
