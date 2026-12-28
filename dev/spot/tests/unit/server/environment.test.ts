import { afterEach, expect, test } from "bun:test";
import type { Server } from "bun";
import * as v from "valibot";
import { portsToTry } from "../../../../../plugins/spot/contract/address";
import {
  pageHostOf,
  servedOnFirstFree,
  SETTINGS_PLACE,
  settingsOf,
  WrongSetting,
} from "../../../../../plugins/spot/server/environment";
import { thrown } from "../thrown";

const TOKEN = "AAAAAAAAAAAAAAAAAAAAAA";
const ENV = {
  SPOT_TOKEN: TOKEN,
  SPOT_ADDRESS: "127.0.0.1",
  SPOT_PORT: "4100",
  SPOT_SOCKET: "/tmp/spot/abcd1234.sock",
  SPOT_DATA: "/home/u/.claude/plugins/data/spot",
  SPOT_WORKING: "",
};

test("Given every setting as the mod gives them, when settingsOf reads them, then it gives each, the port as a number", () => {
  expect(settingsOf(ENV)).toEqual({
    token: TOKEN,
    address: "127.0.0.1",
    ports: [4100],
    socket: "/tmp/spot/abcd1234.sock",
    data: "/home/u/.claude/plugins/data/spot",
    working: [],
  });
});

test("Given an IPv6 address and the ports 1 and 65535, when settingsOf reads them, then it takes each", () => {
  expect([
    settingsOf({ ...ENV, SPOT_ADDRESS: "::1", SPOT_PORT: "1" }).ports,
    settingsOf({ ...ENV, SPOT_PORT: "65535" }).ports,
  ]).toEqual([[1], [65535]]);
});

test("Given no token, when settingsOf reads the settings, then it refuses, naming SPOT_TOKEN as missing", () => {
  expect(thrown(() => settingsOf({ ...ENV, SPOT_TOKEN: undefined }))).toEqual({
    type: WrongSetting,
    message: "SPOT_TOKEN is missing",
  });
});

test("Given an empty token, when settingsOf reads the settings, then it refuses, naming SPOT_TOKEN as missing", () => {
  expect(thrown(() => settingsOf({ ...ENV, SPOT_TOKEN: "" }))).toEqual({
    type: WrongSetting,
    message: "SPOT_TOKEN is missing",
  });
});

test("Given a token of 21 characters, when settingsOf reads it, then it refuses, naming the token's form", () => {
  expect(thrown(() => settingsOf({ ...ENV, SPOT_TOKEN: TOKEN.slice(1) }))).toEqual({
    type: WrongSetting,
    message: "SPOT_TOKEN must be 22 characters of URL-safe Base64 without padding",
  });
});

test("Given an address that is a host name, when settingsOf reads it, then it refuses, naming SPOT_ADDRESS and where to change it", () => {
  expect(thrown(() => settingsOf({ ...ENV, SPOT_ADDRESS: "localhost" }))).toEqual({
    type: WrongSetting,
    message: `SPOT_ADDRESS must be an IPv4 or IPv6 address, such as 127.0.0.1, not "localhost"; change it in ${SETTINGS_PLACE}`,
  });
});

test("Given no address, when settingsOf reads the settings, then it refuses, naming the empty address", () => {
  expect(thrown(() => settingsOf({ ...ENV, SPOT_ADDRESS: undefined }))).toEqual({
    type: WrongSetting,
    message: `SPOT_ADDRESS must be an IPv4 or IPv6 address, such as 127.0.0.1, not ""; change it in ${SETTINGS_PLACE}`,
  });
});

const port = (given: string) =>
  `SPOT_PORT must be empty or a whole number from 1 to 65535, not "${given}"`;

test("Given the port 0, when settingsOf reads it, then it refuses, naming the ports it takes", () => {
  expect(thrown(() => settingsOf({ ...ENV, SPOT_PORT: "0" }))).toEqual({
    type: WrongSetting,
    message: port("0"),
  });
});

test("Given the port 65536, when settingsOf reads it, then it refuses, naming the ports it takes", () => {
  expect(thrown(() => settingsOf({ ...ENV, SPOT_PORT: "65536" }))).toEqual({
    type: WrongSetting,
    message: port("65536"),
  });
});

test("Given the port 80.5, when settingsOf reads it, then it refuses, naming the ports it takes", () => {
  expect(thrown(() => settingsOf({ ...ENV, SPOT_PORT: "80.5" }))).toEqual({
    type: WrongSetting,
    message: port("80.5"),
  });
});

test("Given no port or an empty one, when settingsOf reads the settings, then it gives the ports to try with no fixed port", () => {
  expect([
    settingsOf({ ...ENV, SPOT_PORT: undefined }).ports,
    settingsOf({ ...ENV, SPOT_PORT: "" }).ports,
  ]).toEqual([portsToTry(undefined), portsToTry(undefined)]);
});

