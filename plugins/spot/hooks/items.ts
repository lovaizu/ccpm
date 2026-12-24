// When each item of the list that a model's JSON reply holds is whole, while the model still writes
// the rest.

/** For a check of the reply's shape, which then names a text that is no JSON as any other fault. */
export function jsonOrText(text: string): unknown {
  try {
    return JSON.parse(text);
  } catch (error) {
    /* istanbul ignore if -- JSON.parse() throws SyntaxError alone */
    if (!(error instanceof SyntaxError)) throw error;
    return text;
  }
}

// The reply is one object, whose list holds the items.
const ITEM_DEPTH = 2;

/** The reader takes each piece of one reply in turn, and gives the items that the piece ends. */
export function itemReader(): (written: string) => unknown[] {
  let depth = 0;
  let isInString = false;
  let isEscaped = false;
  let item = "";
  const takeInString = (char: string): void => {
    if (isEscaped) isEscaped = false;
    else if (char === "\\") isEscaped = true;
    else if (char === '"') isInString = false;
  };
  const take = (char: string): boolean => {
    if (depth >= ITEM_DEPTH) item += char;
    if (isInString) {
      takeInString(char);
      return false;
    }
    if (char === '"') isInString = true;
    if (char === "{") {
      depth += 1;
      if (depth === ITEM_DEPTH) item = char;
    }
    if (char !== "}") return false;
    depth -= 1;
    return depth === ITEM_DEPTH - 1;
  };
  return (written) => [...written].flatMap((char) => (take(char) ? [jsonOrText(item)] : []));
}
