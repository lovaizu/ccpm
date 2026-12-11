// The double of spot's mod: it stands in for hooks/register.ts, the Claude Code session that it runs
// in, and spot's workers. It takes the page's commands from spot's server over its Unix socket, as
// the mod pulls them, and runs a command of a script as the mod does. It holds each comment and
// reply by the mod's own command table and queues, one at a time on each file, starts a recorded
// worker for a comment, sends a reply to the worker of its thread, and replays that worker's
// recorded work on it: each post of the mod to the server, and each file that the work changed, in
// order and at its recorded time, so that each state lasts on the page as long as the user saw it.
// A comment or reply whose work the record doesn't hold gets its worker started, and nothing more,
// as no recorded worker did that work. It keeps each thing it took and did as a line of JSON in its
// record.
import { spawnSync } from "node:child_process";
import { appendFileSync, writeFileSync } from "node:fs";
import { request } from "node:http";
import { join } from "node:path";
import { setTimeout as sleep } from "node:timers/promises";
import { routeOf, type Asked } from "../../../../plugins/spot/hooks/commands";
import { Workers } from "../../../../plugins/spot/hooks/workers";
import { PLUGIN } from "./case";
import { workerOf, workTo, type Recording, type Work } from "./recorded";
import type { ModLine } from "./records";

// How often the mod asks the server for the page's commands, as hooks/register.ts's PULL_MS.
const PULL_MS = 250;

type Command = { id: string; command: string; params: Record<string, unknown> };

type Untimed<Line> = Line extends unknown ? Omit<Line, "at"> : never;

export class ModDouble {
  readonly #socket: string;
  readonly #project: string;
  readonly #record: string;
  readonly #env: Record<string, string>;
  readonly #recording: Recording;
  readonly #workers = new Workers<Asked>();
  #pull: ReturnType<typeof setInterval> | undefined;
  #isPulling = false;
  readonly #stopped = new AbortController();
  readonly #working = new Set<Promise<void>>();
  /** Each comment and reply that a worker took, in order: its id, the worker, and the work. */
  readonly works: { id: string; agent: string; work: string | null }[] = [];

  /**
   * A double that reaches the server at `socket`, runs the scripts in the repository `project`
   * with the environment `env`, replays the works of `recording`, and keeps its record at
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

  /** Stops the pull and each replay, and stops the server as /spot:dn does. */
  async stop(): Promise<void> {
    this.#stopped.abort();
    clearInterval(this.#pull);
    // Each work's record ends with the post under way as the run ended.
    await Promise.all(this.#working);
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
    if (route?.to !== "worker") {
      await this.#post("/results", {
        id: command.id,
        result: { error: `spot: the E2E test's mod carries no ${command.command}` },
      });
      return;
    }
    const asked = route.work(command.params, command.id);
    await this.#post("/results", { id: command.id, result: { taken: true } });
    if (this.#workers.take(asked)) this.#begin(asked);
  }

  // A comment's worker is the one recorded for its prompt; a reply goes to the worker of its
  // thread, as the mod sends it.
  async #work(asked: Asked): Promise<void> {
    const isComment = "prompt" in asked;
    const text = isComment ? asked.prompt : asked.reply;
    const agent = isComment
      ? (workerOf(this.#recording, text) ?? `unrecorded ${asked.id}`)
      : (this.#workers.agentOf(asked.thread) as string);
    const work = workTo(this.#recording, agent, text);
    this.#workers.started(asked, agent);
    this.works.push({ id: asked.id, agent, work: work?.name ?? null });
    this.#keep({
      kind: isComment ? "started" : "sent",
      id: asked.id,
      thread: asked.thread,
      agent,
      asked: text,
      work: work?.name ?? null,
    });
    if (work === undefined) {
      await this.#post("/states", { id: asked.id, state: "doing" });
      return;
    }
    if (!(await this.#replay(asked.id, work))) return;
    this.#keep({ kind: "handed over", id: asked.id, note: work.note });
    const next = this.#workers.end(asked);
    if (next !== undefined) this.#begin(next);
  }

  #begin(asked: Asked): void {
    const working = this.#work(asked).catch(() => {
      // The server has stopped, as at the end of the run.
    });
    this.#working.add(working);
    void working.finally(() => this.#working.delete(working));
  }

  // Gives false where the run stopped before the work's end.
  async #replay(id: string, work: Work): Promise<boolean> {
    const start = Date.now();
    for (const step of work.steps) {
      await sleep(Math.max(0, start + step.after - Date.now()), undefined, {
        signal: this.#stopped.signal,
      }).catch(() => undefined);
      if (this.#stopped.signal.aborted) return false;
      if ("files" in step) {
        for (const [path, text] of Object.entries(step.files)) {
          writeFileSync(join(this.#project, path), text);
          this.#keep({ kind: "wrote", id, path });
        }
      } else {
        await this.#post(step.post, { id, ...step.body });
      }
    }
    return true;
  }
}
