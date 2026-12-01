// How a Mermaid diagram shows: drawn by Mermaid in the page's colors of the scheme in use, and drawn
// again as the scheme changes, or, where Mermaid can't draw it, as its source under Mermaid's reason.
import type { MermaidConfig } from "mermaid";
import { createEffect, createSignal, onSettled, Show } from "solid-js";

// Mermaid, fetched only once a diagram shows, as it's larger than the rest of the page.
let mermaid: Promise<typeof import("mermaid").default> | undefined;
function mermaidOf() {
  mermaid ??= import("mermaid").then((module) => module.default);
  return mermaid;
}

// Each diagram drawn takes an id of its own, which Mermaid draws it under.
let drawn = 0;

// The color that the token `name` of src/App.css takes in the scheme in use, as `rgb()`, which
// Mermaid reads where it can't read a token's `light-dark()`.
function colorOf(host: HTMLElement, name: string): string {
  const probe = document.createElement("span");
  probe.style.color = `var(--color-${name})`;
  host.append(probe);
  const color = getComputedStyle(probe).color;
  probe.remove();
  return color;
}

// How light a color in `rgb()` is, from 0 to 765.
function lightness(color: string): number {
  return (color.match(/\d+(?:\.\d+)?/g) ?? []).slice(0, 3).reduce((sum, part) => sum + +part, 0);
}

// Mermaid's settings in the page's colors, as dev/spot/DESIGN.md gives each its role: the shapes
// on `raised` within an edge of `input`, casting no shadow, the lines in `ink-muted`, a line's label
// on the `sheet` it crosses, notes on the `mark`, and the text in `ink`, in the chrome's face.
function configOf(host: HTMLElement): MermaidConfig {
  const color = (name: string) => colorOf(host, name);
  const ink = color("ink");
  const sheet = color("sheet");
  return {
    startOnLoad: false,
    securityLevel: "strict",
    // Mermaid would leave its own drawing of the error at the end of the page, under spot's.
    suppressErrorRendering: true,
    theme: "base",
    // Mermaid's classic look, in place of the neo look it takes by default, whose shapes cast a
    // shadow.
    look: "classic",
    fontFamily: getComputedStyle(host).fontFamily,
    themeVariables: {
      darkMode: lightness(ink) > lightness(sheet),
      background: sheet,
      fontFamily: getComputedStyle(host).fontFamily,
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

// A count of each change to the scheme in use: the one that the page puts on `<html>`, by which
// src/App.css picks each token's value, or the system's, which the page follows until the user
// picks one.
const [schemes, setSchemes] = createSignal(0);
let watching = false;
function watchSchemes(): void {
  if (watching) return;
  watching = true;
  const changed = () => setSchemes((count) => count + 1);
  new MutationObserver(changed).observe(document.documentElement, {
    attributeFilter: ["data-color-scheme"],
  });
  matchMedia("(prefers-color-scheme: dark)").addEventListener("change", changed);
}

/**
 * Shows `source`, the text of a Mermaid diagram, drawn as Mermaid draws it, as an image, in the
 * page's colors of the scheme in use, drawn again as the scheme or `source` changes, and shows
 * nothing until it's drawn. Where Mermaid can't draw it, such as a diagram with a mistake in it or
 * Mermaid not loading from the server, shows `source` as code, under a line that says why. The
 * image is named `label` to screen readers.
 */
export default function Diagram(props: { source: string; label: string }) {
  let host: HTMLDivElement | undefined;
  const [shown, setShown] = createSignal<
    { image: string; width: string | undefined } | { why: string } | undefined
  >();
  onSettled(watchSchemes);
  createEffect(
    () => ({ source: props.source, scheme: schemes() }),
    ({ source }) => {
      let current = true;
      const draw = async () => {
        if (host === undefined) return;
        const config = configOf(host);
        const drawer = await mermaidOf();
        drawer.initialize(config);
        drawn += 1;
        const { svg } = await drawer.render(`spot-diagram-${drawn}`, source);
        return svg;
      };
      draw().then(
        (svg) => {
          // As an image, nothing of the diagram runs or styles the page. Mermaid gives the diagram's
          // own width as the most it takes, which an image would stretch past to the width of the
          // file.
          if (current && svg !== undefined)
            setShown({
              image: `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`,
              width: /max-width:\s*([\d.]+px)/.exec(svg)?.[1],
            });
        },
        (error: unknown) => {
          if (current) setShown({ why: error instanceof Error ? error.message : String(error) });
        },
      );
      // The source or the scheme may change again before the diagram comes, which then comes too
      // late to show.
      return () => {
        current = false;
      };
    },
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
    <div ref={(element) => (host = element)}>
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
            <p class="text-danger">Mermaid can't draw this diagram:</p>
            <pre class="overflow-x-auto font-mono text-code text-danger">{reason()}</pre>
            <pre class="overflow-x-auto rounded-control bg-hover p-2 font-mono text-code">
              <code class="bg-transparent p-0">{props.source}</code>
            </pre>
          </div>
        )}
      </Show>
    </div>
  );
}
