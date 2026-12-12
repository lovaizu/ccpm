// What the judgment of whether the session runs inside a Docker Sandbox (sbx), by SANDBOX_NAME,
// changes: the address that spot's server listens on, and what /spot:up tells the user to open the
// page.
import { isEveryAddress } from "../server/every";
import { PUBLISHED_PORTS } from "../server/ports";

export type Judgment = { isInsideSbx: true; sandboxName: string } | { isInsideSbx: false };

// A name that the command in the tool start's result holds as one word of the host's shell.
const NAME = /^[A-Za-z0-9][A-Za-z0-9_.-]*$/;

export function judgmentOf(sandboxName: string | undefined): Judgment {
  if (sandboxName === undefined) return { isInsideSbx: false };
  if (!NAME.test(sandboxName)) {
    throw new Error(
      `spot: SANDBOX_NAME must be the name of the Docker Sandbox (sbx) that this session runs in, of letters, digits, "_", ".", and "-", or unset outside one, not ${JSON.stringify(sandboxName)}`,
    );
  }
  return { isInsideSbx: true, sandboxName };
}

/** Inside sbx, a port published to the host reaches only a server on every address. */
export function addressOf(judgment: Judgment, setting: string): string {
  if (setting !== "") return setting;
  return judgment.isInsideSbx ? "0.0.0.0" : "127.0.0.1";
}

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
  // sbx publishes no range of ports, but takes several in one call.
  const isInRange = PUBLISHED_PORTS.includes(Number(port));
  const ports = isInRange ? PUBLISHED_PORTS : [Number(port)];
  const specs = ports.map((each) => `${each}:${each}`).join(" ");
  const run = isInRange
    ? `On the host, run this once, as it publishes ports ${PUBLISHED_PORTS[0]} to ${PUBLISHED_PORTS.at(-1)}, where spot's pages in this sandbox listen:`
    : "On the host, run:";
  return [
    `${inside}. ${run}`,
    "",
    `sbx port publish ${judgment.sandboxName} ${specs}`,
    "",
    `Then open ${url}`,
  ].join("\n");
}
