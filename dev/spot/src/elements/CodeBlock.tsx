import type { ParentProps } from "solid-js";

export default function CodeBlock(props: ParentProps) {
  return (
    <pre class="overflow-x-auto rounded-control bg-hover p-2 font-mono text-code">
      <code class="block w-max min-w-full bg-transparent p-0">{props.children}</code>
    </pre>
  );
}
