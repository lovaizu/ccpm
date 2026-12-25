// How the user picks a part of an HTML file shown on spot's page, or selects text in it, reads its
// text in the page's language, and keeps their place in it as the page shows the file again. spot's
// server puts this script first into the file, so that it runs in the file's frame before the
// file's own. The messages it trades with the page are in the page's
// features/kinds/html/htmlPicker.ts.
//
// html.ts bundles it with what it imports, as the frame loads nothing but the file.
import * as v from "../packages/valibot.js";
import { blockTextsIn, putTranslations, putWritten, type Translated } from "./frameText";
import { MARK } from "./marks";

(() => {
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
  // The light over the part under the pointer, in spot's pink.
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

  const setPointing = (on: boolean) => {
    pointing = on;
    lit = undefined;
    showLight();
  };

  const hold = (event: Event) => {
    event.preventDefault();
    event.stopImmediatePropagation();
  };

  const Scroll = v.object({
    at: v.array(v.pipe(v.number(), v.integer())),
    left: v.pipe(v.number(), v.finite()),
    top: v.pipe(v.number(), v.finite()),
  });

  type Scroll = v.InferOutput<typeof Scroll>;

  // The frame hears the file's own messages too, which name none of these.
  const FromPage = v.variant("spot", [
    v.object({ spot: v.literal("point"), on: v.boolean() }),
    v.object({ spot: v.literal("reload") }),
    v.object({ spot: v.literal("restore"), scrolls: v.array(Scroll) }),
    v.object({ spot: v.literal("translate"), on: v.boolean() }),
    v.object({
      spot: v.literal("translations"),
      translations: v.array(v.object({ text: v.string(), translation: v.string() })),
    }),
  ]);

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

  let restoring: Scroll[] | undefined;
  let restoringUntil = 0;

  const scrolls = (): Scroll[] =>
    restoring ??
    [...document.querySelectorAll("*")]
      .filter((element) => element.scrollLeft !== 0 || element.scrollTop !== 0)
      .map((element) => ({
        at: placeOf(element),
        left: element.scrollLeft,
        top: element.scrollTop,
      }));

  // A part, or what it scrolls, that has yet to lay out doesn't reach where it goes.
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

  const restoreStep = () => {
    if (restoring === undefined) return;
    const there = restoring.map(reach).every(Boolean);
    if (there || performance.now() > restoringUntil) restoring = undefined;
    else requestAnimationFrame(restoreStep);
  };

  const restore = (back: Scroll[]) => {
    restoring = back;
    restoringUntil = performance.now() + RESTORE_MS;
    restoreStep();
  };

  const told = new Set<string>();
  let translations: Translated[] = [];

  // Each text goes to the page once, and the picker itself puts the translation of one that the
  // file's script draws again, as a deck does with a slide that the user comes back to.
  const showTranslated = () => {
    putTranslations(document, translations);
    // The picker's own changes are no text that the file's script drew.
    drawn.takeRecords();
    const texts = blockTextsIn(document).filter(({ text }) => {
      const isNew = !told.has(text);
      told.add(text);
      return isNew;
    });
    if (texts.length > 0) window.parent.postMessage({ spot: "texts", texts }, "*");
  };
  const drawn = new MutationObserver(showTranslated);

  // Turned on again, as the page does once its language changes, it starts from the file as written.
  const translate = (on: boolean) => {
    drawn.disconnect();
    putWritten();
    translations = [];
    told.clear();
    if (!on) return;
    drawn.observe(document, { childList: true, characterData: true, subtree: true });
    showTranslated();
  };

  window.addEventListener("message", (event: MessageEvent) => {
    const heard = v.safeParse(FromPage, event.data);
    if (event.source !== window.parent || !heard.success) return;
    const message = heard.output;
    if (message.spot === "point") setPointing(message.on);
    if (message.spot === "reload") {
      window.parent.postMessage({ spot: "place", hash: location.hash, scrolls: scrolls() }, "*");
    }
    if (message.spot === "restore") restore(message.scrolls);
    if (message.spot === "translate") translate(message.on);
    if (message.spot === "translations") {
      translations = message.translations;
      showTranslated();
    }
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

  const marksOf = (node: Node): string[] => {
    const marks: string[] = [];
    for (let element = node.parentElement; element; element = element.parentElement) {
      const mark = element.getAttribute(MARK);
      if (mark !== null) marks.push(mark);
    }
    return marks;
  };

  // White space alone doesn't count, as a triple click ends the selection where the next block
  // starts.
  const textsIn = (range: Range): Text[] => {
    const walker = document.createTreeWalker(document, NodeFilter.SHOW_TEXT);
    const texts: Text[] = [];
    // A walker of text alone gives a Text or, at its end, null.
    for (let text = walker.nextNode(); text instanceof Text; text = walker.nextNode()) {
      if (!range.intersectsNode(text)) continue;
      const end = text === range.endContainer ? range.endOffset : text.length;
      const start = text === range.startContainer ? range.startOffset : 0;
      if (text.data.slice(start, end).trim() !== "") texts.push(text);
    }
    return texts;
  };

  const selectedRange = (): Range | undefined => {
    const selection = getSelection();
    return selection?.rangeCount ? selection.getRangeAt(0) : undefined;
  };
  // A browser gives a new range for each selection that the user makes, and the same one while the
  // selection stands, so the click that ends a selection finds another range, and a later click with
  // it standing, such as on a slide's Next button, finds the same one and tells nothing.
  let rangeBefore: Range | undefined;
  window.addEventListener(
    "pointerdown",
    () => {
      rangeBefore = selectedRange();
    },
    true,
  );

  const tellSelected = (click: MouseEvent) => {
    const selection = getSelection();
    if (selection?.isCollapsed !== false) return;
    const [first, ...rest] = textsIn(selection.getRangeAt(0));
    if (first === undefined) return;
    const last = rest.at(-1) ?? first;
    window.parent.postMessage(
      {
        spot: "selected",
        first: marksOf(first),
        last: marksOf(last),
        text: selection.toString().trim(),
        shown,
        x: click.clientX,
        y: click.clientY,
      },
      "*",
    );
  };

  window.addEventListener(
    "click",
    (event) => {
      if (!pointing) {
        const range = selectedRange();
        if (range !== rangeBefore) tellSelected(event);
        rangeBefore = range;
        return;
      }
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
