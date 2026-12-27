// What a case's call to Domain gives: its value, or why it was refused and in what words.
import { WrongMessage } from "../../../../../plugins/spot/contract/message";
import { Refusal } from "../../../../../plugins/spot/server/domain/refusal";

export async function answerOf<T>(call: Promise<T>): Promise<T | { why: string; message: string }> {
  try {
    return await call;
  } catch (error) {
    if (error instanceof Refusal) return { why: error.why, message: error.message };
    if (error instanceof WrongMessage) return { why: "wrong", message: error.message };
    throw error;
  }
}
