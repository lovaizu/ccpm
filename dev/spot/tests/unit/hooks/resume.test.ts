import { expect, test } from "bun:test";
import { keepServed, takeServed } from "../../../../../plugins/spot/hooks/resume";
import { WrongMessage } from "../../../../../plugins/spot/contract/message";
import { rejected } from "../thrown";
import { engineFor, resultOf } from "./engine";

const SESSION = "5066d301-66c0-4818-a2e0-6e37a2989cd9";

test("Given a server that ran as the session ended, when it is kept, then the store keeps it under the session's key", async () => {
  const engine = engineFor(() => {});
  engine.answer("store.set", "store.set");
  const served = { token: "PM0mWATtMWrk8ORqrghs0A", address: "0.0.0.0", port: "7612" };
  await keepServed(engine.$, SESSION, served);
  expect(engine.calls).toEqual([{ call: "store.set", args: [`served:${SESSION}`, served] }]);
});

test("Given the server kept for the session, when it is taken, then it gives the server and the store keeps it no longer", async () => {
  const engine = engineFor(() => {});
  engine.answer("store.get", "store.get, the server kept");
  engine.answer("store.delete", "store.delete");
  expect([await takeServed(engine.$, SESSION), engine.calls]).toEqual([
    resultOf("store.get, the server kept"),
    [
      { call: "store.get", args: [`served:${SESSION}`] },
      { call: "store.delete", args: [`served:${SESSION}`] },
    ],
  ]);
});

test("Given nothing kept for the session, when it is taken, then it gives none and deletes nothing", async () => {
  const engine = engineFor(() => {});
  engine.answer("store.get", "store.get, nothing kept");
  expect([await takeServed(engine.$, SESSION), engine.calls.length]).toEqual([undefined, 1]);
});

test("Given what isn't a server kept for the session, when it is taken, then it is deleted and it refuses, saying so", async () => {
  const engine = engineFor(() => {});
  engine.answer("store.get", "store.get, what isn't a server");
  engine.answer("store.delete", "store.delete");
  expect([await rejected(takeServed(engine.$, SESSION)), engine.argsOf("store.delete")]).toEqual([
    {
      type: WrongMessage,
      message:
        'what spot kept of its server for this session isn\'t a token, an address and a port, not "not a server"',
    },
    [[`served:${SESSION}`]],
  ]);
});
