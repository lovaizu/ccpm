// Whether the page's port is published to the host of the Docker Sandbox (sbx) that the session
// runs in. The sandbox reaches the host's loopback as host.docker.internal.
import type { EngineInterface } from "claude-code";
import { PROBE_PATH, proofOf } from "../contract/address";

export async function isPublished($: EngineInterface, url: string): Promise<boolean> {
  const page = new URL(url);
  const token = new URLSearchParams(page.hash.slice(1)).get("token") ?? "";
  let answer: { ok: boolean; text: string };
  try {
    answer = await $.http.fetch(`http://host.docker.internal:${page.port}${PROBE_PATH}`);
  } catch {
    // Whatever stops the request, the port doesn't reach this server, and /spot:up says to publish
    // it.
    return false;
  }
  return answer.ok && answer.text.trim() === (await proofOf(token));
}
