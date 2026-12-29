import { expect, test } from "bun:test";
import type { Command } from "../../../../../../plugins/spot/contract/commands";
import { CommandQueue } from "../../../../../../plugins/spot/server/domain/commandQueue";

const command = (id: string, text = ""): Command => ({
  id,
  command: "reply",
  params: { thread: "t", comment: text },
});

test("Given two commands held, when they're taken twice, then the first take gives both in order and the second none", () => {
  const queue = new CommandQueue();
  queue.hold(command("1"));
  queue.hold(command("2"));
  expect([queue.take(), queue.take()]).toEqual([[command("1"), command("2")], []]);
});

test("Given commands that together pass 3 MiB, when they're taken, then each take gives as many as hold within it, and one longer than it alone, as Claude Code gives the mod no answer over 4 MiB", () => {
  const queue = new CommandQueue();
  const MIB = 1024 * 1024;
  for (const [at, size] of [MIB, MIB, MIB, 4 * MIB].entries()) {
    queue.hold(command(String(at), "x".repeat(size)));
  }
  expect(
    [queue.take(), queue.take(), queue.take()].map((each) => each.map(({ id }) => id)),
  ).toEqual([["0", "1"], ["2"], ["3"]]);
});
