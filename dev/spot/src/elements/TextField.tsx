// How a field for text of many lines looks: it grows with its text, in the page's sans-serif face,
// with a thin edge that turns the spot's pink while it has focus.
import { Textarea } from "@ui-sdk/solid/textarea";
import type { ComponentProps } from "solid-js";

type TextareaProps = ComponentProps<typeof Textarea>;

/**
 * A field of many lines holding `value`, named by `label`, which shows in it while it's empty, and
 * described by the element whose id is `describedBy`, where given. It calls `onValueChange` with
 * each change the user makes and `onKeyDown` with each key pressed in it, and gives its
 * `<textarea>` to `ref` once it's made.
 */
export default function TextField(props: {
  label: string;
  describedBy?: string;
  value: string;
  onValueChange: (value: string) => void;
  onKeyDown: TextareaProps["onKeyDown"];
  ref?: TextareaProps["ref"];
}) {
  return (
    <Textarea
      aria-label={props.label}
      aria-describedby={props.describedBy}
      placeholder={props.label}
      class="w-full font-sans focus-visible:outline-1 focus-visible:outline-offset-0 focus-visible:outline-spot"
      autoResize
      value={props.value}
      onValueChange={(value) => props.onValueChange(value)}
      onKeyDown={props.onKeyDown}
      ref={props.ref}
    />
  );
}
