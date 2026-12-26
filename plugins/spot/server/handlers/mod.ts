// Which request of the mod gets which answer, on its socket.
import { whyRefused } from "../../contract/commands";
import { permissionAskedOf, type ToldByMod, toldByModOf, isToldTo } from "../../contract/mod";
import type { Session } from "../domain/session";
import type { UserSettings } from "../domain/settings";
import type { Threads } from "../domain/threads";
import { answeringRefusals, messageIn, noContent, refused } from "./answer";
import type { Timeouts } from "./page";
import type { Stream } from "./stream";

export type ModDomain = {
  threads: Pick<
    Threads,
    "review" | "advance" | "say" | "end" | "withdraw" | "requestPermission" | "endPermission"
  >;
  session: Pick<Session, "take" | "tellStatus" | "readHeader" | "decisionOn" | "settle">;
  settings: Pick<UserSettings, "preferences">;
};

export type ModServer = {
  stream: Pick<Stream, "tell">;
  stop: () => void;
};

const WHAT: Record<ToldByMod["to"], string> = {
  "/states": "a state",
  "/messages": "a message",
  "/endings": "an ending",
  "/parts": "a part",
  "/results": "a result",
  "/permission-ends": "an ended permission request",
  "/session": "a session",
};

function give(domain: ModDomain, pathname: string): Response | undefined {
  if (pathname === "/commands") return Response.json(domain.session.take());
  if (pathname === "/review") return Response.json(domain.threads.review());
  if (pathname !== "/model") return undefined;
  const { model } = domain.settings.preferences();
  return Response.json(model === undefined ? {} : { model });
}

// The header is read without the mod waiting for it, as `gh` may take seconds.
function readHeader(domain: ModDomain): void {
  void domain.session.readHeader();
}

function take(domain: ModDomain, mod: ModServer, told: ToldByMod): void {
  const { threads, session } = domain;
  switch (told.to) {
    case "/states":
      threads.advance(told.id, told.state);
      if (told.state === "done") readHeader(domain);
      return;
    case "/messages":
      threads.say(told.id, told.said);
      return;
    case "/endings":
      threads.end(told.id, told.ending);
      readHeader(domain);
      return;
    case "/parts":
      mod.stream.tell("part", { id: told.id, part: told.part });
      return;
    case "/results": {
      // A comment or reply that never reached the session leaves no trace in its thread.
      const why = whyRefused(told.result);
      try {
        if (why !== undefined) threads.withdraw(told.id, why);
      } finally {
        // The page waits on the result, whether or not its comment could be taken back.
        mod.stream.tell("result", { id: told.id, result: told.result });
      }
      return;
    }
    case "/permission-ends":
      threads.endPermission(told.id, told.request);
      session.settle(told.request);
      return;
    case "/session":
      void session.tellStatus(told.status);
  }
}

async function waitForDecision(
  domain: ModDomain,
  request: Request,
  timeouts: Timeouts,
): Promise<Response> {
  const { id, asked } = permissionAskedOf(await messageIn(request, "a permission request"));
  if (!domain.threads.requestPermission(id, asked)) return Response.json({});
  // The answer waits for as long as the user takes to decide.
  timeouts.timeout(request, 0);
  const decision = await domain.session.decisionOn(asked.request);
  return Response.json(decision === undefined ? {} : { decision });
}

export function modHandler(domain: ModDomain, mod: ModServer) {
  return (request: Request, timeouts: Timeouts): Promise<Response> =>
    answeringRefusals(async () => {
      const { pathname } = new URL(request.url);
      const given = request.method === "GET" ? give(domain, pathname) : undefined;
      if (given !== undefined) return given;
      if (request.method !== "POST") return refused(404, "no such request");
      if (pathname === "/permissions") return waitForDecision(domain, request, timeouts);
      if (isToldTo(pathname)) {
        take(domain, mod, toldByModOf(pathname, await messageIn(request, WHAT[pathname])));
        return noContent();
      }
      if (pathname === "/stop") {
        // Once the answer has gone, so that the mod hears it.
        setTimeout(mod.stop);
        return noContent();
      }
      return refused(404, "no such request");
    });
}
