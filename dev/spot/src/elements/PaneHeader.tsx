// How the header of a pane looks, such as the file's and the lane's beside it: a strip 40px tall
// across the pane's top, over a 1px rule, which sticks there as the pane scrolls, so that the
// headers of panes side by side read as one strip across the page.
import type { JSX } from "@solidjs/web";

/**
 * Shows `children` in a row along the strip, centered in its height, with each other attribute of
 * a `<div>` given, `class` added to the strip's own, such as its background and the room at its
 * sides.
 */
export default function PaneHeader(props: JSX.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      {...props}
      class={["sticky top-0 z-20 flex h-10 items-center border-b border-rule", props.class]}
    />
  );
}
