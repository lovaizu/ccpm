// Which status each refusal answers with, and how a request's message reads.
import { jsonOf, WrongMessage } from "../../contract/message";
import { Refusal, type Why } from "../domain/refusal";

const STATUS: Record<Why, number> = {
  wrong: 400,
  outside: 403,
  missing: 404,
  ended: 409,
  unfit: 415,
  unkept: 500,
  unread: 500,
  failed: 502,
};

export function refused(status: number, message: string): Response {
  return new Response(`spot: ${message}`, { status });
}

export async function answeringRefusals(
  answer: () => Response | Promise<Response>,
): Promise<Response> {
  try {
    return await answer();
  } catch (error) {
    if (error instanceof Refusal) return refused(STATUS[error.why], error.message);
    if (error instanceof WrongMessage) return refused(STATUS.wrong, error.message);
    throw error;
  }
}

export async function messageIn(request: Request, what: string): Promise<unknown> {
  return jsonOf(await request.text(), what);
}

export const noContent = () => new Response(null, { status: 204 });
