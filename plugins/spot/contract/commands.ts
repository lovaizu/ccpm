import * as v from "../packages/valibot.js";
import { fieldsOf, JsonObject, JsonRecord, parsed, Words } from "./message";
import { CommandId, placeIn, placeParamsOf, type PlaceParams } from "./thread";
import { namesAskedOf, type NamesAsked, passageAskedOf, type PassageAsked } from "./translation";

const PAGE_COMMANDS = [
  "comment",
  "reply",
  "again",
  "passage",
  "names",
  "compact",
  "clear",
] as const;
const COMMANDS = ["comment", "reply", "passage", "names", "compact", "clear", "stop"] as const;

export type CommentParams = PlaceParams & { comment: string };

export type PlacedReplyParams = CommentParams & { thread: string };

type NoParams = Record<string, never>;

type Modelled =
  | { command: "passage"; params: PassageAsked }
  | { command: "names"; params: NamesAsked }
  | { command: "compact"; params: NoParams }
  | { command: "clear"; params: NoParams };

export type PageCommand =
  | { command: "comment"; params: CommentParams }
  | { command: "reply"; params: { thread: string; comment: string } }
  | { command: "again"; params: { exchange: string } }
  | Modelled;

const THREAD_COMMANDS = ["comment", "reply", "again"] as const;

export type ThreadCommand = Extract<PageCommand, { command: (typeof THREAD_COMMANDS)[number] }> & {
  id: string;
};

export function isThreadCommand(command: PageCommand & { id: string }): command is ThreadCommand {
  const threadCommands: readonly string[] = THREAD_COMMANDS;
  return threadCommands.includes(command.command);
}

export type Command = { id: string } & (
  | { command: "comment"; params: CommentParams }
  | { command: "reply"; params: PlacedReplyParams }
  | { command: "stop"; params: { exchanges: string[] } }
  | Modelled
);

export type Comment = Extract<Command, { command: "comment" }>;

export type Reply = Extract<Command, { command: "reply" }>;

const COMMENT = 'a comment\'s "comment" must be the text that the user wrote';
export const REPLY_REFUSED = 'a reply\'s "thread" must be the id of a thread on the page';
export const AGAIN_REFUSED =
  'a command to send again must name by its "exchange" the id of a comment or reply on the page whose work failed or was stopped';

const CommentText = JsonObject({ comment: Words(COMMENT) }, COMMENT);
const ThreadNamed = JsonObject({ thread: v.string(REPLY_REFUSED) }, REPLY_REFUSED);
const ExchangeNamed = JsonObject({ exchange: v.string(AGAIN_REFUSED) }, AGAIN_REFUSED);
const STOP = 'a stop\'s "exchanges" must be a list of the ids of comments and replies';
const StopParams = JsonObject({ exchanges: v.array(v.string(STOP), STOP) }, STOP);

export function stopParamsOf(value: unknown): v.InferOutput<typeof StopParams> {
  return parsed(StopParams, value);
}

type Params = Record<string, unknown>;

function commentParamsOf(params: Params): CommentParams {
  const place = placeParamsOf(placeIn(params));
  return { ...place, comment: parsed(CommentText, params).comment };
}

function modelledOf(command: Modelled["command"], params: Params): Modelled {
  if (command === "passage") return { command, params: passageAskedOf(params) };
  if (command === "names") return { command, params: namesAskedOf(params) };
  return { command, params: {} };
}

function pageCommandIn(command: (typeof PAGE_COMMANDS)[number], params: Params): PageCommand {
  if (command === "comment") return { command, params: commentParamsOf(params) };
  if (command === "reply") {
    const { thread } = parsed(ThreadNamed, params);
    return { command, params: { thread, comment: parsed(CommentText, params).comment } };
  }
  if (command === "again") return { command, params: parsed(ExchangeNamed, params) };
  return modelledOf(command, params);
}

function commandIn(id: string, command: (typeof COMMANDS)[number], params: Params): Command {
  if (command === "comment") return { id, command, params: commentParamsOf(params) };
  if (command === "reply") {
    const { thread } = parsed(ThreadNamed, params);
    return { id, command, params: { ...commentParamsOf(params), thread } };
  }
  if (command === "stop") return { id, command, params: stopParamsOf(params) };
  return { id, ...modelledOf(command, params) };
}

function envelopeOf<const TNames extends readonly string[]>(value: unknown, names: TNames) {
  const named = names.map((name) => `"${name}"`).join(", ");
  return fieldsOf(value, "a command", {
    id: CommandId("a command"),
    command: v.picklist(names, `a command's "command" must be one of ${named}`),
    params: JsonRecord('a command\'s "params" must be a JSON object'),
  });
}

export function pageCommandOf(value: unknown): PageCommand & { id: string } {
  const { id, command, params } = envelopeOf(value, PAGE_COMMANDS);
  return { id, ...pageCommandIn(command, params) };
}

export function commandsOf(value: unknown): Command[] {
  return parsed(v.array(v.unknown(), "the commands must be a list"), value).map((each) => {
    const { id, command, params } = envelopeOf(each, COMMANDS);
    return commandIn(id, command, params);
  });
}

export const Taken = v.strictObject({ taken: v.literal(true) });

export const SlashRan = v.strictObject({ text: v.string() });

const Refused = JsonObject({ error: v.string() });

export function whyRefused(result: unknown): string | undefined {
  const refused = v.safeParse(Refused, result);
  return refused.success ? refused.output.error : undefined;
}
