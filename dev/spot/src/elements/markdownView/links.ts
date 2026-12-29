const PLACEHOLDER_ORIGIN = "http://repository.invalid";

const GITHUB_ID_PREFIX = "user-content-";

function decoded(encoded: string): string {
  try {
    return decodeURIComponent(encoded);
  } catch (error) {
    /* istanbul ignore if -- decodeURIComponent throws URIError alone */
    if (!(error instanceof URIError)) throw error;
    return encoded;
  }
}

function addressOf(url: string, path: string): URL | undefined {
  const base = `${PLACEHOLDER_ORIGIN}/${path.split("/").map(encodeURIComponent).join("/")}`;
  try {
    return new URL(url, base);
  } catch (error) {
    /* istanbul ignore if -- new URL throws TypeError alone */
    if (!(error instanceof TypeError)) throw error;
    return undefined;
  }
}

export function repositoryPathOf(url: string, fromFile: string): string | undefined {
  const address = addressOf(url, fromFile);
  if (address?.origin !== PLACEHOLDER_ORIGIN) return undefined;
  return decoded(address.pathname.slice(1));
}

export type Target =
  | { kind: "site"; url: string }
  | { kind: "heading"; fragment: string }
  | { kind: "file"; path: string; fragment: string | undefined };

export function targetOf(url: string, path: string): Target | undefined {
  if (url.startsWith("#")) return { kind: "heading", fragment: decoded(url.slice(1)) };
  const address = addressOf(url, path);
  if (address === undefined) return undefined;
  if (address.origin !== PLACEHOLDER_ORIGIN) return { kind: "site", url };
  const fragment = decoded(address.hash.slice(1));
  return {
    kind: "file",
    path: decoded(address.pathname.slice(1)),
    fragment: fragment === "" ? undefined : fragment,
  };
}

export function namedIn(root: ParentNode, fragment: string): Element | null {
  const named = (id: string) => root.querySelector(`[id="${CSS.escape(id)}"]`);
  return (
    named(`${GITHUB_ID_PREFIX}${fragment}`) ??
    named(`${GITHUB_ID_PREFIX}${fragment.toLowerCase()}`) ??
    named(fragment)
  );
}
