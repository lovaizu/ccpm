import {
  MARK,
  type Scroll as KeptScroll,
  SHOWN,
  toPickerOf,
  type Translated,
} from "../contract/picker";
import { blockTextsIn, putTranslations, putWritten } from "./frameText";

(() => {
  const shown = document.querySelector(`script[${SHOWN}]`)?.getAttribute(SHOWN);
  const PRESSES_HELD_WHILE_POINTING = ["pointerdown", "pointerup", "mousedown", "mouseup"];
  const ACTS_THAT_END_RESTORING = ["wheel", "keydown", "pointerdown", "touchstart"];
  const RESTORE_WHILE_LAYING_OUT_MS = 3000;

  let pointing = false;
  let lit: Element | undefined;
  const light = document.createElement("div");
  light.style.cssText =
    "position:fixed;z-index:2147483647;pointer-events:none;box-sizing:border-box;" +
    "border:2px solid #c4185f;background:rgb(196 24 95 / 12%)";

  const markedPartsOf = (event: Event): { element: Element; mark: string }[] =>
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

  let restoring: KeptScroll[] | undefined;
  let restoringUntil = 0;

  const scrolls = (): KeptScroll[] =>
    restoring ??
    [...document.querySelectorAll("*")]
      .filter((element) => element.scrollLeft !== 0 || element.scrollTop !== 0)
      .map((element) => ({
        at: placeOf(element),
        left: element.scrollLeft,
        top: element.scrollTop,
      }));

  const reach = (scroll: KeptScroll): boolean => {
    const element = elementAt(scroll.at);
    if (element === undefined) return false;
    element.scrollLeft = scroll.left;
    element.scrollTop = scroll.top;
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

  const restore = (back: KeptScroll[]) => {
    restoring = back;
    restoringUntil = performance.now() + RESTORE_WHILE_LAYING_OUT_MS;
    restoreStep();
  };

  const sentTexts = new Set<string>();
  let translations: Translated[] = [];

  const showTranslated = () => {
    putTranslations(document, translations);
    drawn.takeRecords();
    const texts = blockTextsIn(document).filter(({ text }) => {
      const isNew = !sentTexts.has(text);
      sentTexts.add(text);
      return isNew;
    });
    if (texts.length > 0) window.parent.postMessage({ spot: "texts", texts }, "*");
  };
  const drawn = new MutationObserver(showTranslated);

  const translate = (on: boolean) => {
    drawn.disconnect();
    putWritten();
    translations = [];
    sentTexts.clear();
    if (!on) return;
    drawn.observe(document, { childList: true, characterData: true, subtree: true });
    showTranslated();
  };

  window.addEventListener("message", (event: MessageEvent) => {
    const message = toPickerOf(event.data);
    if (event.source !== window.parent || message === undefined) return;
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

  for (const act of ACTS_THAT_END_RESTORING) {
    window.addEventListener(
      act,
      () => {
        restoring = undefined;
      },
      true,
    );
  }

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
      lit = markedPartsOf(event)[0]?.element;
      showLight();
    },
    true,
  );

  window.addEventListener(
    "scroll",
    () => {
      if (pointing) showLight();
    },
    true,
  );

  for (const press of PRESSES_HELD_WHILE_POINTING) {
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

  const textsIn = (range: Range): Text[] => {
    const walker = document.createTreeWalker(document, NodeFilter.SHOW_TEXT);
    const texts: Text[] = [];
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
      const marks = markedPartsOf(event).map((part) => part.mark);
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
