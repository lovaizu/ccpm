// How a field for text of many lines looks.
import { Textarea } from "@ui-sdk/solid/textarea";
import type { ComponentProps } from "solid-js";

type TextareaProps = ComponentProps<typeof Textarea>;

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
      class="w-full rounded-control font-sans focus-visible:outline-none"
      autoResize
      value={props.value}
      onValueChange={(value) => props.onValueChange(value)}
      onKeyDown={props.onKeyDown}
      ref={props.ref}
    />
  );
}
