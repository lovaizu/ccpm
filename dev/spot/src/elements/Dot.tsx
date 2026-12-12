// How the dot of an answer that the user hasn't seen looks.
export default function Dot() {
  return (
    <span
      class="block size-2 shrink-0 rounded-full bg-spot motion-safe:animate-pop"
      aria-hidden="true"
    />
  );
}
