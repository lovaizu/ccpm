// Which files of the repository the page gets as images, and how: an SVG, PNG, JPEG, GIF or WebP
// file, told by its name's ending as GitHub tells it, from inside the repository alone, sent so that
// an SVG runs no script and loads nothing, wherever the browser shows it.
import { extname } from "node:path";
import { NoSuchFile, Outside, realPathOf } from "./root";

/** Where the page asks for an image: this, then the image's path from the repository's top. */
export const IMAGE_PATH = "/api/images/";

// The type of each kind of image that the page shows, by its name's ending, case aside.
const TYPES: Record<string, string> = {
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".gif": "image/gif",
  ".webp": "image/webp",
};

// An SVG is a document that may hold script and links to other sites. The page shows it as an
// image, which runs and loads none of them, and these keep it so where the browser opens it as a
// document: nothing loads, nothing runs, and the browser takes the type as given.
const IMAGE_HEADERS = {
  "Content-Security-Policy": "default-src 'none'; style-src 'unsafe-inline'; sandbox",
  "X-Content-Type-Options": "nosniff",
  // The page reads the image again as the file changes, and gets it as it is then.
  "Cache-Control": "no-store",
};

function refusal(status: number, message: string): Response {
  return new Response(`spot: ${message}`, { status });
}

/**
 * Answers the page's request for `pathname`, IMAGE_PATH followed by the URL-encoded path of an image
 * from the top of the repository `folder`, with the image and its type. Refuses with 400 a path that
 * isn't URL-encoded, with 404 one that names no file, with 403 one that leads outside `folder`, by
 * `..` or a link, and with 415 a file whose name doesn't end in .svg, .png, .jpg, .jpeg, .gif or
 * .webp, each with a text that says why.
 */
export function imageOf(pathname: string, folder: string): Response {
  let path: string;
  try {
    path = decodeURIComponent(pathname.slice(IMAGE_PATH.length));
  } catch (error) {
    /* istanbul ignore if -- decodeURIComponent throws URIError alone */
    if (!(error instanceof URIError)) throw error;
    return refusal(400, `the image's path ${pathname} isn't URL-encoded`);
  }
  const type = TYPES[extname(path).toLowerCase()];
  if (type === undefined) {
    return refusal(415, `${path} is no SVG, PNG, JPEG, GIF or WebP file, by its name's ending`);
  }
  let real: string;
  try {
    real = realPathOf(path, folder);
  } catch (error) {
    if (error instanceof NoSuchFile) return refusal(404, error.message);
    if (error instanceof Outside) return refusal(403, error.message);
    throw error;
  }
  return new Response(Bun.file(real), { headers: { ...IMAGE_HEADERS, "Content-Type": type } });
}
