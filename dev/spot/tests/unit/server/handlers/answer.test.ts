import { expect, test } from "bun:test";
import { WrongMessage } from "../../../../../../plugins/spot/contract/message";
import { Refusal, type Why } from "../../../../../../plugins/spot/server/domain/refusal";
import { answeringRefusals } from "../../../../../../plugins/spot/server/handlers/answer";

async function answered(error: Error) {
  const response = await answeringRefusals(() => {
    throw error;
  });
  return { status: response.status, text: await response.text() };
}

test.each<[Why, number]>([
  ["wrong", 400],
  ["outside", 403],
  ["missing", 404],
  ["ended", 409],
  ["unfit", 415],
  ["unkept", 500],
  ["failed", 502],
])(
  "Given a refusal as %s, when it's answered, then the status is %d, with the words after spot:",
  async (why, status) => {
    expect(await answered(new Refusal(why, "no"))).toEqual({ status, text: "spot: no" });
  },
);

test("Given a message of a wrong shape, when it's answered, then the status is 400, with what it takes", async () => {
  expect(await answered(new WrongMessage("a view must be JSON"))).toEqual({
    status: 400,
    text: "spot: a view must be JSON",
  });
});

test("Given an error that is no refusal, when it's answered, then the error passes", async () => {
  const failed = answered(new RangeError("bug"));
  expect(await failed.catch((error: unknown) => error)).toEqual(new RangeError("bug"));
});
