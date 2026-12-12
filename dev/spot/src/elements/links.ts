// Where an address of rendered Markdown leads, read as GitHub reads it, and which element of the
// rendered document a heading's fragment names.

// The origin that a path of the repository takes while it's read as an address. `.invalid` names
// no site, so no address of another site shares it.
const REPOSITORY = "http://repository.invalid";

// The prefix that GitHub, and hast-util-sanitize after it, puts before each id of the rendered
// document, so that no id of the document takes the name of one of the page's own.
const ID_PREFIX = "user-content-";

// A `%` that starts no escape is one of a file's name.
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
  const base = `${REPOSITORY}/${path.split("/").map(encodeURIComponent).join("/")}`;
  try {
    return new URL(url, base);
  } catch (error) {
    /* istanbul ignore if -- new URL throws TypeError alone */
    if (!(error instanceof TypeError)) throw error;
    return undefined;
  }
}

/** `path` is the file whose folder `url` starts from, or "" for the repository's top. */
export function repositoryPathOf(url: string, path: string): string | undefined {
  const address = addressOf(url, path);
  if (address?.origin !== REPOSITORY) return undefined;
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
  if (address.origin !== REPOSITORY) return { kind: "site", url };
  const fragment = decoded(address.hash.slice(1));
  return {
    kind: "file",
    path: decoded(address.pathname.slice(1)),
    fragment: fragment === "" ? undefined : fragment,
  };
}

/**
 * A link of GitHub's names a heading or a footnote without GitHub's prefix, in its case or in lower
 * case, as GitHub's ids of headings are.
 */
export function namedIn(root: ParentNode, fragment: string): Element | null {
  const named = (id: string) => root.querySelector(`[id="${CSS.escape(id)}"]`);
  return (
    named(`${ID_PREFIX}${fragment}`) ??
    named(`${ID_PREFIX}${fragment.toLowerCase()}`) ??
    named(fragment)
  );
}
