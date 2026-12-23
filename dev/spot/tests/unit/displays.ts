// happy-dom gives no display for an element that its own table of defaults leaves out, such as a
// link, where a browser gives CSS's initial value, inline
// (https://drafts.csswg.org/css-display/#the-display-properties), so an empty one reads as inline,
// in the window of a frame too. Called once the window is registered.
export function displayAsInBrowser(): void {
  const { getPropertyValue } = CSSStyleDeclaration.prototype;
  CSSStyleDeclaration.prototype.getPropertyValue = function (
    this: CSSStyleDeclaration,
    name: string,
  ) {
    const value = getPropertyValue.call(this, name);
    return name === "display" && value === "" ? "inline" : value;
  };
}
