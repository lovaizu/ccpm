// Which file of the repository an image of a Markdown file names: its address read as GitHub reads
// it, from the folder of the Markdown file, or from the repository's top where it starts with `/`,
// and none where the address leads to another site, as a `https:`, `data:` or `//` address does.

// The origin that a path of the repository takes while it's read as an address. `.invalid` names
// no site, so no address of another site shares it.
const REPOSITORY = "http://repository.invalid";

/**
 * Gives the path, from the repository's top, of the file that `url`, an image's address in the
 * Markdown file at `path`, names: `images/a.svg` in `docs/guide.md` names `docs/images/a.svg`,
 * `../a.svg` names `a.svg`, and `/a.svg` names `a.svg`, its query and fragment left out. Gives
 * undefined where `url` leads to another site, or is no address at all.
 */
export function imagePathOf(url: string, path: string): string | undefined {
  const base = `${REPOSITORY}/${path.split("/").map(encodeURIComponent).join("/")}`;
  let address: URL;
  try {
    address = new URL(url, base);
  } catch (error) {
    if (!(error instanceof TypeError)) throw error;
    return undefined;
  }
  if (address.origin !== REPOSITORY) return undefined;
  const encoded = address.pathname.slice(1);
  try {
    return decodeURIComponent(encoded);
  } catch (error) {
    // A `%` that starts no escape is a `%` of the file's name.
    if (!(error instanceof URIError)) throw error;
    return encoded;
  }
}
