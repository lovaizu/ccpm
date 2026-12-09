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

export const Sun = () => <Icon drawing={SunNode} />;

export const Moon = () => <Icon drawing={MoonNode} />;

export const Screen = () => <Icon drawing={Monitor} />;

export const Globe = () => <Icon drawing={GlobeNode} />;

export const Plus = () => <Icon drawing={PlusNode} />;

export const Cross = () => <Icon drawing={X} />;

export const ChevronDown = () => <Icon drawing={ChevronDownNode} />;

export const ChevronUp = () => <Icon drawing={ChevronUpNode} />;

export const ArrowUp = () => <Icon drawing={ArrowUpNode} />;

export const ArrowDown = () => <Icon drawing={ArrowDownNode} />;

export const Info = () => <Icon drawing={InfoNode} />;

export const Bulb = () => <Icon drawing={Lightbulb} />;

export const Speech = () => <Icon drawing={MessageSquareWarning} />;

export const Warning = () => <Icon drawing={TriangleAlert} />;

export const Stop = () => <Icon drawing={OctagonAlert} />;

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
