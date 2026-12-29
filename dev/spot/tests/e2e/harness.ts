import { test as base, expect, type Locator, type Page, type TestInfo } from "@playwright/test";
import { spawn, spawnSync, type ChildProcess } from "node:child_process";
import { randomBytes } from "node:crypto";
import { appendFileSync, chmodSync, createWriteStream, existsSync, mkdirSync } from "node:fs";
import { mkdtempSync, readFileSync, realpathSync, rmSync, writeFileSync } from "node:fs";
import { request } from "node:http";
import { createServer } from "node:net";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { stripVTControlCharacters } from "node:util";
import { fromMarkdown } from "mdast-util-from-markdown";
import { toString } from "mdast-util-to-string";
import * as v from "valibot";
import { parsed } from "../../../../plugins/spot/contract/message";
import gh from "../unit/server/recorded/gh-2.108.0.json" with { type: "json" };
import {
  caseOf,
  KINDS,
  PLACE,
  PLUGIN,
  PULL_REQUEST,
  SLIDES_PULL_REQUEST,
  VIDEO_PULL_REQUEST,
  type StepName,
} from "./case";
import { ModDouble } from "./mod";
import { recordingOf, workOf, type Recording, type Work } from "./recorded";
import { RECORDS, type PageLine, type RunRecord } from "./records";

export type Spot = {
  url: string;
  project: string;
  workOf: (name: string) => Work;
  workAt: (index: number) => Promise<{ agent: string; work: string | null; asked: string }>;
  commandsTaken: () => readonly string[];
  stopServer: () => Promise<void>;
  startServer: () => Promise<string[]>;
  did: (name: StepName, act: () => Promise<unknown>) => Promise<void>;
  then: (name: StepName, check: () => Promise<unknown>) => Promise<void>;
};

function freePort(): Promise<number> {
  return new Promise((resolve, reject) => {
    const probe = createServer();
    probe.on("error", reject);
    probe.listen(0, "127.0.0.1", () => {
      const address = probe.address();
      probe.close(() => resolve(typeof address === "object" && address ? address.port : 0));
    });
  });
}

function serve(
  project: string,
  env: Record<string, string | undefined>,
  log: string,
): Promise<ChildProcess> {
  const server = spawn("bun", [join(PLUGIN, "server", "main.ts")], { cwd: project, env });
  const kept = createWriteStream(log, { flags: "a" });
  server.stdout.pipe(kept);
  server.stderr.pipe(kept);
  return new Promise((resolve, reject) => {
    server.stdout.on("data", (chunk: Buffer) => {
      if (chunk.toString().startsWith("ready ")) resolve(server);
    });
    server.on("exit", (code) => reject(new Error(`spot's server stopped with ${code} first`)));
  });
}

async function exitOf(server: ChildProcess): Promise<void> {
  const exited = new Promise((resolve) => server.once("exit", resolve));
  const late = setTimeout(() => server.kill("SIGKILL"), 5_000);
  if (server.exitCode === null) await exited;
  clearTimeout(late);
}

async function stopAll(mod: ModDouble, server: ChildProcess): Promise<void> {
  await mod.stop();
  await exitOf(server);
}

function askToStop(socket: string): Promise<void> {
  return new Promise((resolve, reject) => {
    const sent = request({ socketPath: socket, method: "POST", path: "/stop" }, (answer) => {
      answer.resume();
      answer.on("end", resolve);
    });
    sent.on("error", reject);
    sent.end();
  });
}

function git(project: string, ...args: string[]): string {
  return spawnSync("git", args, { cwd: project, encoding: "utf-8" }).stdout.trim();
}

function putGh(bin: string): void {
  const { exitCode, stdout, stderr } = gh.calls["an open pull request"];
  mkdirSync(bin);
  writeFileSync(join(bin, "stdout"), stdout);
  writeFileSync(join(bin, "stderr"), stderr);
  writeFileSync(
    join(bin, "gh"),
    [
      "#!/bin/sh",
      '[ "$*" = "pr view --json baseRefName,number,url,state" ] || { echo "gh double: no record of gh $*" >&2; exit 2; }',
      `cat '${bin}/stdout'`,
      `cat '${bin}/stderr' >&2`,
      `exit ${exitCode}`,
    ].join("\n"),
  );
  chmodSync(join(bin, "gh"), 0o755);
}

const Manifest = v.object({ version: v.string() });
const Packages = v.object({ devDependencies: v.object({ "@playwright/test": v.string() }) });

