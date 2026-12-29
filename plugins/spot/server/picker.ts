import {
  MARK,
  type Scroll as KeptScroll,
  SHOWN,
  toPickerOf,
  type Translated,
} from "../contract/picker";
import { splitLines } from "../contract/reads";
import { blockTextsIn, putTranslations, putWritten } from "./frameText";

(() => {
  const shown = document.querySelector(`script[${SHOWN}]`)?.getAttribute(SHOWN);
  const PRESSES_HELD_WHILE_POINTING = ["pointerdown", "pointerup", "mousedown", "mouseup"];
  const ACTS_THAT_END_RESTORING = ["wheel", "keydown", "pointerdown", "touchstart"];
  const RESTORE_WHILE_LAYING_OUT_MS = 3000;
  const WAIT_FOR_A_SLIDE_TO_TURN_MS = 3000;
  const CLIPPING = /auto|scroll|hidden|clip/;
  const MARK_OUTLINE_PX = 2;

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

  type Box = { left: number; top: number; right: number; bottom: number };

  const clippersOf = (element: Element): Element[] => {
    const clippers: Element[] = [];
    let { position } = getComputedStyle(element);
    for (
      let holder = element.parentElement;
      holder && holder !== document.body && holder !== document.documentElement;
      holder = holder.parentElement
    ) {
      if (position === "fixed") break;
      const style = getComputedStyle(holder);
      if (position === "absolute" && style.position === "static") continue;
      position = style.position;
      if (CLIPPING.test(`${style.overflowX} ${style.overflowY}`)) clippers.push(holder);
    }
    return clippers;
  };

  const unclippedBoxOf = (element: Element): Box =>
    clippersOf(element).reduce<Box>((box, clipper) => {
      const by = clipper.getBoundingClientRect();
      return {
        left: Math.max(box.left, by.left),
        top: Math.max(box.top, by.top),
        right: Math.min(box.right, by.right),
        bottom: Math.min(box.bottom, by.bottom),
      };
    }, element.getBoundingClientRect());

  const shows = (element: Element): boolean => {
    const { width, height } = element.getBoundingClientRect();
    return (
      width > 0 &&
      height > 0 &&
      element.checkVisibility({ opacityProperty: true, visibilityProperty: true })
    );
  };

  const isWholeInView = (element: Element): boolean => {
    const box = element.getBoundingClientRect();
    const seen = unclippedBoxOf(element);
    return (
      seen.left === Math.max(box.left, 0) &&
      seen.top === Math.max(box.top, 0) &&
      seen.right === Math.min(box.right, innerWidth) &&
      seen.bottom === Math.min(box.bottom, innerHeight)
    );
  };

  const elementsMarked = (marks: readonly string[]): Map<string, Element[]> => {
    const elements = new Map(marks.map((mark): [string, Element[]] => [mark, []]));
    for (const element of document.querySelectorAll(`[${MARK}]`)) {
      elements.get(String(element.getAttribute(MARK)))?.push(element);
    }
    return elements;
  };

  const withOutlineInWindow = ({ left, top, right, bottom }: Box): Box => ({
    left: Math.max(left, MARK_OUTLINE_PX),
    top: Math.max(top, MARK_OUTLINE_PX),
    right: Math.min(right, innerWidth - MARK_OUTLINE_PX),
    bottom: Math.min(bottom, innerHeight - MARK_OUTLINE_PX),
  });

  let marked: readonly string[] = [];
  let toldShowing: string | undefined;
  let nextMarking = 0;
  const overlays: HTMLElement[] = [];

  const newOverlay = (): HTMLElement => {
    const overlay = document.createElement("spot-mark");
    overlay.style.cssText =
      "all:initial;position:fixed;z-index:2147483646;pointer-events:none;" +
      `outline:${MARK_OUTLINE_PX}px solid #3a734a`;
    return overlay;
  };

  const drawOver = (boxes: readonly Box[]) => {
    for (const spare of overlays.splice(boxes.length)) spare.remove();
    for (const [index, { left, top, right, bottom }] of boxes.entries()) {
      const overlay = (overlays[index] ??= newOverlay());
      Object.assign(overlay.style, {
        left: `${left}px`,
        top: `${top}px`,
        width: `${right - left}px`,
        height: `${bottom - top}px`,
      });
      if (!overlay.isConnected) document.documentElement.append(overlay);
    }
  };

  let sought: { element: Element; until: number; restedAt?: string } | undefined;

  const scrollToMiddle = (element: Element) => {
    if (!isWholeInView(element)) element.scrollIntoView({ block: "center", inline: "nearest" });
  };

  const scrollToSoughtOnceItRests = () => {
    if (sought !== undefined && performance.now() > sought.until) sought = undefined;
    if (sought === undefined || !shows(sought.element)) return;
    const { left, top } = sought.element.getBoundingClientRect();
    const at = `${left} ${top}`;
    if (at !== sought.restedAt) {
      sought.restedAt = at;
      return;
    }
    scrollToMiddle(sought.element);
    sought = undefined;
  };

  const drawMarks = () => {
    const showing = [...elementsMarked(marked)]
      .map(([mark, elements]) => ({ mark, elements: elements.filter(shows) }))
      .filter(({ elements }) => elements.length > 0);
    drawOver(
      showing
        .flatMap(({ elements }) => elements.map(unclippedBoxOf))
        .map(withOutlineInWindow)
        .filter(({ left, top, right, bottom }) => right > left && bottom > top),
    );
    const marks = showing.map(({ mark }) => mark);
    if (JSON.stringify(marks) === toldShowing) return;
    toldShowing = JSON.stringify(marks);
    window.parent.postMessage({ spot: "showing", marks }, "*");
  };

  const markEachFrame = () => {
    drawMarks();
    scrollToSoughtOnceItRests();
    if (marked.length > 0) nextMarking = requestAnimationFrame(markEachFrame);
  };

  const takeMarks = (marks: readonly string[], source: string) => {
    const isSameSource =
      JSON.stringify(splitLines(source)) === JSON.stringify(splitLines(String(shown)));
    marked = isSameSource ? marks : [];
    toldShowing = undefined;
    cancelAnimationFrame(nextMarking);
    markEachFrame();
  };

  const goToIdAsALinkDoes = (id: string) => {
    const address = new URL(location.href);
    address.hash = id;
    location.replace(address.href);
  };

  const reveal = (mark: string) => {
    const elements = elementsMarked(marked).get(mark) ?? [];
    const element = elements.find(shows) ?? elements[0];
    if (element === undefined) return;
    restoring = undefined;
    sought = undefined;
    if (shows(element)) {
      scrollToMiddle(element);
      return;
    }
    const id = element.closest('[id]:not([id=""])')?.id;
    if (id === undefined) return;
    sought = { element, until: performance.now() + WAIT_FOR_A_SLIDE_TO_TURN_MS };
    goToIdAsALinkDoes(id);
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
    if (message.spot === "marks") takeMarks(message.marks, message.source);
    if (message.spot === "reveal") reveal(message.mark);
  });

  for (const act of ACTS_THAT_END_RESTORING) {
    window.addEventListener(
      act,
      () => {
        restoring = undefined;
        sought = undefined;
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
