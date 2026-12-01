// How the page's icons look: drawn in lines of the text's color on a grid of 24, shown 16px square,
// as GitHub's are, and hidden from screen readers, as the control that holds one names it.
import type { JSX } from "@solidjs/web";

function Icon(props: { children: JSX.Element }) {
  return (
    <svg
      class="size-4"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      stroke-width="2"
      stroke-linecap="round"
      stroke-linejoin="round"
      aria-hidden="true"
    >
      {props.children}
    </svg>
  );
}

/** A sun: a disc and its rays. */
export function Sun() {
  return (
    <Icon>
      <circle cx="12" cy="12" r="4" />
      <path d="M12 2v2M12 20v2M2 12h2M20 12h2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
    </Icon>
  );
}

/** A crescent moon. */
export function Moon() {
  return (
    <Icon>
      <path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z" />
    </Icon>
  );
}

/** A screen on its stand, as the page follows the system. */
export function Screen() {
  return (
    <Icon>
      <rect x="3" y="4" width="18" height="12" rx="2" />
      <path d="M8 20h8M12 16v4" />
    </Icon>
  );
}

/** A globe, its meridian and its equator, as the page speaks one language of the world's. */
export function Globe() {
  return (
    <Icon>
      <circle cx="12" cy="12" r="9" />
      <path d="M3 12h18M12 3c-3 3.2-3 14.8 0 18M12 3c3 3.2 3 14.8 0 18" />
    </Icon>
  );
}

/** A plus, as something is added. */
export function Plus() {
  return (
    <Icon>
      <path d="M12 5v14M5 12h14" />
    </Icon>
  );
}

/** An x, as something closes. */
export function Cross() {
  return (
    <Icon>
      <path d="M18 6 6 18M6 6l12 12" />
    </Icon>
  );
}

/** A chevron pointing down, as something folded opens under it. */
export function ChevronDown() {
  return (
    <Icon>
      <path d="m6 9 6 6 6-6" />
    </Icon>
  );
}

/** A chevron pointing up, as something folds away. */
export function ChevronUp() {
  return (
    <Icon>
      <path d="m18 15-6-6-6 6" />
    </Icon>
  );
}

/** An arrow pointing up, as something lies above. */
export function ArrowUp() {
  return (
    <Icon>
      <path d="M12 19V5M5 12l7-7 7 7" />
    </Icon>
  );
}

/** An arrow pointing down, as something lies below. */
export function ArrowDown() {
  return (
    <Icon>
      <path d="M12 5v14M19 12l-7 7-7-7" />
    </Icon>
  );
}

/** A circle with an i, as an alert gives a note. */
export function Info() {
  return (
    <Icon>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 16v-5M12 8h.01" />
    </Icon>
  );
}

/** A light bulb, as an alert gives a tip. */
export function Bulb() {
  return (
    <Icon>
      <path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-3.5 10.9c.6.5 1 1.2 1 2.1h5c0-.9.4-1.6 1-2.1A6 6 0 0 0 12 3z" />
    </Icon>
  );
}

/** A speech bubble with an exclamation mark, as an alert says what's important. */
export function Speech() {
  return (
    <Icon>
      <path d="M4 5h16v11H9l-5 4z" />
      <path d="M12 8v3M12 13.5h.01" />
    </Icon>
  );
}

/** A triangle with an exclamation mark, as an alert warns. */
export function Warning() {
  return (
    <Icon>
      <path d="M12 3 2 20h20z" />
      <path d="M12 10v4M12 17h.01" />
    </Icon>
  );
}

/** An octagon with an exclamation mark, as an alert cautions. */
export function Stop() {
  return (
    <Icon>
      <path d="M8 3h8l5 5v8l-5 5H8l-5-5V8z" />
      <path d="M12 8v4M12 15.5h.01" />
    </Icon>
  );
}
