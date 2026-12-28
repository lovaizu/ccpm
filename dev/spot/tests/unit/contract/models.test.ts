import { expect, test } from "bun:test";
import { WrongMessage } from "../../../../../plugins/spot/contract/message";
import {
  MODEL_TRAITS,
  modelAnswerOf,
  nextModel,
  nextTranslationModel,
} from "../../../../../plugins/spot/contract/models";
import { thrown } from "../thrown";

test("Given each workers' model, when the next is asked, then Opus follows the session's, Sonnet Opus, Haiku Sonnet, and the session's Haiku", () => {
  expect([
    nextModel("session"),
    nextModel("opus"),
    nextModel("sonnet"),
    nextModel("haiku"),
  ]).toEqual(["opus", "sonnet", "haiku", "session"]);
});

test("Given each translation model, when the next is asked, then Haiku follows Sonnet, and Sonnet Haiku", () => {
  expect([nextTranslationModel("sonnet"), nextTranslationModel("haiku")]).toEqual([
    "haiku",
    "sonnet",
  ]);
});

test("Given a workers' model picked, when modelAnswerOf reads the server's answer, then it gives the model", () => {
  expect(modelAnswerOf({ model: "haiku" })).toEqual({ model: "haiku" });
});

test("Given the session's model, when modelAnswerOf reads the server's answer, then it gives no model", () => {
  expect(modelAnswerOf({})).toEqual({});
});

test("Given a model that no worker runs on, when modelAnswerOf reads the server's answer, then it refuses it", () => {
  expect(thrown(() => modelAnswerOf({ model: "gpt" }))).toEqual({
    type: WrongMessage,
    message: 'Invalid type: Expected ("opus" | "sonnet" | "haiku") but received "gpt", not "gpt"',
  });
});

test("Given each translation model, when its passages after the first are sized, then Sonnet's are long and Haiku's short, as each passage reads the whole file from the API's cache, which costs little by Haiku and more by Sonnet, while short ones side by side end sooner", () => {
  expect([MODEL_TRAITS.sonnet.passagesAfterFirst, MODEL_TRAITS.haiku.passagesAfterFirst]).toEqual([
    "long",
    "short",
  ]);
});
