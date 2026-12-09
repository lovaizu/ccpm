// What the judgment of whether the session runs inside a Docker Sandbox (sbx), by SANDBOX_NAME,
// changes: the address that spot's server listens on, and what /spot:up tells the user to open the
// page.
import { isEveryAddress } from "../server/every";

/**
 * spot's judgment of where the session runs: inside the sbx sandbox `sandboxName`, or outside sbx.
 */
export type Judgment = { isInsideSbx: true; sandboxName: string } | { isInsideSbx: false };

// A name that the command in the tool start's result holds as one word of the host's shell.
const NAME = /^[A-Za-z0-9][A-Za-z0-9_.-]*$/;

/**
 * Gives the judgment of `sandboxName`, the value of SANDBOX_NAME: outside sbx where it's unset, and
 * else inside the sandbox it names. Throws Error, naming the value and what it accepts, where the
 * value isn't a name of letters, digits, `_`, `.`, and `-`.
 */
export function judgmentOf(sandboxName: string | undefined): Judgment {
  if (sandboxName === undefined) return { isInsideSbx: false };
  if (!NAME.test(sandboxName)) {
    throw new Error(
      `spot: SANDBOX_NAME must be the name of the Docker Sandbox (sbx) that this session runs in, of letters, digits, "_", ".", and "-", or unset outside one, not ${JSON.stringify(sandboxName)}`,
    );
  }
  return { isInsideSbx: true, sandboxName };
}

/**
 * Gives the address that spot's server listens on: `setting`, the value of SPOT_ADDRESS, where the
 * user set one, else 0.0.0.0 inside sbx, so that a port published to the host reaches it, and
 * 127.0.0.1 outside.
 */
export function addressOf(judgment: Judgment, setting: string): string {
  if (setting !== "") return setting;
  return judgment.isInsideSbx ? "0.0.0.0" : "127.0.0.1";
}

/**
 * Gives what /spot:up tells the user to open the page at `url`. Inside sbx, it says how the host's
 * browser reaches the page, as `address` and `isPortPublished` decide; outside, they change nothing.
 */
export function startResultOf(
  judgment: Judgment,
  address: string,
  url: string,
  isPortPublished: boolean,
): string {
  if (!judgment.isInsideSbx) {
    return `spot found SANDBOX_NAME unset, so this session runs outside a Docker Sandbox (sbx). Open ${url}`;
  }
  const port = new URL(url).port;
  const inside = `spot found SANDBOX_NAME set to ${judgment.sandboxName}, so this session runs inside the Docker Sandbox (sbx) ${judgment.sandboxName}`;
  // The host's browser reaches a published port at the host's 127.0.0.1, which the sandbox's
  // loopback never answers, and the server answers only the host that it gave in the URL.
  if (!isEveryAddress(address)) {
    return `${inside}, and its server listens on ${address} alone, as SPOT_ADDRESS sets it. The host's browser opens the page through a port published to the host only where the server listens on every address of the sandbox, 0.0.0.0 or ::. To open the page from the host, run /spot:dn, remove SPOT_ADDRESS from the env of your Claude Code settings or set it to 0.0.0.0, then start a new session and run /spot:up. Inside the sandbox, open ${url}`;
  }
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
