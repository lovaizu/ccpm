// What Claude's judgment of whether the session runs inside a Docker Sandbox (sbx) changes: the
// address that spot's server listens on, and what /spot:up tells the user to do to open the page,
// which inside sbx also turns on whether the page's port is published to the host.

/**
 * Claude's judgment of where the session runs: inside the sbx sandbox `sandboxName`, or outside
 * sbx.
 */
export type Judgment = { isInsideSbx: true; sandboxName: string } | { isInsideSbx: false };

/**
 * The input of the tool start, as Claude gives it after /spot:up's skill: `isInsideSbx`, and with
 * it `sandboxName`, the sandbox's name, where it's true.
 */
export const JUDGMENT_SCHEMA = {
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
};

// A name that the command in the tool start's result holds as one word of the host's shell.
const NAME = /^[A-Za-z0-9][A-Za-z0-9_.-]*$/;

/**
 * Gives the judgment of the tool's input. Throws Error, naming the field and what it accepts, where
 * `isInsideSbx` isn't a boolean, or `sandboxName` isn't a name of letters, digits, `_`, `.`, and
 * `-` where `isInsideSbx` is true.
 */
export function judgmentOf(input: Record<string, unknown>): Judgment {
  const { isInsideSbx, sandboxName } = input;
  if (typeof isInsideSbx !== "boolean") {
    throw new Error('spot: "isInsideSbx" must be true or false');
  }
  if (!isInsideSbx) return { isInsideSbx };
  if (typeof sandboxName !== "string" || !NAME.test(sandboxName)) {
    throw new Error(
      `spot: inside sbx, "sandboxName" must be the sandbox's name, of letters, digits, "_", ".", and "-", not ${JSON.stringify(sandboxName ?? null)}`,
    );
  }
  return { isInsideSbx, sandboxName };
}

/**
 * Gives the address that spot's server listens on: the Address setting where the user set one,
 * else 0.0.0.0 inside sbx, so that a port published to the host reaches it, and 127.0.0.1 outside.
 */
export function addressOf(judgment: Judgment, setting: string): string {
  if (setting !== "") return setting;
  return judgment.isInsideSbx ? "0.0.0.0" : "127.0.0.1";
}

/**
 * Gives the result of the tool start, what /spot:up tells the user, for the page at `url`: the
 * judgment, then, inside sbx, the page's URL alone where `isPortPublished` says that the page's
 * port is already published to the host, and else the command that publishes it to the host's
 * loopback alone, and the page's URL. Outside sbx, `isPortPublished` changes nothing.
 */
export function startResultOf(judgment: Judgment, url: string, isPortPublished: boolean): string {
  if (!judgment.isInsideSbx) {
    return `Claude judged that this session runs outside a Docker Sandbox (sbx). Open ${url}`;
  }
  const port = new URL(url).port;
  const inside = `Claude judged that this session runs inside the Docker Sandbox (sbx) ${judgment.sandboxName}`;
  if (isPortPublished) {
    return `${inside}, whose port ${port} is published to the host. Open ${url}`;
  }
  return [
    `${inside}. On the host, run:`,
    "",
    `sbx port publish ${judgment.sandboxName} ${port}:${port}`,
    "",
    `Then open ${url}`,
  ].join("\n");
}
