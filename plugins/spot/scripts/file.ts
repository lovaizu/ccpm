// The lines of one file of the repository, which the page shows, as a script of hooks/commands.ts's
// table.
import { readFileSync, statSync } from "node:fs";
import { isAbsolute } from "node:path";
import * as v from "../packages/valibot.js";
import { jsonOf, JsonObject, parsed, WrongMessage } from "../contract/message";
import type { FileLines } from "../contract/reads";
import { NoSuchFile, Outside, realPathOf, rootOf } from "../server/root";

// A larger file would make the page slow to draw, and the mod reads at most 4 MiB of what a script
// writes, which a file's lines as JSON may pass.
const MOST_BYTES = 1024 * 1024;
// As git tells a binary file: a NUL among its first 8000 bytes.
const SNIFF_BYTES = 8000;

class Refusal extends Error {}

const PATH = '"path" must be the path of a file from the repository\'s top, such as "README.md"';

const Params = JsonObject(
  {
    path: v.pipe(
      v.string(PATH),
      v.nonEmpty(PATH),
      v.check((path) => !isAbsolute(path), PATH),
    ),
  },
  "the parameters must be a JSON object",
);

function pathOf(text: string): string {
  return parsed(Params, jsonOf(text, "the parameters")).path;
}

function linesOf(path: string): string[] {
  const real = realPathOf(path, rootOf());
  const { size } = statSync(real);
  if (size > MOST_BYTES) {
    throw new Refusal(`${path} holds ${size} bytes; spot shows files of at most ${MOST_BYTES}`);
  }
  const bytes = readFileSync(real);
  if (bytes.subarray(0, SNIFF_BYTES).includes(0)) {
    throw new Refusal(`${path} is a binary file; spot shows text files only`);
  }
  // Also in the page's features/kinds/html/htmlLines.ts, which compares a file's source with these
  // lines.
  const lines = new TextDecoder().decode(bytes).split(/\r?\n/);
  // The line ending of the last line starts no line of its own.
  if (lines.at(-1) === "") lines.pop();
  return lines;
}

try {
  const lines = linesOf(pathOf(await Bun.stdin.text()));
  console.log(JSON.stringify({ lines } satisfies FileLines));
} catch (error) {
  const isRefused =
    error instanceof WrongMessage ||
    error instanceof Refusal ||
    error instanceof NoSuchFile ||
    error instanceof Outside;
  if (!isRefused) {
    throw error;
  }
  console.error(`spot: file: ${error.message}`);
  process.exit(1);
}
