// How the page's icons look: Lucide's, drawn in lines of the text's color on a grid of 24, shown
// 16px square, as GitHub's are, and hidden from screen readers, as the control that holds one names
// it. Each icon is Lucide's own drawing, the shapes that its framework-free package gives, so the
// page carries only the icons it shows.
import type { JSX } from "@solidjs/web";
import { dynamic } from "@solidjs/web";
import { For } from "solid-js";
import {
  ArrowDown as ArrowDownNode,
  ArrowUp as ArrowUpNode,
  ChevronDown as ChevronDownNode,
  ChevronUp as ChevronUpNode,
  GitBranch,
  GitMerge,
  GitPullRequest,
  GitPullRequestClosed,
  Globe as GlobeNode,
  Info as InfoNode,
  Lightbulb,
  MessageSquareWarning,
  Monitor,
  Moon as MoonNode,
  OctagonAlert,
  Plus as PlusNode,
  Sun as SunNode,
  TriangleAlert,
  X,
} from "lucide";

// A drawing of Lucide's: each shape, by its SVG tag, with its attributes.
type Drawing = [tag: string, attributes: Record<string, string | number | undefined>][];

// The icon of `drawing`, in `class` where given, as the text's color otherwise.
function Icon(props: { drawing: Drawing; class?: string }): JSX.Element {
  return (
    <svg
      class={["size-4 shrink-0", props.class]}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      stroke-width="2"
      stroke-linecap="round"
      stroke-linejoin="round"
      aria-hidden="true"
    >
      <For each={props.drawing}>
        {(shape) => {
          const Shape = dynamic(() => shape[0]);
          return <Shape {...shape[1]} />;
        }}
      </For>
    </svg>
  );
}

/** A sun: a disc and its rays. */
export const Sun = () => <Icon drawing={SunNode} />;

/** A crescent moon. */
export const Moon = () => <Icon drawing={MoonNode} />;

/** A screen on its stand, as the page follows the system. */
export const Screen = () => <Icon drawing={Monitor} />;

/** A globe, as the page speaks one language of the world's. */
export const Globe = () => <Icon drawing={GlobeNode} />;

/** A plus, as something is added. */
export const Plus = () => <Icon drawing={PlusNode} />;

/** An x, as something closes. */
export const Cross = () => <Icon drawing={X} />;

/** A chevron pointing down, as something folded opens under it. */
export const ChevronDown = () => <Icon drawing={ChevronDownNode} />;

/** A chevron pointing up, as something folds away. */
export const ChevronUp = () => <Icon drawing={ChevronUpNode} />;

/** An arrow pointing up, as something lies above. */
export const ArrowUp = () => <Icon drawing={ArrowUpNode} />;

/** An arrow pointing down, as something lies below. */
export const ArrowDown = () => <Icon drawing={ArrowDownNode} />;

/** A circle with an i, as an alert gives a note. */
export const Info = () => <Icon drawing={InfoNode} />;

/** A light bulb, as an alert gives a tip. */
export const Bulb = () => <Icon drawing={Lightbulb} />;

/** A speech bubble with an exclamation mark, as an alert says what's important. */
export const Speech = () => <Icon drawing={MessageSquareWarning} />;

/** A triangle with an exclamation mark, as an alert warns. */
export const Warning = () => <Icon drawing={TriangleAlert} />;

/** An octagon with an exclamation mark, as an alert cautions. */
export const Stop = () => <Icon drawing={OctagonAlert} />;

/** A branch of git, as the header shows the one checked out. */
export const Branch = () => <Icon drawing={GitBranch} />;

/**
 * A pull request in the color of its state, as GitHub shows it: open, a pull request in green;
 * merged, a merge in purple; closed, a closed pull request in red.
 */
export function PullRequest(props: { state: "open" | "merged" | "closed" }) {
  const look = () =>
    ({
      open: { drawing: GitPullRequest, class: "text-tip" },
      merged: { drawing: GitMerge, class: "text-important" },
      closed: { drawing: GitPullRequestClosed, class: "text-danger" },
    })[props.state];
  return <Icon drawing={look().drawing} class={look().class} />;
}
