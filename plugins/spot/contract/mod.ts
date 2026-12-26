// What the mod tells the server.
import * as v from "../packages/valibot.js";
import { fieldsOf, parsed, Words } from "./message";
import { type SessionStatus, sessionStatusOf } from "./session";
import {
  CommandId,
  type Ending,
  PermissionRequest,
  RequestId,
  saidIn,
  type Said,
  State,
} from "./thread";

/**
 * `to` is the path that the mod posts to. The body is the rest, with `said` and `ending` spread into
 * it, and `status` as the whole body.
 */
export type ToldByMod =
  | { to: "/states"; id: string; state: State }
  | { to: "/messages"; id: string; said: Said }
  | { to: "/endings"; id: string; ending: Ending }
  | { to: "/parts"; id: string; part: unknown }
  | { to: "/results"; id: string; result: unknown }
  | { to: "/permission-ends"; id: string; request: string }
  | { to: "/session"; status: SessionStatus };

function idIn(body: unknown, what: string): string {
  return fieldsOf(body, what, { id: CommandId(what) }).id;
}

const Ended = v.union([
  v.object({ failed: Words(), stopped: v.optional(v.undefined()) }),
  v.object({ stopped: v.literal(true), failed: v.optional(v.undefined()) }),
]);

function endingIn(body: unknown): Ending {
  const ending = parsed(
    Ended,
    body,
    'an ending must hold one of "failed", the text of why the work failed, or "stopped": true',
  );
  return ending.stopped === true ? { stopped: true } : { failed: ending.failed };
}

type ToldTo = ToldByMod["to"];

/** What a refusal calls the body of each. */
export const TOLD_NAMES: Readonly<Record<ToldTo, string>> = {
  "/states": "a state",
  "/messages": "a message",
  "/endings": "an ending",
  "/parts": "a part",
  "/results": "a result",
  "/permission-ends": "an ended permission request",
  "/session": "a session",
};

const READERS: { [To in ToldTo]: (body: unknown) => Extract<ToldByMod, { to: To }> } = {
  "/states": (body) => ({
    to: "/states",
    ...fieldsOf(body, TOLD_NAMES["/states"], {
      id: CommandId(TOLD_NAMES["/states"]),
      state: v.message(State, 'a state\'s "state" must be "waiting", "doing", or "done"'),
    }),
  }),
  "/messages": (body) => ({
    to: "/messages",
    id: idIn(body, TOLD_NAMES["/messages"]),
    said: saidIn(
      body,
      'a message must hold one of "text", the words that the worker wrote, or "questions", its card',
    ),
  }),
  "/endings": (body) => ({
    to: "/endings",
    id: idIn(body, TOLD_NAMES["/endings"]),
    ending: endingIn(body),
  }),
  "/parts": (body) => {
    const { id, part } = fieldsOf(body, TOLD_NAMES["/parts"], {
      id: CommandId(TOLD_NAMES["/parts"]),
      part: v.optional(v.unknown()),
    });
    return { to: "/parts", id, part };
  },
  "/results": (body) => {
    const { id, result } = fieldsOf(body, TOLD_NAMES["/results"], {
      id: CommandId(TOLD_NAMES["/results"]),
      result: v.optional(v.unknown()),
    });
    return { to: "/results", id, result };
  },
  "/permission-ends": (body) => {
    const what = TOLD_NAMES["/permission-ends"];
    return {
      to: "/permission-ends",
      ...fieldsOf(body, what, { id: CommandId(what), request: RequestId(what) }),
    };
  },
  "/session": (body) => ({ to: "/session", status: sessionStatusOf(body) }),
};

export function isToldTo(path: string): path is ToldTo {
  return Object.hasOwn(READERS, path);
}

export function toldByModOf<To extends ToldTo>(
  to: To,
  body: unknown,
): Extract<ToldByMod, { to: To }> {
  return READERS[to](body);
}

/** The body of the mod's wait on a permission request, which the answer ends. */
export function permissionAskedOf(body: unknown): { id: string; asked: PermissionRequest } {
  const asked = parsed(
    PermissionRequest,
    body,
    'a permission request must be { "id": <a command\'s id>, "request": <its id>, "tool": <the tool\'s name>, "input": <the tool\'s arguments, a JSON object> }',
  );
  return { id: idIn(body, "a permission request"), asked };
}
