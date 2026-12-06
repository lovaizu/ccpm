// The lines of one file of the repository, which the page shows. The command table runs it as
// `bun scripts/file.ts` in the session's working folder, with the command's parameters as JSON on
// its standard input, and takes what it writes to its standard output, as JSON, as the result.
//
// It takes `{ "path": <a file's path from the repository's top> }` and writes `{ "lines": [...] }`,
// each line without its line ending, and none for an empty file, whatever folder of the repository
// the session is in. It refuses, writing why to its standard error and exiting with 1, a path that
// isn't a text file of at most 1 MiB inside the repository.
import { readFileSync, statSync } from "node:fs";
import { isAbsolute } from "node:path";
import { NoSuchFile, Outside, realPathOf, rootOf } from "../server/root";

// A larger file would make the page slow to draw, and the mod reads at most 4 MiB of what a script
// writes, which a file's lines as JSON may pass.
const MOST_BYTES = 1024 * 1024;
// As git tells a binary file: a NUL among its first 8000 bytes.
const SNIFF_BYTES = 8000;

class Refusal extends Error {}

function pathOf(text: string): string {
  let params: unknown;
  try {
    params = JSON.parse(text);
  } catch {
    throw new Refusal("the parameters must be JSON");
  }
  const path = (params as { path?: unknown } | null)?.path;
  if (typeof path !== "string" || path === "" || isAbsolute(path)) {
    throw new Refusal(
      `"path" must be the path of a file from the repository's top, such as "README.md", not ${JSON.stringify(path)}`,
    );
  }
  return path;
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
  // Also in the page's features/file/htmlLines.ts, which compares a file's source with these lines.
  const lines = new TextDecoder().decode(bytes).split(/\r?\n/);
  // The line ending of the last line starts no line of its own.
  if (lines.at(-1) === "") lines.pop();
  return lines;
}

try {
  console.log(JSON.stringify({ lines: linesOf(pathOf(await Bun.stdin.text())) }));
} catch (error) {
  if (!(error instanceof Refusal || error instanceof NoSuchFile || error instanceof Outside)) {
    throw error;
  }
  console.error(`spot: file: ${error.message}`);
  process.exit(1);
}
