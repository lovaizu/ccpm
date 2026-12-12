import { afterEach, expect, test } from "bun:test";
import type { Server } from "bun";
import {
  portsToTry,
  PUBLISHED_PORTS,
  servedOnFirstFree,
} from "../../../../../plugins/spot/server/ports";
import { thrown } from "../thrown";

const servers: Server<undefined>[] = [];
afterEach(() => {
  for (const server of servers.splice(0)) server.stop(true);
});

function listen(address: string, port: number): number {
  const server = Bun.serve({ hostname: address, port, fetch: () => new Response() });
  servers.push(server);
  return server.port as number;
}

const onLoopback = (port: number) => listen("127.0.0.1", port);

test("Given the published ports, when spot names them, then they are 7531 to 7540 in turn", () => {
  expect(PUBLISHED_PORTS).toEqual([7531, 7532, 7533, 7534, 7535, 7536, 7537, 7538, 7539, 7540]);
});

test("Given no fixed port, when spot lists the ports to try, then they are 7531 to 7540 in turn, then 0 for a free port that the system gives", () => {
  expect(portsToTry(undefined)).toEqual([
    7531, 7532, 7533, 7534, 7535, 7536, 7537, 7538, 7539, 7540, 0,
  ]);
});

test("Given a fixed port, when spot lists the ports to try, then it is that port alone", () => {
  expect(portsToTry(4100)).toEqual([4100]);
});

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
