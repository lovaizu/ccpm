import { expect, test } from "bun:test";
import {
  addressOf,
  JUDGMENT_SCHEMA,
  judgmentOf,
  startResultOf,
} from "../../../../../plugins/spot/hooks/sandbox";
import { thrown } from "../thrown";

const URL = "http://127.0.0.1:7612/#token=PM0mWATtMWrk8ORqrghs0A";

test("Given the tool's schema, when it is read, then it takes isInsideSbx, required, and sandboxName", () => {
  expect(JUDGMENT_SCHEMA).toEqual({
    type: "object",
    properties: {
      isInsideSbx: {
        type: "boolean",
        description: "Whether you judge that this session runs inside a Docker Sandbox (sbx).",
      },
      sandboxName: {
        type: "string",
        description: "The sandbox's name, where this session runs inside sbx; left out otherwise.",
      },
    },
    required: ["isInsideSbx"],
  });
});

test("Given a judgment of outside sbx with a name, when it is read, then it is outside alone", () => {
  expect(judgmentOf({ isInsideSbx: false, sandboxName: "x" })).toEqual({ isInsideSbx: false });
});

test("Given a judgment of inside the sandbox lovaizu, when it is read, then it is inside with the name", () => {
  expect(judgmentOf({ isInsideSbx: true, sandboxName: "lovaizu" })).toEqual({
    isInsideSbx: true,
    sandboxName: "lovaizu",
  });
});

test("Given no judgment, when it is read, then it refuses, naming isInsideSbx", () => {
  expect(thrown(() => judgmentOf({}))).toEqual({
    type: Error,
    message: 'spot: "isInsideSbx" must be true or false',
  });
});

test("Given inside sbx with no name, when it is read, then it refuses, naming sandboxName and null", () => {
  expect(thrown(() => judgmentOf({ isInsideSbx: true }))).toEqual({
    type: Error,
    message:
      'spot: inside sbx, "sandboxName" must be the sandbox\'s name, of letters, digits, "_", ".", and "-", not null',
  });
});

test("Given inside sbx with a name that holds a space, when it is read, then it refuses, naming the name as JSON", () => {
  expect(thrown(() => judgmentOf({ isInsideSbx: true, sandboxName: "a b" }))).toEqual({
    type: Error,
    message:
      'spot: inside sbx, "sandboxName" must be the sandbox\'s name, of letters, digits, "_", ".", and "-", not "a b"',
  });
});

test("Given an Address setting, when the address is picked inside sbx, then it is the setting", () => {
  expect(addressOf({ isInsideSbx: true, sandboxName: "s" }, "10.0.0.2")).toBe("10.0.0.2");
});

test("Given no setting, when the address is picked inside sbx, then it is 0.0.0.0", () => {
  expect(addressOf({ isInsideSbx: true, sandboxName: "s" }, "")).toBe("0.0.0.0");
});

test("Given no setting, when the address is picked outside sbx, then it is 127.0.0.1", () => {
  expect(addressOf({ isInsideSbx: false }, "")).toBe("127.0.0.1");
});

test("Given outside sbx, when /spot:up's answer is made, then it gives the judgment and the URL alone", () => {
  expect(startResultOf({ isInsideSbx: false }, URL, true)).toBe(
    `Claude judged that this session runs outside a Docker Sandbox (sbx). Open ${URL}`,
  );
});

test("Given inside sbx with the port published, when /spot:up's answer is made, then it gives the judgment, the published port and the URL", () => {
  expect(startResultOf({ isInsideSbx: true, sandboxName: "lovaizu" }, URL, true)).toBe(
    `Claude judged that this session runs inside the Docker Sandbox (sbx) lovaizu, whose port 7612 is published to the host. Open ${URL}`,
  );
});

test("Given inside sbx with the port not published, when /spot:up's answer is made, then it gives the command that publishes it, then the URL", () => {
  expect(startResultOf({ isInsideSbx: true, sandboxName: "lovaizu" }, URL, false)).toBe(
    `Claude judged that this session runs inside the Docker Sandbox (sbx) lovaizu. On the host, run:\n\nsbx port publish lovaizu 7612:7612\n\nThen open ${URL}`,
  );
});
