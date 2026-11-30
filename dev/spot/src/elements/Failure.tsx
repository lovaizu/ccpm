// How a part of the page that failed says why, in its place.
import type { Accessor } from "solid-js";

/** Shows the message of `error`, as an `<Errored>` boundary's fallback gives it. */
export default function Failure(props: { error: Accessor<unknown> }) {
  const message = () => {
    const error = props.error();
    return error instanceof Error ? error.message : String(error);
  };
  return (
    <p class="p-4 text-sm text-red-700 dark:text-red-400" role="alert">
      {message()}
    </p>
  );
}
