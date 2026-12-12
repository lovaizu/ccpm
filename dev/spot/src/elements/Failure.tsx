// How a part of the page that failed says why, in its place.
import type { Accessor } from "solid-js";

export default function Failure(props: { error: Accessor<unknown> }) {
  const message = () => {
    const error = props.error();
    return error instanceof Error ? error.message : String(error);
  };
  return (
    <p class="p-4 text-danger" role="alert">
      {message()}
    </p>
  );
}
