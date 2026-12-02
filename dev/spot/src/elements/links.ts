// Where an address of rendered Markdown leads, read as GitHub reads it: to another site, to a
// heading of the same document, or to a file of the repository, by a path from the folder of the
// Markdown file, or from the repository's top where it starts with `/`; and which element of the
// rendered document a heading's fragment names.

// The origin that a path of the repository takes while it's read as an address. `.invalid` names
// no site, so no address of another site shares it.
const REPOSITORY = "http://repository.invalid";

// The prefix that GitHub, and hast-util-sanitize after it, puts before each id of the rendered
// document, so that no id of the document takes the name of one of the page's own.
const ID_PREFIX = "user-content-";

// Gives `encoded` decoded, or as it is where a `%` in it starts no escape, as such a `%` is one of
// a file's name.
function decoded(encoded: string): string {
  try {
    return decodeURIComponent(encoded);
  } catch (error) {
    /* istanbul ignore if -- decodeURIComponent throws URIError alone */
    if (!(error instanceof URIError)) throw error;
    return encoded;
  }
}

// Gives `url` read from the Markdown file at `path`, or undefined where it is no address at all.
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

/**
 * Gives the path, from the repository's top, of the file that `url`, an address in the Markdown
 * file at `path`, or at the repository's top where `path` is "", names: `images/a.svg` in
 * `docs/guide.md` names `docs/images/a.svg`, `../a.svg` names `a.svg`, and `/a.svg` names `a.svg`,
 * its query and fragment left out. Gives undefined where `url` leads to another site, as a
 * `https:`, `data:` or `//` address does, or is no address at all.
 */
export function repositoryPathOf(url: string, path: string): string | undefined {
  const address = addressOf(url, path);
  if (address?.origin !== REPOSITORY) return undefined;
  return decoded(address.pathname.slice(1));
}

/**
 * Where a link leads: to `url`, another site's page or mail, which opens in a tab of its own; to the
 * heading `fragment` of the same document; or to the file at `path`, from the repository's top,
 * at its heading `fragment` where it has one.
 */
export type Target =
  | { kind: "site"; url: string }
  | { kind: "heading"; fragment: string }
  | { kind: "file"; path: string; fragment: string | undefined };

/**
 * Gives where `url`, the address of a link in the Markdown file at `path`, or at the repository's
 * top where `path` is "", leads, as Target says, or undefined where it leads nowhere that the page
 * opens, as `url` is no address at all.
 */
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
 * Gives the element within `root` that `fragment` names: the heading, or the footnote, whose id is
 * `fragment` behind GitHub's prefix, as a link of GitHub's names it without the prefix, in its case
 * or in lower case, as GitHub's ids of headings are, or else the one whose id is `fragment` itself;
 * or null where none is.
 */
export function namedIn(root: ParentNode, fragment: string): Element | null {
  const named = (id: string) => root.querySelector(`[id="${CSS.escape(id)}"]`);
  return (
    named(`${ID_PREFIX}${fragment}`) ??
    named(`${ID_PREFIX}${fragment.toLowerCase()}`) ??
    named(fragment)
  );
}
