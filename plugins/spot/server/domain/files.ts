import { extname, isAbsolute, posix, sep } from "node:path";
import * as v from "../../packages/valibot.js";
import { JsonObject, parsed } from "../../contract/message";
import { type FileLines, splitLines, type Tree } from "../../contract/reads";
import type { FileSystem } from "../infra/fileSystem";
import type { Git } from "../infra/git";
import { MOST_BYTES_DRAWN_FAST } from "./limits";
import { markedHtml, pickerFor } from "./marks";
import { failedBy, Refusal } from "./refusal";

export type Sent = { body: Blob | Uint8Array<ArrayBuffer>; type: string };

export type Files = {
  tree(): Promise<Tree>;
  lines(path: string): Promise<FileLines>;
  image(path: string): Promise<Sent>;
  shownFile(path: string, folder: string): Promise<Sent>;
};

const BYTES_GIT_SNIFFS_FOR_BINARY = 8000;

const PATH = '"path" must be the path of a file from the repository\'s top, such as "README.md"';

const Params = JsonObject({
  path: v.pipe(
    v.string(PATH),
    v.nonEmpty(PATH),
    v.check((path) => !isAbsolute(path), PATH),
  ),
});

const IMAGE_TYPES: Record<string, string> = {
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".gif": "image/gif",
  ".webp": "image/webp",
};

const HTML_TYPE = "text/html;charset=utf-8";

const DENIED_BY_VITE = [
  "**/.env",
  "**/.env.*",
  "**/*.{crt,pem,key,p12,pfx,cer,der}",
  "**/.npmrc",
  "**/.yarnrc.yml",
  "**/.git{,/**}",
].map((pattern) => new Bun.Glob(pattern));

function isDeniedByVite(path: string): boolean {
  return DENIED_BY_VITE.some((glob) => glob.match(path.toLowerCase()));
}

function isHidden(path: string): boolean {
  return path.split("/").some((part) => part.startsWith("."));
}

export function filesIn(git: Pick<Git, "top" | "files">, fileSystem: FileSystem): Files {
  function realIn(folder: string, path: string): { real: string; realFolder: string } {
    const realFolder = fileSystem.realPath(folder);
    const real = fileSystem.realPath(posix.join(folder, path));
    if (realFolder === undefined || real === undefined) {
      throw new Refusal("missing", `${path} is no file of ${git.top}`);
    }
    if (!real.startsWith(realFolder + sep)) {
      throw new Refusal("outside", `${path} lies outside ${realFolder}`);
    }
    if (!fileSystem.isFile(real)) {
      throw new Refusal("missing", `${path} is a folder, not a file`);
    }
    return { real, realFolder };
  }

  return {
    async tree() {
      const paths = await git
        .files()
        .catch(failedBy("EGIT", `git can't list the files of ${git.top}`));
      return { paths: [...new Set(paths)].sort() };
    },

    async lines(path) {
      parsed(Params, { path });
      const { real } = realIn(".", path);
      const size = fileSystem.sizeBytes(real);
      if (size > MOST_BYTES_DRAWN_FAST) {
        throw new Refusal(
          "unfit",
          `${path} holds ${size} bytes; spot shows files of at most ${MOST_BYTES_DRAWN_FAST}`,
        );
      }
      const bytes = await fileSystem.bytes(real);
      if (bytes.subarray(0, BYTES_GIT_SNIFFS_FOR_BINARY).includes(0)) {
        throw new Refusal("unfit", `${path} is a binary file; spot shows text files only`);
      }
      return { lines: splitLines(new TextDecoder().decode(bytes)) };
    },

    async image(path) {
      const type = IMAGE_TYPES[extname(path).toLowerCase()];
      if (type === undefined) {
        throw new Refusal(
          "unfit",
          `${path} is no SVG, PNG, JPEG, GIF or WebP file, by its name's ending`,
        );
      }
      return { body: fileSystem.file(realIn(".", path).real), type };
    },

    async shownFile(path, folder) {
      const { real: inTop, realFolder: realTop } = realIn(".", path);
      const { real, realFolder } = realIn(folder, posix.relative(folder, path));
      const denied = [
        { file: path, inFolder: posix.relative(folder, path) },
        { file: posix.relative(realTop, inTop), inFolder: posix.relative(realFolder, real) },
      ].find(({ file, inFolder }) => isDeniedByVite(file) || isHidden(inFolder));
      if (denied !== undefined) {
        throw new Refusal(
          "outside",
          `${denied.file} is a hidden or secret file, which no HTML file may load`,
        );
      }
      const file = fileSystem.file(real);
      const { type } = file;
      if (type !== HTML_TYPE) return { body: file, type };
      const source = Buffer.from(await fileSystem.bytes(real)).toString("utf-8");
      return { body: Buffer.from(markedHtml(source, pickerFor(source))), type };
    },
  };
}
