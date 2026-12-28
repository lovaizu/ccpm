import { isEveryAddress, PUBLISHED_PORTS } from "../../contract/address";

export type Sandbox = { isInsideSbx: true; sandboxName: string } | { isInsideSbx: false };

const ONE_WORD_OF_A_SHELL = /^[A-Za-z0-9][A-Za-z0-9_.-]*$/;

export function sandboxOf(sandboxName: string | undefined): Sandbox {
  if (sandboxName === undefined) return { isInsideSbx: false };
  if (!ONE_WORD_OF_A_SHELL.test(sandboxName)) {
    throw new Error(
      `spot: SANDBOX_NAME must be the name of the Docker Sandbox (sbx) that this session runs in, of letters, digits, "_", ".", and "-", or unset outside one, not ${JSON.stringify(sandboxName)}`,
    );
  }
  return { isInsideSbx: true, sandboxName };
}

export function listenAddressOf(sandbox: Sandbox, setting: string): string {
  if (setting !== "") return setting;
  return sandbox.isInsideSbx ? "0.0.0.0" : "127.0.0.1";
}

export function startResultOf(
  sandbox: Sandbox,
  address: string,
  url: string,
  isPortPublished: boolean,
): string {
  if (!sandbox.isInsideSbx) {
    return `spot found SANDBOX_NAME unset, so this session runs outside a Docker Sandbox (sbx). Open ${url}`;
  }
  const port = new URL(url).port;
  const inside = `spot found SANDBOX_NAME set to ${sandbox.sandboxName}, so this session runs inside the Docker Sandbox (sbx) ${sandbox.sandboxName}`;
  if (!isEveryAddress(address)) {
    return `${inside}, and its server listens on ${address} alone, as SPOT_ADDRESS sets it. The host's browser opens the page through a port published to the host only where the server listens on every address of the sandbox, 0.0.0.0 or ::. To open the page from the host, run /spot:dn, remove SPOT_ADDRESS from the env of your Claude Code settings or set it to 0.0.0.0, then start a new session and run /spot:up. Inside the sandbox, open ${url}`;
  }
  if (isPortPublished) {
    return `${inside}, whose port ${port} is published to the host. Open ${url}`;
  }
  const isInRange = PUBLISHED_PORTS.includes(Number(port));
  const ports = isInRange ? PUBLISHED_PORTS : [Number(port)];
  const specs = ports.map((each) => `${each}:${each}`).join(" ");
  const run = isInRange
    ? `On the host, run this once, as it publishes ports ${PUBLISHED_PORTS[0]} to ${PUBLISHED_PORTS.at(-1)}, where spot's pages in this sandbox listen:`
    : "On the host, run:";
  return [
    `${inside}. ${run}`,
    "",
    `sbx port publish ${sandbox.sandboxName} ${specs}`,
    "",
    `Then open ${url}`,
  ].join("\n");
}
