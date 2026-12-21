// Which text that the frame of an HTML file draws goes to be translated as one block, and how its
// translation takes its place: the words of each block element, with the inline elements that
// they hold, such as links and bold words, as a Markdown paragraph holds its marks, so that a
// sentence goes whole and keeps its links. picker.ts runs it in the frame.

/** `text` is a text that blockTextsIn() gave, which `translation` takes the place of. */
export type Translated = { text: string; translation: string };

/**
 * Each block's content as HTML, in the order the document holds them. spot's marks of the source
 * lines are left out, so that a block goes to be translated again only where its own words change,
 * not where a line moved above it.
 */
export function blockTextsIn(_root: Node): string[] {
  // TODO(rn@ccpm): task 006 finds each block of words under root.
  throw new Error("spot: not built: frameText.blockTextsIn");
}

/** Each block keeps what it showed as written, for putWritten() to put back. */
export function putTranslations(_root: Node, _translations: readonly Translated[]): void {
  // TODO(rn@ccpm): task 006 puts each translation in place of its block's text.
  throw new Error("spot: not built: frameText.putTranslations");
}

export function putWritten(_root: Node): void {
  // TODO(rn@ccpm): task 006 puts back each block's text as written.
  throw new Error("spot: not built: frameText.putWritten");
}