function versionIn<const TSchema extends v.GenericSchema>(
  schema: TSchema,
  path: string,
  of: string,
): v.InferOutput<TSchema> {
  return parsed(
    schema,
    JSON.parse(readFileSync(path, "utf-8")),
    `${path} must name ${of}'s version`,
  );
}

function tookOf(
  title: string,
  recording: Recording,
  chromium: string,
  project: string,
  hasGh: boolean,
): RunRecord {
  return {
    case: title,
    spot: versionIn(Manifest, join(PLUGIN, ".claude-plugin", "plugin.json"), "spot").version,
    bun: spawnSync("bun", ["--version"], { encoding: "utf-8" }).stdout.trim(),
    playwright: versionIn(
      Packages,
      join(import.meta.dirname, "..", "..", "package.json"),
      "Playwright",
    ).devDependencies["@playwright/test"],
    chromium,
    claudeCode: recording.claudeCode,
    model: recording.model,
    ...(hasGh ? { gh: gh.gh } : {}),
    project,
    start: {
      head: git(project, "rev-parse", "HEAD"),
      isClean: git(project, "status", "--porcelain") === "",
      isWorkKept: existsSync(join(project, ".spot")),
    },
  };
}

function stepper(info: TestInfo, kind: PageLine["kind"]) {
  const record = info.outputPath(RECORDS.page);
  const keep = (line: PageLine) => appendFileSync(record, `${JSON.stringify(line)}\n`);
  return async (name: StepName, run: () => Promise<unknown>) =>
    base.step(name, async () => {
      try {
        const saw = await run();
        keep({ at: Date.now(), kind, name, passed: true, saw });
      } catch (error) {
        const said = stripVTControlCharacters(
          error instanceof Error ? error.message : String(error),
        );
        keep({ at: Date.now(), kind, name, passed: false, error: said });
        throw error;
      }
    });
}

export async function openMarked(page: Page, url: string): Promise<void> {
  await page.goto(url);
  await page.evaluate(() => Object.assign(window, { spotE2eLoad: "first" }));
}

export async function openReadme(page: Page, spot: Spot): Promise<void> {
  await spot.did("open the page", () => openMarked(page, spot.url));
  await spot.did("open README.md", () =>
    page.getByRole("treeitem", { name: new RegExp(`^${PLACE.path}`) }).click(),
  );
}

export async function openReadmeSource(page: Page, spot: Spot): Promise<void> {
  await openReadme(page, spot);
  await spot.did("show its source", () => page.getByRole("radio", { name: "Source" }).click());
}

export async function expectNoReload(page: Page): Promise<string | undefined> {
  const load = v.parse(
    v.optional(v.string()),
    await page.evaluate(() => ("spotE2eLoad" in window ? window.spotE2eLoad : undefined)),
  );
  expect(load).toBe("first");
  return load;
}

export async function send(field: Locator, text: string): Promise<void> {
  await field.fill(text);
  await field.press("Enter");
}

function shownStart(text: string): string {
  const [first] = fromMarkdown(text).children;
  return toString(first);
}

const Said = v.object({
  text: v.optional(v.string()),
  questions: v.optional(v.array(v.object({ question: v.string() }))),
});

function messagesOf(work: Work): string[] {
  return work.steps.flatMap((step) => {
    if (!("post" in step) || step.post !== "/messages") return [];
    const { text, questions } = v.parse(Said, step.body);
    return [text === undefined ? (questions?.[0]?.question ?? "") : shownStart(text)];
  });
}

export function exchangeOf(thread: Locator, index: number): Locator {
  return thread.locator(":scope > ol > li").nth(index);
}

type Stand = "Waiting" | "Doing" | "Done";

export async function expectStand(part: Locator, stand: Stand): Promise<Stand> {
  await expect(part.getByText(stand, { exact: true })).toBeVisible();
  return stand;
}

async function expectMessages(exchange: Locator, work: Work, count?: number): Promise<string[]> {
  const shown = messagesOf(work).slice(0, count);
  expect(shown.length).toBeGreaterThan(0);
  for (const message of shown) await expect(exchange).toContainText(message);
  return shown;
}

export async function expectDoing(exchange: Locator, work: Work) {
  const [firstWord] = await expectMessages(exchange, work, 1);
  return { stand: await expectStand(exchange, "Doing"), firstWord };
}

export async function expectDone(exchange: Locator, work: Work) {
  const stand = await expectStand(exchange, "Done");
  return { stand, messages: await expectMessages(exchange, work) };
}

