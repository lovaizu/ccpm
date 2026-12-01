// How a block of code looks on the page, wherever one shows: in the code's face, on a gray of its
// own with small corners, scrolled sideways where a line runs past the block's width.
import type { ParentProps } from "solid-js";

/** Shows `children`, the text of the code, its lines as they are, as a block of code. */
export default function CodeBlock(props: ParentProps) {
  return (
    <pre class="overflow-x-auto rounded-control bg-hover p-2 font-mono text-code">
      <code class="bg-transparent p-0">{props.children}</code>
    </pre>
  );
}