test("Given no socket, when settingsOf reads the settings, then it refuses, naming SPOT_SOCKET as missing", () => {
  expect(thrown(() => settingsOf({ ...ENV, SPOT_SOCKET: undefined }))).toEqual({
    type: WrongSetting,
    message: "SPOT_SOCKET is missing",
  });
});

test("Given a socket path of 103 bytes, when settingsOf reads it, then it takes it", () => {
  const socket = `/${"s".repeat(102)}`;
  expect(settingsOf({ ...ENV, SPOT_SOCKET: socket }).socket).toBe(socket);
});

test("Given a socket path of 104 bytes, when settingsOf reads it, then it refuses, naming the most bytes", () => {
  const socket = `/${"s".repeat(103)}`;
  expect(thrown(() => settingsOf({ ...ENV, SPOT_SOCKET: socket }))).toEqual({
    type: WrongSetting,
    message: `SPOT_SOCKET must be an absolute path of at most 103 bytes, not "${socket}"`,
  });
});

test("Given a relative socket path, when settingsOf reads it, then it refuses, naming an absolute path", () => {
  expect(thrown(() => settingsOf({ ...ENV, SPOT_SOCKET: "a.sock" }))).toEqual({
    type: WrongSetting,
    message: 'SPOT_SOCKET must be an absolute path of at most 103 bytes, not "a.sock"',
  });
});

test("Given no data folder, when settingsOf reads the settings, then it refuses, naming SPOT_DATA as missing", () => {
  expect(thrown(() => settingsOf({ ...ENV, SPOT_DATA: "" }))).toEqual({
    type: WrongSetting,
    message: "SPOT_DATA is missing",
  });
});

test("Given a relative data folder, when settingsOf reads it, then it refuses, naming an absolute path", () => {
  expect(thrown(() => settingsOf({ ...ENV, SPOT_DATA: "data" }))).toEqual({
    type: WrongSetting,
    message: 'SPOT_DATA must be an absolute path, not "data"',
  });
});

test("Given two works that the mod still runs, when settingsOf reads SPOT_WORKING, then it gives their ids in order", () => {
  expect(settingsOf({ ...ENV, SPOT_WORKING: "c1,r2" }).working).toEqual(["c1", "r2"]);
});

test("Given the server on 127.0.0.1, when pageHostOf names its host, then it is that address and the port", () => {
  expect(pageHostOf("127.0.0.1", 4100)).toBe("127.0.0.1:4100");
});

test("Given the server on every IPv4 address, when pageHostOf names its host, then it is 127.0.0.1 and the port, as a sandbox's published port is reached there", () => {
  expect(pageHostOf("0.0.0.0", 4100)).toBe("127.0.0.1:4100");
});

test("Given the server on every IPv6 address, when pageHostOf names its host, then it is 127.0.0.1 and the port", () => {
  expect(pageHostOf("::", 4100)).toBe("127.0.0.1:4100");
});

test("Given the server on ::1, when pageHostOf names its host, then the address stands in brackets", () => {
  expect(pageHostOf("::1", 4100)).toBe("[::1]:4100");
});

const servers: Server<undefined>[] = [];
afterEach(() => {
  for (const server of servers.splice(0)) server.stop(true);
});

function listen(address: string, port: number): number {
  const server = Bun.serve({ hostname: address, port, fetch: () => new Response() });
  servers.push(server);
  return v.parse(v.number(), server.port);
}

const onLoopback = (port: number) => listen("127.0.0.1", port);

test("Given the first of two ports free, when a server is served on the first free one, then it listens on the first", () => {
  const first = onLoopback(0);
  const second = onLoopback(0);
  servers.splice(0).forEach((server) => server.stop(true));
  expect(servedOnFirstFree([first, second], onLoopback)).toBe(first);
});

test("Given the first two of three ports in use, when a server is served on the first free one, then it listens on the third", () => {
  const first = onLoopback(0);
  const second = onLoopback(0);
  const third = onLoopback(0);
  servers.pop()?.stop(true);
  expect(servedOnFirstFree([first, second, third], onLoopback)).toBe(third);
});

test("Given a port in use and 0 after it, when a server is served on the first free one, then it listens on a port that the system gives", () => {
  const taken = onLoopback(0);
  const port = servedOnFirstFree([taken, 0], onLoopback);
  expect([port === taken, port === 0]).toEqual([false, false]);
});

test("Given every port in use, when a server is served on the first free one, then it gives no port", () => {
  const taken = onLoopback(0);
  expect(servedOnFirstFree([taken], onLoopback)).toBeUndefined();
});

test("Given an address that no interface holds, when a server is served on the first free port, then it throws the listen's error", () => {
  expect(thrown(() => servedOnFirstFree([0], (port) => listen("192.0.2.1", port)))).toEqual({
    type: Error,
    message: "EADDRNOTAVAIL: address not available, listen",
  });
});
