import { expect, test } from "bun:test";
import {
  pageHostOf,
  SETTINGS_PLACE,
  settingsOf,
  WrongSetting,
} from "../../../../../plugins/spot/server/settings";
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
    port: 4100,
    isPortFixed: true,
    socket: "/tmp/spot/abcd1234.sock",
    data: "/home/u/.claude/plugins/data/spot",
    working: [],
  });
});

test("Given an IPv6 address and the ports 1 and 65535, when settingsOf reads them, then it takes each", () => {
  expect([
    settingsOf({ ...ENV, SPOT_ADDRESS: "::1", SPOT_PORT: "1" }).port,
    settingsOf({ ...ENV, SPOT_PORT: "65535" }).port,
  ]).toEqual([1, 65535]);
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

test("Given no port or an empty one, when settingsOf reads the settings, then it gives port 7531, which the server may leave for a free one", () => {
  expect(
    [undefined, ""].map((given) => {
      const { port, isPortFixed } = settingsOf({ ...ENV, SPOT_PORT: given });
      return { port, isPortFixed };
    }),
  ).toEqual([
    { port: 7531, isPortFixed: false },
    { port: 7531, isPortFixed: false },
  ]);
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

test("Given SPOT_WORKING with an empty id between two, when settingsOf reads it, then it refuses, naming the form it takes", () => {
  expect(thrown(() => settingsOf({ ...ENV, SPOT_WORKING: "c1,,r2" }))).toEqual({
    type: WrongSetting,
    message:
      'SPOT_WORKING must be empty or the ids of comments and replies separated by commas, not "c1,,r2"',
  });
});

const settings = settingsOf(ENV);

test("Given the server on 127.0.0.1, when pageHostOf names its host, then it is that address and the port", () => {
  expect(pageHostOf(settings)).toBe("127.0.0.1:4100");
});

test("Given the server on every IPv4 address, when pageHostOf names its host, then it is 127.0.0.1 and the port", () => {
  expect(pageHostOf({ ...settings, address: "0.0.0.0" })).toBe("127.0.0.1:4100");
});

test("Given the server on every IPv6 address, when pageHostOf names its host, then it is 127.0.0.1 and the port", () => {
  expect(pageHostOf({ ...settings, address: "::" })).toBe("127.0.0.1:4100");
});

test("Given the server on ::1, when pageHostOf names its host, then the address stands in brackets", () => {
  expect(pageHostOf({ ...settings, address: "::1" })).toBe("[::1]:4100");
});
