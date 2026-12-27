// Which files may be read, and as what.
import { extname, isAbsolute, posix, sep } from "node:path";
import * as v from "../../packages/valibot.js";
import { JsonObject, parsed } from "../../contract/message";
import { type FileLines, splitLines, type Tree } from "../../contract/reads";
import type { FileSystem } from "../infra/fileSystem";
import type { Git } from "../infra/git";
import { markedHtml, pickerFor } from "./marks";
import { failedBy, Refusal } from "./refusal";

/** A file as it's sent, and its type. */
export type Sent = { body: Blob | Uint8Array<ArrayBuffer>; type: string };

export type Files = {
  tree(): Promise<Tree>;
  lines(path: string): Promise<FileLines>;
  image(path: string): Promise<Sent>;
  /** `folder` is the one that the address's key opens. An HTML file comes marked. */
  shownFile(path: string, folder: string): Promise<Sent>;
};

// A larger file would make the page slow to draw.
const MOST_BYTES = 1024 * 1024;
// As git tells a binary file: a NUL among its first 8000 bytes.
const SNIFF_BYTES = 8000;

const PATH = '"path" must be the path of a file from the repository\'s top, such as "README.md"';

const Params = JsonObject({
  path: v.pipe(
    v.string(PATH),
    v.nonEmpty(PATH),
    v.check((path) => !isAbsolute(path), PATH),
  ),
});

// A file's name tells its type, as on GitHub.
const IMAGE_TYPES: Record<string, string> = {
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".gif": "image/gif",
  ".webp": "image/webp",
};

// The type that Bun gives an HTML file by its name's ending, which the browser reads as a page.
const HTML_TYPE = "text/html;charset=utf-8";

// The default list of Vite's server.fs.deny, as developers already rely on it to keep such files
// from a browser: https://vite.dev/config/server-options.html#server-fs-deny. In lower case, as
// Vite matches a name in any case.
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
  // The real path of the file at `path` from `folder`, only where it truly lies in that folder,
  // through any link.
  function realIn(folder: string, path: string): { real: string; realFolder: string } {
    const realFolder = fileSystem.realPath(folder);
    const real = fileSystem.realPath(posix.join(folder, path));
    // A path within a folder is asked for once the repository holds it, so none but the
    // repository's top is named here.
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
    // A file in conflict stands in the index once for each side. git lists the files not yet added
    // after the others, and the tree shows the files of each folder in the order given.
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
      if (size > MOST_BYTES) {
        throw new Refusal(
          "unfit",
          `${path} holds ${size} bytes; spot shows files of at most ${MOST_BYTES}`,
        );
      }
      const bytes = await fileSystem.bytes(real);
      if (bytes.subarray(0, SNIFF_BYTES).includes(0)) {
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

    // Only the files of the HTML file's own folder and the folders under it, as a browser long kept
    // a local HTML file to them, none of them hidden there or on Vite's list.
    async shownFile(path, folder) {
      // Within the repository, then within the folder, so that a link leads to neither's outside.
      const { real: inTop, realFolder: realTop } = realIn(".", path);
      const { real, realFolder } = realIn(folder, posix.relative(folder, path));
      // Vite's list is matched from the repository's top, as a folder above it, such as one named
      // .git, makes no file secret. Hidden parts count only from the HTML file's folder, as the
      // user who opens an HTML file in a hidden folder, such as .vitepress/dist, means to see it
      // with the files beside it.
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
