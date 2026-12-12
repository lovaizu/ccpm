// How the header of a pane looks, such as the file's and the lane's beside it. It sticks to the
// pane's top, so that the headers of panes side by side read as one strip across the page.
import type { JSX } from "@solidjs/web";
import { omit } from "solid-js";

const HEIGHT = "2.5rem";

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
