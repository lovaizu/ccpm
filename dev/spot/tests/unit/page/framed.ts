import { asked, browserSettings, fetchSettings } from "./browser";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import * as v from "valibot";
import { markedHtml, pickerFor } from "../../../../../plugins/spot/server/domain/marks";
import { displayAsInBrowser } from "../displays";
import { toggleNamed } from "./mount";

export const FOLDER = "/html/zyf-nyuFHdv3X25H_IVRB0/";

export function framesInBrowser(top: () => string): void {
  displayAsInBrowser();
  Object.assign(browserSettings, {
    enableIframePageLoading: true,
    enableJavaScriptEvaluation: true,
    suppressInsecureJavaScriptEnvironmentWarning: true,
  });
  Object.assign(fetchSettings, {
    interceptor: {
      async beforeAsyncRequest({ request }: { request: Request }) {
        const path = decodeURIComponent(
          new URL(request.url).pathname.split("/").slice(3).join("/"),
        );
        const source = readFileSync(join(top(), path), "utf-8");
        return new Response(markedHtml(source, pickerFor(source)), {
          headers: { "content-type": "text/html;charset=utf-8" },
        });
      },
    },
  });
}

export function frameIn(page: HTMLElement | undefined) {
  const frame = () => page?.querySelector("iframe") ?? null;
  const frameDocument = (): Document => {
    const shown = frame()?.contentDocument;
    if (shown === null || shown === undefined)
      throw new Error("the page shows no frame's document");
    return shown;
  };
  const point = () => toggleNamed(page, "Point");
  return {
    frame,
    frameDocument,
    point,
    translate: () => toggleNamed(page, "Translate"),
    isPointing: () => point()?.getAttribute("aria-pressed") === "true",
    clickInFrame: (selector: string) =>
      frameDocument().querySelector<HTMLElement>(selector)?.click(),
    postsAsTheFrame(): void {
      const parent = v.parse(v.instance(Window), frame()?.contentWindow?.parent);
      parent.postMessage = (data: unknown) => {
        setTimeout(() =>
          parent.dispatchEvent(
            new MessageEvent("message", { data, source: frame()?.contentWindow }),
          ),
        );
      };
    },
    fromFrame(data: unknown): void {
      frame()?.contentWindow?.parent.postMessage(data, "*");
    },
  };
}

export const addressesAsked = () =>
  asked.map((each) => each.path).filter((path) => /\/api\/(diff|html)/.test(path));
