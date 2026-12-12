// How a part of the page that failed says why, in its place.
import type { Accessor } from "solid-js";

export function whyOf(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

export default function Failure(props: { error: Accessor<unknown> }) {
  return (
    <p class="p-4 text-danger" role="alert">
      {whyOf(props.error())}
    </p>
  );
}
