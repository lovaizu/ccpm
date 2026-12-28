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
