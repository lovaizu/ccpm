// The empty header above what shows in a pane that has no header of its own, so that a button over
// the pane's top covers none of it.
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