async function offsetOf(row: Locator, line: Locator): Promise<number> {
  const [card, number] = [await row.boundingBox(), await line.boundingBox()];
  if (card === null || number === null) throw new Error("the thread or its line isn't shown");
  return card.y - number.y;
}

export async function expectBeside(row: Locator, line: Locator): Promise<number> {
  const height = (await line.boundingBox())?.height ?? 0;
  expect(height).toBeGreaterThan(0);
  await expect.poll(async () => Math.abs(await offsetOf(row, line))).toBeLessThan(height);
  return offsetOf(row, line);
}

export function addedLineOf(work: Work, path: string, before: readonly string[]): string {
  const fixed = work.steps.findLast((step) => "files" in step);
  const text = fixed !== undefined && "files" in fixed ? (fixed.files[path] ?? "") : "";
  const added = text.split("\n").find((line) => line !== "" && !before.includes(line)) ?? "";
  expect(added).not.toBe("");
  return added;
}

export async function expectToItsWorker(spot: Spot, reply: string) {
  const [took, followed] = [await spot.workAt(0), await spot.workAt(1)];
  expect(followed.agent).toBe(took.agent);
  expect(followed.work).toBe(reply);
  return { worker: took.agent, ...followed };
}

export const test = base.extend<{ spot: Spot }>({
  spot: async ({ browser }, use, info) => {
    const clean = realpathSync(mkdtempSync(join(tmpdir(), "spot-e2e-")));
    const project = join(clean, "tidy");
    const home = join(clean, "home");
    const data = join(clean, "data");
    const bin = join(clean, "bin");
    mkdirSync(home);
    mkdirSync(data);
    mkdirSync(info.outputDir, { recursive: true });
    writeFileSync(info.outputPath(RECORDS.page), "");
    const runRecord = info.outputPath(RECORDS.run);
    let run: RunRecord | undefined;
    let mod: ModDouble | undefined;
    let server: ChildProcess | undefined;
    const played = caseOf(info.title);
    const recording = recordingOf(played.slug);
    const hasGh = [PULL_REQUEST, SLIDES_PULL_REQUEST, VIDEO_PULL_REQUEST, KINDS].includes(
      played.project,
    );
    try {
      spawnSync("sh", [played.project, project], { stdio: "ignore" });
      if (hasGh) putGh(bin);
      run = tookOf(info.title, recording, browser.version(), project, hasGh);
      writeFileSync(runRecord, `${JSON.stringify(run, null, 1)}\n`);
      const token = randomBytes(16).toString("base64url");
      const port = await freePort();
      const socket = join(clean, "spot.sock");
      const env = {
        ...process.env,
        HOME: home,
        ...(hasGh ? { PATH: `${bin}:${process.env.PATH}` } : {}),
      };
      const serveWith = (working: string[]) =>
        serve(
          project,
          {
            ...env,
            SPOT_TOKEN: token,
            SPOT_ADDRESS: "127.0.0.1",
            SPOT_PORT: String(port),
            SPOT_SOCKET: socket,
            SPOT_DATA: data,
            SPOT_WORKING: working.join(","),
          },
          info.outputPath(RECORDS.server),
        );
      server = await serveWith([]);
      const double = new ModDouble(socket, project, recording, info.outputPath(RECORDS.mod));
      mod = double;
      await double.start();
      await use({
        url: `http://127.0.0.1:${port}/#token=${token}`,
        project,
        workOf: (name) => workOf(recording, name),
        workAt: async (index) => {
          await expect.poll(() => double.works.length).toBeGreaterThan(index);
          const work = double.works[index];
          if (work === undefined) throw new Error(`the double started no work ${index}`);
          return work;
        },
        commandsTaken: () => double.took.map(({ command }) => command),
        stopServer: async () => {
          if (server === undefined) return;
          await askToStop(socket);
          await exitOf(server);
        },
        startServer: async () => {
          const working = double.working();
          server = await serveWith(working);
          await double.postSession();
          return working;
        },
        did: stepper(info, "did"),
        then: stepper(info, "then"),
      });
    } finally {
      if (mod !== undefined && server !== undefined) await stopAll(mod, server);
      rmSync(clean, { recursive: true, force: true });
      if (run !== undefined) {
        const error = info.errors[0]?.message;
        run.end = { status: info.status ?? "unknown", ...(error === undefined ? {} : { error }) };
        writeFileSync(runRecord, `${JSON.stringify(run, null, 1)}\n`);
      }
    }
  },
});

export { expect };
