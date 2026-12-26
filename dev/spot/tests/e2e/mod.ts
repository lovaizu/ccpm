import { appendFileSync, writeFileSync } from "node:fs";
import { request } from "node:http";
import { join } from "node:path";
import { setTimeout as sleep } from "node:timers/promises";
import {
  type Command,
  type Comment,
  commandsOf,
  type Reply,
} from "../../../../plugins/spot/contract/commands";
import { type Asked, workOf } from "../../../../plugins/spot/hooks/domain/prompts";
import { Workers } from "../../../../plugins/spot/hooks/domain/workers";
import { answerTo, inProject, workerOf, workTo, type Recording, type Work } from "./recorded";
import type { ModLine } from "./records";

// How often the mod asks the server for the page's commands, as hooks/lifecycle.ts's PULL_MS.
const PULL_MS = 250;

function withoutSeen<T extends Comment | Reply>(command: T): T {
  return { ...command, params: { ...command.params, seen: undefined } };
}

type Untimed<Line> = Line extends unknown ? Omit<Line, "at"> : never;

export class ModDouble {
  readonly #socket: string;
  readonly #project: string;
  readonly #record: string;
  readonly #recording: Recording;
  readonly #workers = new Workers<Asked>();
  #pull: ReturnType<typeof setInterval> | undefined;
  #isPulling = false;
  readonly #stopped = new AbortController();
  readonly #working = new Set<Promise<void>>();
  readonly works: { agent: string; work: string | null; asked: string }[] = [];
  readonly took: Command[] = [];
  // Each comment or reply taken and not yet ended, as the mod's domain/workers.ts holds them for
  // SPOT_WORKING.
  readonly #unended = new Set<string>();
  readonly #stops = new Map<string, AbortController>();

  constructor(socket: string, project: string, recording: Recording, record: string) {
    this.#socket = socket;
    this.#project = project;
    this.#recording = recording;
    this.#record = record;
    writeFileSync(record, "");
  }

  #keep(line: Untimed<ModLine>): void {
    appendFileSync(this.#record, `${JSON.stringify({ at: Date.now(), ...line })}\n`);
  }

  #call(
    method: string,
    path: string,
    body?: unknown,
    signal?: AbortSignal,
  ): Promise<{ status: number; text: string }> {
    return new Promise((resolve, reject) => {
      const sent = request({ socketPath: this.#socket, method, path, signal }, (answer) => {
        let text = "";
        answer.on("data", (chunk: Buffer) => (text += chunk.toString()));
        answer.on("end", () => resolve({ status: answer.statusCode ?? 0, text }));
      });
      sent.on("error", reject);
      sent.end(body === undefined ? undefined : JSON.stringify(body));
    });
  }

  async #post(path: string, body: Record<string, unknown>, signal?: AbortSignal): Promise<void> {
    const { status } = await this.#call("POST", path, body, signal);
    this.#keep({ kind: "posted", path, body, status });
  }

  working(): string[] {
    return [...this.#unended];
  }

  // The session as the mod posts it before its first read of the header, by setBusy, and again to a
  // server that started anew.
  async postSession(): Promise<void> {
    await this.#post("/session", { isBusy: false });
  }

  async start(): Promise<void> {
    await this.postSession();
    this.#pull = setInterval(() => void this.#pullOnce(), PULL_MS);
  }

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
      for (const command of commandsOf(JSON.parse(taken.text))) {
        this.#keep({ kind: "took", ...command });
        this.took.push(command);
        await this.#carry(command);
      }
    } catch {
      // The server has stopped, as at the end of the run.
    } finally {
      this.#isPulling = false;
    }
  }

  async #translate(command: Command): Promise<void> {
    const answer = answerTo(this.#recording, command.command, command.params);
    if (answer === undefined) {
      await this.#post("/results", {
        id: command.id,
        result: { error: `spot: the E2E test's record holds no answer to ${command.command}` },
      });
      return;
    }
    for (const part of answer.parts) await this.#post("/parts", { id: command.id, part });
    await this.#post("/results", { id: command.id, result: answer.result });
  }

  // As the mod stops a worker, which then reports that it was stopped.
  async #stopWork(ids: string[]): Promise<void> {
    for (const agentId of this.#workers.agentsOn(ids)) {
      const asked = this.#workers.workOf(agentId);
      if (asked === undefined) continue;
      this.#stops.get(asked.id)?.abort();
      await this.#post("/endings", { id: asked.id, stopped: true });
      this.#end(asked);
    }
    for (const { id } of this.#workers.drop(ids)) {
      this.#unended.delete(id);
      await this.#post("/endings", { id, stopped: true });
    }
  }

  #end(asked: Asked): void {
    this.#unended.delete(asked.id);
    const next = this.#workers.end(asked);
    if (next !== undefined) this.#begin(next);
  }

  async #carry(command: Command): Promise<void> {
    if (command.command === "stop") {
      await this.#stopWork(command.params.exchanges);
      return;
    }
    if (command.command === "passage" || command.command === "names") {
      await this.#translate(command);
      return;
    }
    if (command.command !== "comment" && command.command !== "reply") {
      await this.#post("/results", {
        id: command.id,
        result: { error: `spot: the E2E test's mod carries no ${command.command}` },
      });
      return;
    }
    // The works were recorded before a comment carried the lines around its pick, so the prompt that
    // finds a work goes without them.
    const asked = workOf(withoutSeen(command));
    await this.#post("/results", { id: command.id, result: { taken: true } });
    this.#unended.add(asked.id);
    if (this.#workers.take(asked)) this.#begin(asked);
  }

  async #work(asked: Asked): Promise<void> {
    const isComment = "prompt" in asked;
    const text = isComment ? asked.prompt : asked.reply;
    const agent =
      (isComment ? workerOf(this.#recording, text) : this.#workers.agentOf(asked.thread)) ??
      `unrecorded ${asked.id}`;
    const work = workTo(this.#recording, agent, text);
    this.#workers.started(asked, agent);
    this.works.push({ agent, work: work?.name ?? null, asked: text });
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
    const stop = new AbortController();
    this.#stops.set(asked.id, stop);
    const stopped = AbortSignal.any([this.#stopped.signal, stop.signal]);
    if (!(await this.#replay(asked.id, work, stopped))) return;
    this.#keep({ kind: "handed over", id: asked.id, note: work.note });
    this.#end(asked);
  }

  #begin(asked: Asked): void {
    const working = this.#work(asked).catch(() => {
      // The server has stopped, as at the end of the run.
    });
    this.#working.add(working);
    void working.finally(() => this.#working.delete(working));
  }

  async #replay(id: string, work: Work, stopped: AbortSignal): Promise<boolean> {
    let start = Date.now();
    for (const step of work.steps) {
      await sleep(Math.max(0, start + step.after - Date.now()), undefined, {
        signal: stopped,
      }).catch(() => undefined);
      if (stopped.aborted) return false;
      if ("files" in step) {
        for (const [path, text] of Object.entries(step.files)) {
          writeFileSync(join(this.#project, path), text);
          this.#keep({ kind: "wrote", id, path });
        }
      } else if (step.post === "/permissions") {
        // The answer waits for the user's decision, and what the worker does next waits with it.
        const asked = Date.now();
        await this.#post(step.post, inProject({ id, ...step.body }, this.#project), stopped);
        start += Date.now() - asked;
      } else {
        await this.#post(step.post, { id, ...step.body });
      }
    }
    return true;
  }
}
