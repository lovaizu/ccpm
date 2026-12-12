// How a measure against a known whole looks, as UI SDK's meter does.
import { Meter, MeterIndicator, MeterTrack, MeterValue } from "@ui-sdk/solid/meter";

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
