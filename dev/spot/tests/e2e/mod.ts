// The double of spot's mod: it stands in for hooks/register.ts and the Claude Code session that it
// runs in. It takes the page's commands from spot's server over its Unix socket, as the mod pulls
// them, runs a command of a script as the mod does, and, for a comment or a reply, makes the
// prompt by the mod's own command table and replays Claude Code's recorded reply to that prompt:
// the posts that the mod makes as the turn starts and ends, in the mod's order, and each file that
// the turn changed. A prompt that the record holds no reply to gets none, as no recorded Claude
// Code answered it. It keeps each thing it took and did as a line of JSON in its record.
import { spawnSync } from "node:child_process";
import { appendFileSync, writeFileSync } from "node:fs";
import { request } from "node:http";
import { join } from "node:path";
import { routeOf } from "../../../../plugins/spot/hooks/commands";
import { PLUGIN } from "./case";
import { replyTo, type Recording, type Reply } from "./recorded";
import type { ModLine } from "./records";

// How often the mod asks the server for the page's commands, as hooks/register.ts's PULL_MS.
const PULL_MS = 250;

/** A command of the page, as the server hands it to the mod. */
type Command = { id: string; command: string; params: Record<string, unknown> };

// Each line of the record without its time, as the double makes it.
type Untimed<Line> = Line extends unknown ? Omit<Line, "at"> : never;

export class ModDouble {
  readonly #socket: string;
  readonly #project: string;
  readonly #record: string;
  readonly #env: Record<string, string>;
  readonly #recording: Recording;
  #pull: ReturnType<typeof setInterval> | undefined;
  #isPulling = false;
  /** Each prompt that the double made, in order, with its command's id. */
  readonly prompts: { id: string; text: string }[] = [];

  /**
   * A double that reaches the server at `socket`, runs the scripts in the repository `project`
   * with the environment `env`, replays the replies of `recording`, and keeps its record at
   * `record`.
   */
  constructor(
    socket: string,
    project: string,
    env: Record<string, string>,
    recording: Recording,
    record: string,
  ) {
    this.#socket = socket;
    this.#project = project;
    this.#env = env;
    this.#recording = recording;
    this.#record = record;
    writeFileSync(record, "");
  }

  #keep(line: Untimed<ModLine>): void {
    appendFileSync(this.#record, `${JSON.stringify({ at: Date.now(), ...line })}\n`);
  }

  // Sends `body` to the server's side for the mod at `path`, and gives its status and text.
  #call(method: string, path: string, body?: unknown): Promise<{ status: number; text: string }> {
    return new Promise((resolve, reject) => {
      const sent = request({ socketPath: this.#socket, method, path }, (answer) => {
        let text = "";
        answer.on("data", (chunk: Buffer) => (text += chunk.toString()));
        answer.on("end", () => resolve({ status: answer.statusCode ?? 0, text }));
      });
      sent.on("error", reject);
      sent.end(body === undefined ? undefined : JSON.stringify(body));
    });
  }

  async #post(path: string, body: Record<string, unknown>): Promise<void> {
    const { status } = await this.#call("POST", path, body);
    this.#keep({ kind: "posted", path, body, status });
  }

  /** Starts to pull the page's commands, as the mod does once the server is ready. */
  async start(): Promise<void> {
    // The session as the mod posts it before its first read of the header, by setBusy.
    await this.#post("/session", { isBusy: false });
    this.#pull = setInterval(() => void this.#pullOnce(), PULL_MS);
  }

  /** Stops the pull, and stops the server as /spot:dn does. */
  async stop(): Promise<void> {
    clearInterval(this.#pull);
    await this.#call("POST", "/stop").catch(() => undefined);
  }

  async #pullOnce(): Promise<void> {
    if (this.#isPulling) return;
    this.#isPulling = true;
    try {
      const taken = await this.#call("GET", "/commands");
      for (const command of JSON.parse(taken.text) as Command[]) {
        this.#keep({ kind: "took", ...command });
        await this.#carry(command);
      }
    } catch {
      // The server has stopped, as at the end of the run.
    } finally {
      this.#isPulling = false;
    }
  }

  // Carries out a command by the mod's route for it, and posts its result, as the mod does.
  async #carry(command: Command): Promise<void> {
    const route = routeOf(command.command);
    if (route?.to === "script") {
      const ran = spawnSync("bun", [join(PLUGIN, "scripts", `${route.script}.ts`)], {
        cwd: this.#project,
        env: this.#env,
        input: JSON.stringify(command.params),
        encoding: "utf-8",
      });
      this.#keep({ kind: "ran", script: route.script, exitCode: ran.status ?? -1 });
      const result = ran.status === 0 ? JSON.parse(ran.stdout) : { error: ran.stderr.trim() };
      await this.#post("/results", { id: command.id, result });
      return;
    }
    if (route?.to !== "prompt") {
      await this.#post("/results", {
        id: command.id,
        result: { error: `spot: the E2E test's mod carries no ${command.command}` },
      });
      return;
    }
    const text = route.text(command.params, command.id);
    const reply = replyTo(this.#recording, text, command.id);
    this.prompts.push({ id: command.id, text });
    this.#keep({ kind: "prompt", id: command.id, text, reply: reply?.name ?? null });
    if (reply === undefined) {
      // Claude Code took the prompt, and its turn runs with no answer that the record holds.
      await this.#post("/results", { id: command.id, result: { submitted: true } });
      return;
    }
    await this.#replay(command.id, reply);
  }

  // Posts what the mod posts as the turn of the prompt `id` starts and ends, with the recorded
  // reply, after the turn has changed the files that it changed: the turn's start, as the session
  // takes the prompt of an idle session at once; the prompt taken; the turn's end; and the answer,
  // or, where the turn handed the prompt to a subagent, the sentence it ended with, then the
  // subagent's report.
  async #replay(id: string, reply: Reply): Promise<void> {
    await this.#post("/session", { isBusy: true });
    await this.#post("/progress", { id, progress: "running" });
    await this.#post("/results", { id, result: { submitted: true } });
    for (const [path, text] of Object.entries(reply.files)) {
      writeFileSync(join(this.#project, path), text);
      this.#keep({ kind: "wrote", path });
    }
    await this.#post("/session", { isBusy: false });
    if (reply.handoff !== undefined) await this.#post("/handoffs", { id, handoff: reply.handoff });
    await this.#post("/answers", { id, answer: reply.answer });
  }
}
