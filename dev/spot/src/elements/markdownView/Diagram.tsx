import type { MermaidConfig } from "mermaid";
import { createDeferred, createSignal, onSettled, Show } from "solid-js";
import { useWords } from "../../i18n/words";
import CodeBlock from "../CodeBlock";
import { whyOf } from "../Failure";
import { schemeChanges } from "./schemes";

let mermaid: Promise<typeof import("mermaid").default> | undefined;
function mermaidOf() {
  mermaid ??= import("mermaid").then((module) => module.default);
  return mermaid;
}

let drawn = 0;
const SHADOWLESS_LOOK = "classic";

function rgbColorOf(host: HTMLElement, name: string): string {
  const probe = document.createElement("span");
  probe.style.color = `var(--color-${name})`;
  host.append(probe);
  const color = getComputedStyle(probe).color;
  probe.remove();
  return color;
}

function lightness(color: string): number {
  return (color.match(/\d+(?:\.\d+)?/g) ?? []).slice(0, 3).reduce((sum, part) => sum + +part, 0);
}

function configOf(host: HTMLElement): MermaidConfig {
  const color = (name: string) => rgbColorOf(host, name);
  const ink = color("ink");
  const sheet = color("sheet");
  const font = getComputedStyle(host).fontFamily;
  return {
    startOnLoad: false,
    securityLevel: "strict",
    suppressErrorRendering: true,
    theme: "base",
    look: SHADOWLESS_LOOK,
    fontFamily: font,
    themeVariables: {
      darkMode: lightness(ink) > lightness(sheet),
      background: sheet,
      fontFamily: font,
      primaryColor: color("raised"),
      primaryTextColor: ink,
      primaryBorderColor: color("input"),
      secondaryColor: color("bubble"),
      secondaryTextColor: ink,
      secondaryBorderColor: color("input"),
      tertiaryColor: color("hover"),
      tertiaryTextColor: ink,
      tertiaryBorderColor: color("rule"),
      lineColor: color("ink-muted"),
      edgeLabelBackground: sheet,
      textColor: ink,
      noteBkgColor: color("mark"),
      noteTextColor: ink,
      noteBorderColor: color("input"),
      nodeShadow: false,
      dropShadow: "none",
    },
  };
}

type Drawn = { image: string; width: string | undefined } | { why: string };

async function drawnOf(host: HTMLElement, source: string): Promise<Drawn> {
  try {
    const config = configOf(host);
    const drawer = await mermaidOf();
    drawer.initialize(config);
    drawn += 1;
    const { svg } = await drawer.render(`spot-diagram-${drawn}`, source);
    return {
      image: `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`,
      width: /max-width:\s*([\d.]+px)/.exec(svg)?.[1],
    };
  } catch (error) {
    return { why: whyOf(error) };
  }
}

export default function Diagram(props: { source: string; label: string }) {
  const t = useWords();
  let element: HTMLDivElement | undefined;
  const [host, setHost] = createSignal<HTMLDivElement>();
  onSettled(() => {
    setHost(element);
  });
  const shown = createDeferred(
    () => {
      const at = host();
      const source = props.source;
      schemeChanges();
      return at === undefined ? undefined : drawnOf(at, source);
    },
    { loadingValue: undefined },
  );
  const why = () => {
    const now = shown();
    return now !== undefined && "why" in now ? now.why : undefined;
  };
  const image = () => {
    const now = shown();
    return now !== undefined && "image" in now ? now : undefined;
  };
  return (
    <div ref={(each) => (element = each)}>
      <Show when={image()}>
        {(drawing) => (
          <img
            class="max-w-full"
            style={{ width: drawing().width }}
            src={drawing().image}
            alt={props.label}
          />
        )}
      </Show>
      <Show when={why()}>
        {(reason) => (
          <div class="flex flex-col gap-1">
            <p class="text-danger">{t("file.diagramFailed")}</p>
            <pre class="overflow-x-auto font-mono text-code text-danger">{reason()}</pre>
            <CodeBlock>{props.source}</CodeBlock>
          </div>
        )}
      </Show>
    </div>
  );
}
