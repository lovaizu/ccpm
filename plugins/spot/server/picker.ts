// How a part of an HTML file shown on spot's page is picked, and where the user was in it, by this
// script, which spot's server puts first into the file, so that it runs in the file's frame before
// the file's own: while the page turns Point on, the part under the pointer, the nearest element that
// the file's source writes, lights up, and a click picks it in place of what the click would do,
// telling the page where it and each element that holds it start, with the source of the file that
// the frame shows, so that the page finds those places in that version of the file alone; a pick, or
// Esc, turns Point off. While Point is off, it lets every event pass, so the file works as in a
// browser. It tells the page each file that the frame loads from spot's server, so that the page
// shows the file again as one of them changes, and where the user was as the page does: the
// address's #, where a slide framework keeps its slide, and how far each part is scrolled, which it
// scrolls back in the file shown again.
//
// What it says to the page and hears from it, each a message whose `spot` names what it is:
// - from the page, `{ spot: "point", on }`: Point turned on or off;
// - from the page, `{ spot: "reload" }`: the page shows the file again;
// - from the page, `{ spot: "restore", scrolls }`: scroll each part back, as `place` told them;
// - to the page, `{ spot: "picked", marks, shown }`: the marks of the part picked and of each element
//   that holds it, nearest first, and the source of the file that the frame shows;
// - to the page, `{ spot: "point", on: false }`: Esc turned Point off;
// - to the page, `{ spot: "used", addresses }`: the address, from the server's top, of each file
//   that the frame loaded from spot's server, as the browser loads it;
// - to the page, `{ spot: "place", hash, scrolls }`, as the page shows the file again: the
//   address's #, "" where it has none, and where each part that the user scrolled lies, each as
//   `{ at, left, top }`: `at`, the place of the element among the children of each element above
//   it, from the file's root, [] for the root itself, and `left` and `top`, how far it's scrolled,
//   in CSS pixels.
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
  // The acts of the user that end scrolling the parts back, so that a part that lays out late, as a
  // diagram that a script draws, takes the user nowhere they didn't scroll to.
  const ACTS = ["wheel", "keydown", "pointerdown", "touchstart"];
  // How long the parts are scrolled back while the file still lays out, as its scripts draw what
  // makes it longer, such as a Mermaid diagram, which they do in a moment after it loads.
  const RESTORE_MS = 3000;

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

  // How far a part is scrolled, and the part, by its place among the children of each element above
  // it, from the file's root.
  type Scroll = { at: number[]; left: number; top: number };

  const placeOf = (element: Element): number[] => {
    const at: number[] = [];
    for (let child = element, parent = child.parentElement; parent; parent = child.parentElement) {
      at.unshift([...parent.children].indexOf(child));
      child = parent;
    }
    return at;
  };
  const elementAt = (at: number[]): Element | undefined =>
    at.reduce<Element | undefined>(
      (element, index) => element?.children[index],
      document.documentElement,
    );

  // The parts being scrolled back, while they are, and until when.
  let restoring: Scroll[] | undefined;
  let restoringUntil = 0;

  // Where each part that the user scrolled lies now, or, while the parts are being scrolled back,
  // where they go.
  const scrolls = (): Scroll[] =>
    restoring ??
    [...document.querySelectorAll("*")]
      .filter((element) => element.scrollLeft !== 0 || element.scrollTop !== 0)
      .map((element) => ({
        at: placeOf(element),
        left: element.scrollLeft,
        top: element.scrollTop,
      }));

  // Scrolls the part of `scroll` to where it goes, and gives whether it's there, which it isn't
  // while the part, or what it scrolls, has yet to lay out.
  const reach = (scroll: Scroll): boolean => {
    const element = elementAt(scroll.at);
    if (element === undefined) return false;
    element.scrollLeft = scroll.left;
    element.scrollTop = scroll.top;
    // A browser keeps a part's scroll in device pixels, which may round what it was given.
    return (
      Math.abs(element.scrollLeft - scroll.left) < 1 && Math.abs(element.scrollTop - scroll.top) < 1
    );
  };

  // Scrolls each part back, and again at each frame that the browser draws until all are there, the
  // user acts, or RESTORE_MS passes.
  const restoreStep = () => {
    if (restoring === undefined) return;
    const there = restoring.map(reach).every(Boolean);
    if (there || performance.now() > restoringUntil) restoring = undefined;
    else requestAnimationFrame(restoreStep);
  };

  // The scrolls of `value`, as the page sent them back, or undefined where it isn't a list of them.
  const scrollsOf = (value: unknown): Scroll[] | undefined => {
    if (!Array.isArray(value)) return undefined;
    const items = value as Partial<Scroll>[];
    const fine = items.every(
      (item) =>
        typeof item === "object" &&
        item !== null &&
        Array.isArray(item.at) &&
        item.at.every(Number.isInteger) &&
        Number.isFinite(item.left) &&
        Number.isFinite(item.top),
    );
    return fine ? (items as Scroll[]) : undefined;
  };

  // Starts scrolling each part back to where `back` says, for RESTORE_MS at most.
  const restore = (back: Scroll[]) => {
    restoring = back;
    restoringUntil = performance.now() + RESTORE_MS;
    restoreStep();
  };

  window.addEventListener("message", (event: MessageEvent) => {
    const data: unknown = event.data;
    if (event.source !== window.parent || typeof data !== "object" || data === null) return;
    const { spot, on, scrolls: sent } = data as Record<string, unknown>;
    if (spot === "point" && typeof on === "boolean") setPointing(on);
    if (spot === "reload") {
      window.parent.postMessage({ spot: "place", hash: location.hash, scrolls: scrolls() }, "*");
    }
    const back = spot === "restore" ? scrollsOf(sent) : undefined;
    if (back !== undefined) restore(back);
  });

  for (const act of ACTS) {
    window.addEventListener(
      act,
      () => {
        restoring = undefined;
      },
      true,
    );
  }

  // Each file that the frame loads from spot's server, as the browser loads it, those loaded before
  // this script ran among them. A file of another site, which Claude Code doesn't change in the
  // repository, goes untold.
  new PerformanceObserver((list) => {
    const addresses = list
      .getEntries()
      .map((entry) => new URL(entry.name))
      .filter((url) => url.host === location.host)
      .map((url) => url.pathname);
    if (addresses.length > 0) window.parent.postMessage({ spot: "used", addresses }, "*");
  }).observe({ type: "resource", buffered: true });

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
