import type { ParentProps } from "solid-js";
import PaneHeader from "./PaneHeader";

export default function BelowHeader(props: ParentProps) {
  return (
    <>
      <PaneHeader />
      {props.children}
    </>
  );
}
