import { isToken, TOKEN_HEADER } from "../../../../plugins/spot/contract/address";
import type { PageCommand } from "../../../../plugins/spot/contract/commands";
import { readByServer } from "../../../../plugins/spot/contract/message";
import {
  preferencesOf,
  type Preferences,
  type PreferencesChange,
} from "../../../../plugins/spot/contract/preferences";
import {
  type Diff,
  diffOf,
  fileLinesOf,
  htmlAddressOf,
  type Keys,
  keysOf,
  type PullRequestFiles,
  pullRequestFilesOf,
  treeOf,
} from "../../../../plugins/spot/contract/reads";
import {
  imagePathOf,
  PAGE_ROUTES,
  threadPathOf,
  threadStopPathOf,
} from "../../../../plugins/spot/contract/routes";
import type { Decision } from "../../../../plugins/spot/contract/thread";
import type { View } from "../../../../plugins/spot/contract/view";
import { Unshown, type Words } from "../i18n/words";

export type ServerEvent = { event: string; data: unknown };

export class Refused extends Error {}

export class MissingToken extends Error {}

export type Client = {
  events(signal: AbortSignal): AsyncGenerator<ServerEvent>;
  command(id: string, command: PageCommand): Promise<void>;
  resolve(thread: string): Promise<void>;
  stop(thread: string): Promise<void>;
  permit(id: string, request: string, decision: Decision): Promise<void>;
  keepView(view: View): Promise<void>;
  changePreferences(change: PreferencesChange): Promise<Preferences>;
  tree(): Promise<string[]>;
  lines(path: string): Promise<string[]>;
  keys(): Promise<Keys>;
  pullRequest(): Promise<PullRequestFiles>;
  diff(base: string, path: string): Promise<Diff>;
  image(path: string): Promise<Blob>;
  htmlAddress(path: string): Promise<string>;
};

const freeConnection = (response: Response) => response.text();

function eventOf(block: string): ServerEvent | undefined {
  let event = "message";
  let data = "";
  for (const line of block.split("\n")) {
    if (line.startsWith("event: ")) event = line.slice("event: ".length);
    if (line.startsWith("data: ")) data += line.slice("data: ".length);
  }
  return data === "" ? undefined : { event, data: JSON.parse(data) };
}

export function makeClient(token: string, t: Words): Client {
  function headers(): Record<string, string> {
    if (!isToken(token)) throw new MissingToken(t("notice.noToken", t("notice.reopen")));
    return { [TOKEN_HEADER]: token };
  }

  function admitted(response: Response): Response {
    if (response.status === 401) throw new Refused(t("notice.refused", t("notice.reopen")));
    return response;
  }

  async function asked(
    path: string,
    init: Omit<RequestInit, "headers"> & { headers?: Record<string, string> },
  ): Promise<Response> {
    const response = admitted(
      await fetch(path, { ...init, headers: { ...headers(), ...init.headers } }),
    );
    if (!response.ok) {
      throw new Error(t("notice.answered", response.status, await response.text()));
    }
    return response;
  }

  function sent(path: string, method: string, body: unknown): Promise<Response> {
    const request = {
      method,
      body: JSON.stringify(body),
      headers: { "Content-Type": "application/json" },
    };
    return asked(path, request);
  }

  async function read<T>(path: string, check: (value: unknown) => T): Promise<T> {
    const request = { headers: headers() };
    let response: Response;
    try {
      response = await fetch(path, request);
    } catch (error) {
      /* istanbul ignore if -- fetch() throws TypeError alone */
      if (!(error instanceof TypeError)) throw error;
      throw new Error(t("notice.lost", t("notice.reopen")));
    }
    if (!admitted(response).ok) throw new Error(await response.text());
    const answer: unknown = await response.json();
    return readByServer(check, answer, (why) => t("notice.badAnswer", why));
  }

  function whyNoImage(status: number): () => string {
    if (status === 401) return () => t("image.refused");
    if (status === 403) return () => t("image.outside");
    if (status === 404) return () => t("image.missing");
    if (status === 415) return () => t("image.notImage");
    return () => t("image.answered", status);
  }

  const lastSentByPath = new Map<string, Promise<unknown>>();
  function inTurn<T>(path: string, send: () => Promise<T>): Promise<T> {
    const answer = (lastSentByPath.get(path) ?? Promise.resolve())
      .catch(() => undefined)
      .then(send);
    lastSentByPath.set(path, answer);
    return answer;
  }

  return {
    async *events(signal) {
      const response = await asked(PAGE_ROUTES.events, { signal });
      const body =
        response.body ??
        /* istanbul ignore next -- the server answers the stream with a body */ new ReadableStream();
      const reader = body.pipeThrough(new TextDecoderStream()).getReader();
      let held = "";
      for (;;) {
        const { done, value } = await reader.read();
        if (done) return;
        held += value;
        const blocks = held.split("\n\n");
        held = blocks.pop() ?? /* istanbul ignore next -- split gives one part at least */ "";
        for (const block of blocks) {
          const event = eventOf(block);
          if (event !== undefined) yield event;
        }
      }
    },
    async command(id, command) {
      const response = await sent(PAGE_ROUTES.commands, "POST", { id, ...command });
      await freeConnection(response);
    },
    async resolve(id) {
      await asked(threadPathOf(id), { method: "DELETE" });
    },
    async stop(id) {
      await asked(threadStopPathOf(id), { method: "POST" });
    },
    async permit(id, request, decision) {
      await sent(PAGE_ROUTES.permissions, "POST", { id, request, decision });
    },
    keepView: (view) =>
      inTurn(PAGE_ROUTES.view, async () => {
        await sent(PAGE_ROUTES.view, "PUT", view);
      }),
    changePreferences: (change) =>
      inTurn(PAGE_ROUTES.preferences, async () => {
        const response = await sent(PAGE_ROUTES.preferences, "PATCH", change);
        const kept: unknown = await response.json();
        return readByServer(preferencesOf, kept, (why) => t("notice.badAnswer", why));
      }),
    tree: async () => (await read(PAGE_ROUTES.tree, treeOf)).paths,
    lines: async (path) =>
      (await read(`${PAGE_ROUTES.file}?${new URLSearchParams({ path })}`, fileLinesOf)).lines,
    keys: () => read(PAGE_ROUTES.keys, keysOf),
    pullRequest: () => read(PAGE_ROUTES.pullRequest, pullRequestFilesOf),
    diff: (base, path) =>
      read(`${PAGE_ROUTES.diff}?${new URLSearchParams({ base, path })}`, diffOf),
    async image(path) {
      const request = { headers: headers() };
      let response: Response;
      try {
        response = await fetch(imagePathOf(path), request);
      } catch (error) {
        /* istanbul ignore if -- fetch() throws TypeError alone */
        if (!(error instanceof TypeError)) throw error;
        throw new Unshown(() => t("image.unreachable"));
      }
      if (!response.ok) throw new Unshown(whyNoImage(response.status));
      return response.blob();
    },
    htmlAddress: async (path) =>
      (await read(`${PAGE_ROUTES.html}?${new URLSearchParams({ path })}`, htmlAddressOf)).address,
  };
}
