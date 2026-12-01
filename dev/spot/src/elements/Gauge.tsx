// How a measure against a known whole looks: a thin bar in the grays, filled up to the measure, with
// the measure as text beside it, all in `warn` once `isHigh` says it's high, as UI SDK's meter does.
import { Meter, MeterIndicator, MeterTrack, MeterValue } from "@ui-sdk/solid/meter";

/**
 * Shows `value` of `max` as a bar, with `text` beside it, named by `label` to screen readers, who
 * hear `spoken` as its value, and `hint` shown while the pointer rests on it. The bar and the text
 * take `warn` where `isHigh` is true.
 */
export default function Gauge(props: {
  label: string;
  value: number;
  max: number;
  text: string;
  spoken: string;
  hint: string;
  isHigh: boolean;
}) {
  return (
    <Meter
      aria-label={props.label}
      title={props.hint}
      value={props.value}
      max={props.max}
      format={() => props.text}
      getValueLabel={() => props.spoken}
      class="flex w-auto min-w-0 items-center gap-2"
    >
      <MeterTrack class="h-1 w-24 rounded-full bg-hover">
        <MeterIndicator class={["rounded-full", props.isHigh ? "bg-warn" : "bg-ink-muted"]} />
      </MeterTrack>
      {/* The text takes its color itself, as UI SDK colors it in the muted gray. */}
      <MeterValue
        class={[
          "text-small tabular-nums",
          props.isHigh ? "font-semibold text-warn" : "text-ink-muted",
        ]}
      />
    </Meter>
  );
}
