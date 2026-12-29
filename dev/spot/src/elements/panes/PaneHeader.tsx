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
