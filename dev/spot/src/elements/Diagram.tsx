// How a Mermaid diagram shows, drawn by Mermaid in the page's colors of the scheme in use.
import type { MermaidConfig } from "mermaid";
import { createDeferred, createSignal, onSettled, Show } from "solid-js";
import { useWords } from "../i18n/words";
import CodeBlock from "./CodeBlock";
import { whyOf } from "./Failure";
import { schemeChanges } from "./schemes";

// Mermaid, fetched only once a diagram shows, as it's larger than the rest of the page.
let mermaid: Promise<typeof import("mermaid").default> | undefined;
function mermaidOf() {
  mermaid ??= import("mermaid").then((module) => module.default);
  return mermaid;
}

// Each diagram drawn takes an id of its own, which Mermaid draws it under.
let drawn = 0;

// As `rgb()`, which Mermaid reads where it can't read a token's `light-dark()`.
function colorOf(host: HTMLElement, name: string): string {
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

// The page's colors, in the roles that dev/spot/DESIGN.md gives them.
function configOf(host: HTMLElement): MermaidConfig {
  const color = (name: string) => colorOf(host, name);
  const ink = color("ink");
  const sheet = color("sheet");
  const font = getComputedStyle(host).fontFamily;
  return {
    startOnLoad: false,
    securityLevel: "strict",
    // Mermaid would leave its own drawing of the error at the end of the page, under spot's.
    suppressErrorRendering: true,
    theme: "base",
    // Mermaid's classic look, in place of the neo look it takes by default, whose shapes cast a
    // shadow.
    look: "classic",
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
    // As an image, nothing of the diagram runs or styles the page. Mermaid gives the diagram's own
    // width as the most it takes, which an image would stretch past to the width of the file.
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
  // Once on the page, as the page's colors that Mermaid takes are read from where it lies.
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
            {/* Mermaid's reason points at the place in the source by a line under it, which lines
                up in the code's face alone. */}
            <p class="text-danger">{t("file.diagramFailed")}</p>
            <pre class="overflow-x-auto font-mono text-code text-danger">{reason()}</pre>
            <CodeBlock>{props.source}</CodeBlock>
          </div>
        )}
      </Show>
    </div>
  );
}
