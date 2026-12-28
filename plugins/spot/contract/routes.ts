export const PROBE_PATH = "/spot-probe";

export const API_PATH = "/api/";

export const PAGE_ROUTES = {
  events: "/api/events",
  commands: "/api/commands",
  permissions: "/api/permissions",
  view: "/api/view",
  preferences: "/api/preferences",
  tree: "/api/tree",
  file: "/api/file",
  keys: "/api/keys",
  pullRequest: "/api/pull-request",
  diff: "/api/diff",
  html: "/api/html",
} as const;

export const MOD_ROUTES = {
  commands: "/commands",
  review: "/review",
  model: "/model",
  permissions: "/permissions",
  stop: "/stop",
} as const;

function encodedPath(path: string): string {
  return path.split("/").map(encodeURIComponent).join("/");
}

function decodedPath(encoded: string): string | undefined {
  try {
    return decodeURIComponent(encoded);
  } catch (error) {
    /* istanbul ignore if -- decodeURIComponent throws URIError alone */
    if (!(error instanceof URIError)) throw error;
    return undefined;
  }
}

export const IMAGE_PATH = "/api/images/";

export function imagePathOf(path: string): string {
  return `${IMAGE_PATH}${encodedPath(path)}`;
}

export function imagePathIn(pathname: string): string | undefined {
  return decodedPath(pathname.slice(IMAGE_PATH.length));
}

export const THREAD_PATH = /^\/api\/threads\/([^/]+)$/;

export function threadPathOf(id: string): string {
  return `/api/threads/${encodeURIComponent(id)}`;
}

export const THREAD_STOP_PATH = /^\/api\/threads\/([^/]+)\/stop$/;

export function threadStopPathOf(id: string): string {
  return `${threadPathOf(id)}/stop`;
}

export const HTML_PATH = "/html/";

export function htmlPathOf(key: string, path: string): string {
  return `${HTML_PATH}${key}/${encodedPath(path)}`;
}

export function htmlPartsOf(pathname: string): { key: string; path: string | undefined } {
  const [key = "", ...parts] = pathname.startsWith(HTML_PATH)
    ? pathname.slice(HTML_PATH.length).split("/")
    : [];
  return { key, path: decodedPath(parts.join("/")) };
}
