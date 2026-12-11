import { test as base, expect, type Locator, type Page, type TestInfo } from "@playwright/test";
import { spawn, spawnSync, type ChildProcess } from "node:child_process";
import { randomBytes } from "node:crypto";
import { appendFileSync, chmodSync, createWriteStream, existsSync, mkdirSync } from "node:fs";
import { mkdtempSync, readFileSync, realpathSync, rmSync, writeFileSync } from "node:fs";
import { createServer } from "node:net";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { stripVTControlCharacters } from "node:util";
import { fromMarkdown } from "mdast-util-from-markdown";
import { toString } from "mdast-util-to-string";
import gh from "../unit/scripts/recorded/gh-2.105.0.json" with { type: "json" };
import { caseOf, PLACE, PLUGIN, PULL_REQUEST, type StepName } from "./case";
import { ModDouble } from "./mod";
import { recordingOf, type Recording, type Work } from "./recorded";
import { RECORDS, type PageLine, type RunRecord } from "./records";

export type Spot = {
  url: string;
  project: string;
  recording: Recording;
  workAt: (index: number) => Promise<{ agent: string; work: string | null }>;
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

function serve(project: string, env: Record<string, string>, log: string): Promise<ChildProcess> {
  const server = spawn("bun", [join(PLUGIN, "server", "index.ts")], { cwd: project, env });
  const kept = createWriteStream(log);
  server.stdout.pipe(kept);
  server.stderr.pipe(kept);
  return new Promise((resolve, reject) => {
    server.stdout.on("data", (chunk: Buffer) => {
      if (chunk.toString().startsWith("ready ")) resolve(server);
    });
    server.on("exit", (code) => reject(new Error(`spot's server stopped with ${code} first`)));
  });
}

async function stopAll(mod: ModDouble, server: ChildProcess): Promise<void> {
  await mod.stop();
  const exited = new Promise((resolve) => server.once("exit", resolve));
  const late = setTimeout(() => server.kill("SIGKILL"), 5_000);
  if (server.exitCode === null) await exited;
  clearTimeout(late);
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
      '[ "$*" = "pr view --json baseRefName" ] || { echo "gh double: no record of gh $*" >&2; exit 2; }',
      `cat '${bin}/stdout'`,
      `cat '${bin}/stderr' >&2`,
      `exit ${exitCode}`,
    ].join("\n"),
  );
  chmodSync(join(bin, "gh"), 0o755);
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
    spot: JSON.parse(readFileSync(join(PLUGIN, ".claude-plugin", "plugin.json"), "utf-8")).version,
    bun: spawnSync("bun", ["--version"], { encoding: "utf-8" }).stdout.trim(),
    playwright: JSON.parse(
      readFileSync(join(import.meta.dirname, "..", "..", "package.json"), "utf-8"),
    ).devDependencies["@playwright/test"],
    chromium,
    claudeCode: recording.claudeCode,
    model: recording.model,
    ...(hasGh ? { gh: gh.gh } : {}),
    start: {
      head: git(project, "rev-parse", "HEAD"),
      isClean: git(project, "status", "--porcelain") === "",
      isWorkKept: existsSync(join(project, ".spot")),
    },
  };
}

// A step that fails goes in the record of the page before the run fails, so that the record of a run
// stopped at a step shows the step.
function stepper(info: TestInfo, kind: PageLine["kind"]) {
  const record = info.outputPath(RECORDS.page);
  return async (name: StepName, run: () => Promise<unknown>) =>
    base.step(name, async () => {
      try {
        const saw = await run();
        const line: PageLine = { at: Date.now(), kind, name, passed: true, saw };
        appendFileSync(record, `${JSON.stringify(line)}\n`);
      } catch (error) {
        // Playwright colors its messages for a terminal; the record keeps the words alone.
        const said = stripVTControlCharacters(
          error instanceof Error ? error.message : String(error),
        );
        const line: PageLine = { at: Date.now(), kind, name, passed: false, error: said };
        appendFileSync(record, `${JSON.stringify(line)}\n`);
        throw error;
      }
    });
}

// A reload of the page takes the mark away, so that loadOf() tells whether the page reloaded.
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

export function loadOf(page: Page): Promise<string | undefined> {
  return page.evaluate(() => (window as { spotE2eLoad?: string }).spotE2eLoad);
}

// The page shows a message's Markdown rendered, so a Then finds its rendered text.
function shownStart(text: string): string {
  const [first] = fromMarkdown(text).children;
  return toString(first);
}

function messagesOf(work: Work): string[] {
  return work.steps.flatMap((step) => {
    if (!("post" in step) || step.post !== "/messages") return [];
    const { text, questions } = step.body as { text?: string; questions?: { question: string }[] };
    return [text === undefined ? (questions?.[0]?.question ?? "") : shownStart(text)];
  });
}

export function exchangeOf(thread: Locator, index: number): Locator {
  return thread.locator(":scope > ol > li").nth(index);
}

export type Stand = "Waiting" | "Doing" | "Done";

export async function expectStand(part: Locator, stand: Stand): Promise<Stand> {
  await expect(part.getByText(stand, { exact: true })).toBeVisible();
  return stand;
}

export async function expectMessages(
  exchange: Locator,
  work: Work,
  count?: number,
): Promise<string[]> {
  const shown = messagesOf(work).slice(0, count);
  expect(shown.length).toBeGreaterThan(0);
  for (const message of shown) await expect(exchange).toContainText(message);
  return shown;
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
    const hasGh = played.project === PULL_REQUEST;
    try {
      spawnSync("sh", [played.project, project], { stdio: "ignore" });
      if (hasGh) putGh(bin);
      run = tookOf(info.title, recording, browser.version(), project, hasGh);
      writeFileSync(runRecord, `${JSON.stringify(run, null, 1)}\n`);
      const token = randomBytes(16).toString("base64url");
      const port = await freePort();
      const socket = join(clean, "spot.sock");
      const env = {
        ...(process.env as Record<string, string>),
        HOME: home,
        ...(hasGh ? { PATH: `${bin}:${process.env.PATH}` } : {}),
      };
      server = await serve(
        project,
        {
          ...env,
          SPOT_TOKEN: token,
          SPOT_ADDRESS: "127.0.0.1",
          SPOT_PORT: String(port),
          SPOT_SOCKET: socket,
          SPOT_DATA: data,
        },
        info.outputPath(RECORDS.server),
      );
      const double = new ModDouble(socket, project, env, recording, info.outputPath(RECORDS.mod));
      mod = double;
      await double.start();
      await use({
        url: `http://127.0.0.1:${port}/#token=${token}`,
        project,
        recording,
        workAt: async (index) => {
          await expect.poll(() => double.works.length).toBeGreaterThan(index);
          const { agent, work } = double.works[index] as (typeof double.works)[number];
          return { agent, work };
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
