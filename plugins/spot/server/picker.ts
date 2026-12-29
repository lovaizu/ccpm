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
  const WAIT_BEFORE_THE_NEXT_ID_MS = 1000;
  const CLIPPING = /auto|scroll|hidden|clip/;
  const HELD_STILL = /hidden|clip/;
  const SCROLLED_BY_THE_USER = /auto|scroll/;
  const MARK_OUTLINE_PX = 2;
  const OUTLINE_GONE_TO_PX = 4;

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
  type Span = { start: number; end: number };
  type View = { element: Element; box: Box; scrollsAcross: boolean; scrollsDown: boolean };

  const across = ({ left, right }: Box): Span => ({ start: left, end: right });
  const down = ({ top, bottom }: Box): Span => ({ start: top, end: bottom });

  const clips = (element: Element): boolean => {
    const { overflowX, overflowY } = getComputedStyle(element);
    return CLIPPING.test(`${overflowX} ${overflowY}`);
  };

  const viewOfPart = (element: Element): View => {
    const { overflowX, overflowY } = getComputedStyle(element);
    return {
      element,
      box: element.getBoundingClientRect(),
      scrollsAcross:
        SCROLLED_BY_THE_USER.test(overflowX) && element.scrollWidth > element.clientWidth,
      scrollsDown:
        SCROLLED_BY_THE_USER.test(overflowY) && element.scrollHeight > element.clientHeight,
    };
  };

  const viewOfWindow = (holdsStill: boolean): View => {
    const root = document.documentElement;
    const { overflowX, overflowY } = getComputedStyle(clips(root) ? root : document.body);
    const element = document.scrollingElement ?? root;
    return {
      element,
      box: { left: 0, top: 0, right: innerWidth, bottom: innerHeight },
      scrollsAcross:
        !holdsStill && !HELD_STILL.test(overflowX) && element.scrollWidth > element.clientWidth,
      scrollsDown:
        !holdsStill && !HELD_STILL.test(overflowY) && element.scrollHeight > element.clientHeight,
    };
  };

  const viewsAround = (element: Element): { parts: View[]; window: View } => {
    const parts: View[] = [];
    let { position } = getComputedStyle(element);
    const end = clips(document.documentElement) ? document.documentElement : document.body;
    for (
      let holder = element.parentElement;
      holder && holder !== end && position !== "fixed";
      holder = holder.parentElement
    ) {
      const style = getComputedStyle(holder);
      if (position === "absolute" && style.position === "static") continue;
      position = style.position;
      if (clips(holder)) parts.push(viewOfPart(holder));
    }
    return { parts, window: viewOfWindow(position === "fixed") };
  };

  const within = (span: Span, by: Span): Span => ({
    start: Math.max(span.start, by.start),
    end: Math.min(span.end, by.end),
  });

  const unclippedBoxOf = (element: Element): Box =>
    viewsAround(element).parts.reduce<Box>((box, { box: by }) => {
      const { start: left, end: right } = within(across(box), across(by));
      const { start: top, end: bottom } = within(down(box), down(by));
      return { left, top, right, bottom };
    }, element.getBoundingClientRect());

  const lengthOf = ({ start, end }: Span): number => Math.round(end - start);

  const broughtInto = (view: Span, span: Span, scrolls: boolean): Span | undefined => {
    const seen = within(span, view);
    if (lengthOf(seen) > 0) return seen;
    return scrolls ? view : undefined;
  };

  const canBeScrolledTo = (element: Element): boolean => {
    const box = element.getBoundingClientRect();
    const { parts, window } = viewsAround(element);
    let x: Span | undefined = across(box);
    let y: Span | undefined = down(box);
    for (const view of [...parts, window]) {
      x = broughtInto(across(view.box), x, view.scrollsAcross);
      y = broughtInto(down(view.box), y, view.scrollsDown);
      if (x === undefined || y === undefined) return false;
    }
    return true;
  };

  const shows = (element: Element): boolean => {
    const { width, height } = element.getBoundingClientRect();
    return (
      width > 0 &&
      height > 0 &&
      element.checkVisibility({ opacityProperty: true, visibilityProperty: true }) &&
      canBeScrolledTo(element)
    );
  };

  const elementsMarked = (marks: readonly string[]): Map<string, Element[]> => {
    const elements = new Map(marks.map((mark): [string, Element[]] => [mark, []]));
    for (const element of document.querySelectorAll(`[${MARK}]`)) {
      elements.get(String(element.getAttribute(MARK)))?.push(element);
    }
    return elements;
  };

  type Outline = { box: Box; px: number };

  const outlineInWindow = ({ left, top, right, bottom }: Box, px: number): Outline => ({
    box: {
      left: Math.max(left, px),
      top: Math.max(top, px),
      right: Math.min(right, innerWidth - px),
      bottom: Math.min(bottom, innerHeight - px),
    },
    px,
  });

  let marked: readonly string[] = [];
  let goneTo: string | undefined;
  let toldShowing: string | undefined;
  let nextMarking = 0;
  const overlays: HTMLElement[] = [];

  const newOverlay = (): HTMLElement => {
    const overlay = document.createElement("spot-mark");
    overlay.style.cssText =
      "all:initial;position:fixed;z-index:2147483646;pointer-events:none;" +
      "outline:solid #3a734a";
    return overlay;
  };

  const drawOver = (outlines: readonly Outline[]) => {
    for (const spare of overlays.splice(outlines.length)) spare.remove();
    for (const [index, { box, px }] of outlines.entries()) {
      const { left, top, right, bottom } = box;
      const overlay = (overlays[index] ??= newOverlay());
      Object.assign(overlay.style, {
        left: `${left}px`,
        top: `${top}px`,
        width: `${right - left}px`,
        height: `${bottom - top}px`,
        outlineWidth: `${px}px`,
      });
      if (!overlay.isConnected) document.documentElement.append(overlay);
    }
  };

  let sought:
    | { element: Element; laterIds: readonly string[]; until: number; restedAt?: string }
    | undefined;

  const distanceToMiddle = (view: Span, span: Span): number => {
    const seen = lengthOf(within(span, view));
    if (seen >= Math.min(lengthOf(span), lengthOf(view))) return 0;
    if (lengthOf(span) >= lengthOf(view)) return span.start - view.start;
    return (span.start + span.end - view.start - view.end) / 2;
  };

  const scrollToMiddle = (element: Element) => {
    const { parts, window } = viewsAround(element);
    let target = element;
    for (const { element: part, scrollsAcross, scrollsDown } of [...parts, window]) {
      const view = part === window.element ? window.box : part.getBoundingClientRect();
      const box = target.getBoundingClientRect();
      const left = scrollsAcross ? distanceToMiddle(across(view), across(box)) : 0;
      const top = scrollsDown ? distanceToMiddle(down(view), down(box)) : 0;
      if (left !== 0 || top !== 0) part.scrollBy({ left, top, behavior: "instant" });
      const isLarger =
        lengthOf(across(box)) > lengthOf(across(view)) ||
        lengthOf(down(box)) > lengthOf(down(view));
      if (isLarger) target = part;
    }
  };

  const goToIdAsALinkDoes = (id: string) => {
    const address = new URL(location.href);
    address.hash = id;
    location.replace(address.href);
  };

  const goToNextId = (element: Element, [id, ...laterIds]: readonly string[]) => {
    sought = undefined;
    if (id === undefined) return;
    const { parts, window } = viewsAround(element);
    const heldStill = [...parts, window].map(({ element: part, scrollsAcross, scrollsDown }) => ({
      part,
      ...(!scrollsAcross && { left: part.scrollLeft }),
      ...(!scrollsDown && { top: part.scrollTop }),
    }));
    const wait = laterIds.length > 0 ? WAIT_BEFORE_THE_NEXT_ID_MS : WAIT_FOR_A_SLIDE_TO_TURN_MS;
    sought = { element, laterIds, until: performance.now() + wait };
    goToIdAsALinkDoes(id);
    for (const { part, ...at } of heldStill) part.scrollTo({ ...at, behavior: "instant" });
  };

  const scrollToSoughtOnceItRests = () => {
    if (sought === undefined) return;
    const { element, laterIds, until, restedAt } = sought;
    const isShown = shows(element);
    if (performance.now() > until) {
      goToNextId(element, isShown ? [] : laterIds);
      return;
    }
    if (!isShown) return;
    const { left, top } = element.getBoundingClientRect();
    const at = `${left} ${top}`;
    if (at !== restedAt) {
      sought.restedAt = at;
      return;
    }
    scrollToMiddle(element);
    sought = undefined;
  };

  const drawMarks = () => {
    const showing = [...elementsMarked(marked)]
      .map(([mark, elements]) => ({ mark, elements: elements.filter(shows) }))
      .filter(({ elements }) => elements.length > 0);
    drawOver(
      showing
        .flatMap(({ mark, elements }) => {
          const px = mark === goneTo ? OUTLINE_GONE_TO_PX : MARK_OUTLINE_PX;
          return elements.map((element) => outlineInWindow(unclippedBoxOf(element), px));
        })
        .filter(({ box: { left, top, right, bottom } }) => right > left && bottom > top),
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
    goneTo = undefined;
    toldShowing = undefined;
    cancelAnimationFrame(nextMarking);
    markEachFrame();
  };

  const hiddenIdsAround = (element: Element): string[] => {
    const ids: string[] = [];
    for (let each: Element | null = element; each; each = each.parentElement) {
      if (each.id !== "" && !shows(each)) ids.push(each.id);
    }
    return ids;
  };

  const reveal = (mark: string) => {
    const elements = elementsMarked(marked).get(mark) ?? [];
    const element = elements.find(shows) ?? elements[0];
    if (element === undefined) return;
    goneTo = mark;
    restoring = undefined;
    sought = undefined;
    if (shows(element)) {
      scrollToMiddle(element);
      return;
    }
    goToNextId(element, hiddenIdsAround(element));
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
