// How the dot of an answer that the user hasn't seen looks: a round spot of pink that pops in once as
// it shows, and simply shows where the user's system asks for less motion.
/** A dot in the spot's pink. */
export default function Dot() {
  return (
    <span
      class="block size-2 shrink-0 rounded-full bg-spot motion-safe:animate-pop"
      aria-hidden="true"
    />
  );
}
