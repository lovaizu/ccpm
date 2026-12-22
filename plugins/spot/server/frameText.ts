// Which text that the frame of an HTML file draws goes to be translated as one block, and how its
// translation takes its place: the words of each block element, with the inline elements that
// they hold, such as links and bold words, as a Markdown paragraph holds its marks, so that a
// sentence goes whole and keeps its links. picker.ts runs it in the frame.
import { MARK } from "./marks";

/** `text` is a text that blockTextsIn() gave, which `translation` takes the place of. */
export type Translated = { text: string; translation: string };

// What a text leaves out, and its words stop at: what no reader reads as prose, such as a script,
// and what the browser would lose or load again if a translation made it anew, such as a canvas
// that a script drew on.
const APART =
  "audio, canvas, embed, head, iframe, img, input, math, noscript, object, pre, script, select, style, svg, template, textarea, video";

const LETTER = /\p{L}/u;

// As the browser lays them out, not by their names, as a file's styles make a link a card or a
// row's spans its cells. A button isn't among them, so that it keeps what the file's script does
// on its press.
function isInline(element: Element): boolean {
  return !element.matches(APART) && getComputedStyle(element).display === "inline";
}

function isInText(node: Node): boolean {
  if (!(node instanceof Element)) return node instanceof CharacterData;
  return isInline(node) && [...node.querySelectorAll("*")].every(isInline);
}

let puts: { written: ChildNode[]; shown: ChildNode[] }[] = [];

type Block = { nodes: ChildNode[]; html: string };

function htmlOf(nodes: readonly ChildNode[]): string {
  const copy = document.createElement("template");
  copy.content.append(...nodes.map((node) => node.cloneNode(true)));
  if (!LETTER.test(copy.content.textContent)) return "";
  // A block goes to be translated again only where its own words change, not where a line moved
  // above it.
  for (const element of copy.content.querySelectorAll(`[${MARK}]`)) element.removeAttribute(MARK);
  return copy.innerHTML;
}

function blocksIn(root: Node): Block[] {
  const translated = new Set(puts.flatMap(({ shown }) => shown));
  const blocks: Block[] = [];
  const addFrom = (parent: Node): void => {
    let nodes: ChildNode[] = [];
    const end = () => {
      const html = htmlOf(nodes);
      if (html !== "") blocks.push({ nodes, html });
      nodes = [];
    };
    for (const child of parent.childNodes) {
      if (!translated.has(child) && isInText(child)) {
        nodes.push(child);
        continue;
      }
      end();
      if (!translated.has(child) && child instanceof Element && !child.matches(APART)) {
        addFrom(child);
      }
    }
    end();
  };
  addFrom(root);
  return blocks;
}

// None of `from` is in the frame any more where the file's script has put other words there.
function swap(root: Node, from: readonly ChildNode[], to: readonly ChildNode[]): void {
  from.find((node) => root.contains(node))?.before(...to);
  for (const node of from) node.remove();
}

/** Each text is a block's content as HTML, in the order the document holds them. */
export function blockTextsIn(root: Node): string[] {
  return blocksIn(root).map(({ html }) => html.trim());
}

/** Each block keeps what it showed as written, for putWritten() to put back. */
export function putTranslations(root: Node, translations: readonly Translated[]): void {
  const byText = new Map(translations.map(({ text, translation }) => [text, translation]));
  for (const { nodes, html } of blocksIn(root)) {
    const text = html.trim();
    const translation = byText.get(text);
    if (translation === undefined || translation === "") continue;
    const made = document.createElement("template");
    // The spaces at its ends stay, as they part it from what stands beside it, such as a button.
    made.innerHTML = html.replace(text, () => translation);
    const shown = [...made.content.childNodes];
    swap(root, nodes, shown);
    puts.push({ written: nodes, shown });
  }
}

export function putWritten(root: Node): void {
  for (const { written, shown } of puts) swap(root, shown, written);
  puts = [];
}
