import { execFileSync } from "node:child_process";
import { lstatSync, readFileSync } from "node:fs";
import { JSDOM } from "jsdom";

const SESSION_RECORDS_THAT_NO_PAGE_SHOWS = /^\.rn\//;

function giveDOMPurifyTheWindowItNeedsToLoad() {
  const { window } = new JSDOM("");
  globalThis.window = window;
  globalThis.document = window.document;
}

giveDOMPurifyTheWindowItNeedsToLoad();
const { default: mermaid } = await import("mermaid");

function isSecondPathToAFile(path) {
  return lstatSync(path).isSymbolicLink();
}

function blocks(text) {
  const found = [];
  let open = null;
  text.split("\n").forEach((line, i) => {
    if (open === null && /^\s*```mermaid\s*$/.test(line)) {
      open = { line: i + 1, lines: [] };
    } else if (open !== null && /^\s*```\s*$/.test(line)) {
      found.push({ line: open.line, source: open.lines.join("\n") });
      open = null;
    } else if (open !== null) {
      open.lines.push(line);
    }
  });
  return found;
}

const files = execFileSync("git", ["ls-files", "*.md"], { encoding: "utf8" })
  .split("\n")
  .filter(
    (path) => path && !SESSION_RECORDS_THAT_NO_PAGE_SHOWS.test(path) && !isSecondPathToAFile(path),
  );
let read = 0;
let failed = 0;
for (const path of files) {
  for (const block of blocks(readFileSync(path, "utf8"))) {
    read += 1;
    try {
      await mermaid.parse(block.source);
    } catch (error) {
      failed += 1;
      console.error(`mermaid.mjs: ${path}:${block.line}: ${error.message}`);
    }
  }
}
console.log(`mermaid.mjs: ${read} diagrams read, ${failed} that GitHub cannot draw`);
process.exit(failed ? 1 : 0);
