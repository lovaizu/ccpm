// How the header of a pane looks, such as the file's and the lane's beside it: a strip 40px tall
// across the pane's top, over a 1px rule, which sticks there as the pane scrolls, so that the
// headers of panes side by side read as one strip across the page.
import type { JSX } from "@solidjs/web";
import { omit } from "solid-js";

// The strip's height, which the room it gives up as it lies over what follows matches.
const HEIGHT = "2.5rem";

/**
 * Shows `children` in a row along the strip, centered in its height, with each other attribute of
 * a `<div>` given, `class` added to the strip's own, such as its background and the room at its
 * sides. Where `overlay` is true, the strip takes no room, lying over the top of what follows it,
 * so what follows keeps its place as if the strip weren't there.
 */
export default function PaneHeader(
  props: JSX.HTMLAttributes<HTMLDivElement> & { overlay?: boolean },
) {
  const rest = omit(props, "overlay", "class");
  return (
    <div
      {...rest}
      class={["sticky top-0 z-20 flex items-center border-b border-rule", props.class]}
      style={{ height: HEIGHT, "margin-bottom": props.overlay === true ? `-${HEIGHT}` : undefined }}
    />
  );
}
