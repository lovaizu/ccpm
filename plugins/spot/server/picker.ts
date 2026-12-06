// How a part of an HTML file shown on spot's page is picked, by this script, which spot's server puts
// first into the file, so that it runs in the file's frame before the file's own: while the page
// turns Point on, the part under the pointer, the nearest element that the file's source writes,
// lights up, and a click picks it in place of what the click would do, telling the page where it
// and each element that holds it start, with the source of the file that the frame shows, so that
// the page finds those places in that version of the file alone; a pick, or Esc, turns Point off.
// While Point is off, it lets every event pass, so the file works as in a browser.
//
// What it says to the page and hears from it, each a message whose `spot` names what it is:
// - from the page, `{ spot: "point", on }`: Point turned on or off;
// - to the page, `{ spot: "picked", marks, shown }`: the marks of the part picked and of each element
//   that holds it, nearest first, and the source of the file that the frame shows;
// - to the page, `{ spot: "point", on: false }`: Esc turned Point off.
// Also in the page's features/file/htmlPicker.ts.
//
// It runs as it stands, by no module, so it names nothing outside itself.
(() => {
  // The attribute that carries where an element starts in the source. Also in marks.ts.
  const MARK = "data-spot-at";
  // The attribute of this script's element, the first in the file, that carries the source of the
  // file that the frame shows, which html.ts puts there. Also in html.ts.
  const SHOWN = "data-spot-shown";
  const shown = document.querySelector(`script[${SHOWN}]`)?.getAttribute(SHOWN);
  // The presses that, while Point is on, reach none of the file's own handlers, so that a slide
  // framework turns no slide and a link leads nowhere on a pick.
  const PRESSES = ["pointerdown", "pointerup", "mousedown", "mouseup"];

  let pointing = false;
  let lit: Element | undefined;
  // The light over the part under the pointer, in spot's pink, which takes no event.
  const light = document.createElement("div");
  light.style.cssText =
    "position:fixed;z-index:2147483647;pointer-events:none;box-sizing:border-box;" +
    "border:2px solid #c4185f;background:rgb(196 24 95 / 12%)";

  // The elements that the event passed through that the source writes, each with its mark,
  // nearest first.
  const partsOf = (event: Event): { element: Element; mark: string }[] =>
    event
      .composedPath()
      .filter((target): target is Element => target instanceof Element)
      .flatMap((element) => {
        const mark = element.getAttribute(MARK);
        return mark === null ? [] : [{ element, mark }];
      });

  // Lays the light over the part lit, or takes it away where none is.
  const showLight = () => {
    if (lit === undefined) {
      light.remove();
      return;
    }
    const box = lit.getBoundingClientRect();
    Object.assign(light.style, {
      left: `${box.left}px`,
      top: `${box.top}px`,
      width: `${box.width}px`,
      height: `${box.height}px`,
    });
    document.documentElement.append(light);
  };

  // Turns Point on or off, with no part lit until the pointer passes over one.
  const setPointing = (on: boolean) => {
    pointing = on;
    lit = undefined;
    showLight();
  };

  // Keeps the event from the file's own handlers and from what the browser would do with it.
  const hold = (event: Event) => {
    event.preventDefault();
    event.stopImmediatePropagation();
  };

  window.addEventListener("message", (event: MessageEvent) => {
    const data: unknown = event.data;
    if (event.source !== window.parent || typeof data !== "object" || data === null) return;
    const { spot, on } = data as Record<string, unknown>;
    if (spot === "point" && typeof on === "boolean") setPointing(on);
  });

  window.addEventListener(
    "pointerover",
    (event) => {
      if (!pointing) return;
      lit = partsOf(event)[0]?.element;
      showLight();
    },
    true,
  );

  // A part moves as the file scrolls, and the light with it.
  window.addEventListener(
    "scroll",
    () => {
      if (pointing) showLight();
    },
    true,
  );

  for (const press of PRESSES) {
    window.addEventListener(
      press,
      (event) => {
        if (pointing) hold(event);
      },
      true,
    );
  }

  window.addEventListener(
    "click",
    (event) => {
      if (!pointing) return;
      hold(event);
      const marks = partsOf(event).map((part) => part.mark);
      setPointing(false);
      window.parent.postMessage({ spot: "picked", marks, shown }, "*");
    },
    true,
  );

  window.addEventListener(
    "keydown",
    (event) => {
      if (!pointing || event.key !== "Escape") return;
      hold(event);
      setPointing(false);
      window.parent.postMessage({ spot: "point", on: false }, "*");
    },
    true,
  );
})();
