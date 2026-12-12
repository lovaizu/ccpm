// Which files of the repository the page gets as images, and how. A file's name tells its type, as
// on GitHub.
import { extname } from "node:path";
import { realOrRefusal, realPathOf, refusal } from "./root";

export const IMAGE_PATH = "/api/images/";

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
  const real = realOrRefusal(() => realPathOf(path, folder));
  if (real instanceof Response) return real;
  return new Response(Bun.file(real), { headers: { ...IMAGE_HEADERS, "Content-Type": type } });
}
