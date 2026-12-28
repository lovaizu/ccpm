import { whyRefused } from "../../contract/commands";
import {
  isToldTo,
  permissionAskedOf,
  TOLD_NAMES,
  type ToldByMod,
  toldByModOf,
} from "../../contract/mod";
import { MOD_ROUTES } from "../../contract/routes";
import { answeringRefusals, messageIn, noContent, refused } from "./answer";
import type { Served } from "./served";
import type { Stream } from "./stream";
import { liftTimeLimit, type Timeouts } from "./timeLimit";

export type ModDomain = {
  threads: Pick<
    Served["threads"],
    "review" | "advance" | "say" | "end" | "withdraw" | "requestPermission" | "endPermission"
  >;
  session: Pick<Served["session"], "tellStatus" | "readHeader">;
  commands: Pick<Served["commands"], "take">;
  permissions: Pick<Served["permissions"], "decisionOn" | "settle">;
  settings: Pick<Served["settings"], "preferences">;
};

export type ModServer = {
  stream: Pick<Stream, "tell">;
  stop: () => void;
};

function give(domain: ModDomain, pathname: string): Response | undefined {
  if (pathname === MOD_ROUTES.commands) return Response.json(domain.commands.take());
  if (pathname === MOD_ROUTES.review) return Response.json(domain.threads.review());
  if (pathname !== MOD_ROUTES.model) return undefined;
  const { model } = domain.settings.preferences();
  return Response.json(model === undefined ? {} : { model });
}

function readHeaderUnawaited(domain: ModDomain): void {
  void domain.session.readHeader();
}

function take(domain: ModDomain, mod: ModServer, told: ToldByMod): void {
  const { threads, session } = domain;
  switch (told.to) {
    case "/states":
      threads.advance(told.id, told.state);
      if (told.state === "done") readHeaderUnawaited(domain);
      return;
    case "/messages":
      threads.say(told.id, told.said);
      return;
    case "/endings":
      threads.end(told.id, told.ending);
      readHeaderUnawaited(domain);
      return;
    case "/parts":
      mod.stream.tell("part", { id: told.id, part: told.part });
      return;
    case "/results": {
      const why = whyRefused(told.result);
      try {
        if (why !== undefined) threads.withdraw(told.id, why);
      } finally {
        mod.stream.tell("result", { id: told.id, result: told.result });
      }
      return;
    }
    case "/permission-ends":
      threads.endPermission(told.id, told.request);
      domain.permissions.settle(told.request);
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
  liftTimeLimit(request, timeouts);
  const decision = await domain.permissions.decisionOn(asked.request);
  return Response.json(decision === undefined ? {} : { decision });
}

function stopOnceAnswerHasGone(mod: ModServer): void {
  setTimeout(mod.stop);
}

export function modHandler(domain: ModDomain, mod: ModServer) {
  return (request: Request, timeouts: Timeouts): Promise<Response> =>
    answeringRefusals(async () => {
      const { pathname } = new URL(request.url);
      const given = request.method === "GET" ? give(domain, pathname) : undefined;
      if (given !== undefined) return given;
      if (request.method !== "POST") return refused(404, "no such request");
      if (pathname === MOD_ROUTES.permissions) return waitForDecision(domain, request, timeouts);
      if (isToldTo(pathname)) {
        take(domain, mod, toldByModOf(pathname, await messageIn(request, TOLD_NAMES[pathname])));
        return noContent();
      }
      if (pathname === MOD_ROUTES.stop) {
        stopOnceAnswerHasGone(mod);
        return noContent();
      }
      return refused(404, "no such request");
    });
}
