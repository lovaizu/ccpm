// Whether the page's port is published to the host of the Docker Sandbox (sbx) that the session
// runs in: the mod asks its own server through host.docker.internal at that port, which the
// sandbox reaches as the host's loopback, and takes the server's proof of the token as the answer.
import type { EngineInterface } from "claude-code";
import { PROBE_PATH, proofOf } from "../server/probe";

/**
 * Gives whether the host's port of the page at `url`, as `/spot:up` gives it with `#token=`,
 * reaches this session's server: true only where the answer at that port is the server's proof of
 * the token, and false where the request fails, as it does with no port published, or another
 * server answers.
 */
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
