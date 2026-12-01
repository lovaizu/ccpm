// How a block of code looks on the page, wherever one shows: in the code's face, on a gray of its
// own with small corners, scrolled sideways where a line runs past the block's width, each line as
// wide as the widest, so that a line's mark reaches across what scrolls into view.
import type { ParentProps } from "solid-js";

/**
 * Shows `children`, the text of the code, its lines as they are, or an element of its own for each
 * line, as a block of code.
 */
export default function CodeBlock(props: ParentProps) {
  return (
    <pre class="overflow-x-auto rounded-control bg-hover p-2 font-mono text-code">
      <code class="block w-max min-w-full bg-transparent p-0">{props.children}</code>
    </pre>
  );
}
