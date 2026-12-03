// How an image of the repository shows in a rendered Markdown file: fetched from spot's server with
// the page's token and shown as GitHub shows it, at most as wide as the file, read again on each
// change to its file, or, where it can't be shown, as its alt text with why.
import { createEffect, createSignal, onCleanup, Show } from "solid-js";
import UnshownImage from "../../elements/UnshownImage";
import { t } from "../../i18n/language";
import { changesOf, imageOf, Unshown } from "../../state/files";

// What shows in the image's place: the address of the image made from what came, or why it can't
// show, in the language in use.
type Shown = { source: string } | { why: () => string };

/**
 * Shows the image at `path`, from the repository's top, named `alt` to screen readers and `title`
 * on hover, at the `width` and `height` that the text gives, where it gives them, read again as the
 * server tells a change to it, and nothing until it comes. Where it
 * can't be shown, as for no such file, a file outside the repository or of another kind, a file
 * that isn't a readable image, or a server out of reach, shows `alt` with why.
 */
export default function FileImage(props: {
  path: string;
  alt: string;
  title: string | undefined;
  width?: string | undefined;
  height?: string | undefined;
}) {
  const [shown, setShown] = createSignal<Shown | undefined>();
  // The address made for the image shown, which holds it in memory until it's let go, once another
  // takes its place or the image leaves the page. It stays until then, so the image stays on the
  // page while it's read again.
  let held: string | undefined;
  const show = (now: Shown) => {
    if (held !== undefined) URL.revokeObjectURL(held);
    held = "source" in now ? now.source : undefined;
    setShown(now);
  };
  onCleanup(() => {
    if (held !== undefined) URL.revokeObjectURL(held);
  });
  createEffect(
    () => ({ path: props.path, changes: changesOf(props.path) }),
    ({ path }) => {
      let current = true;
      imageOf(path).then(
        (image) => {
          if (current) show({ source: URL.createObjectURL(image) });
        },
        (error: unknown) => {
          if (!current) return;
          if (error instanceof Unshown) show({ why: error.why });
          // An address with no token, whose notice stays in the language it came in.
          else show({ why: () => (error instanceof Error ? error.message : String(error)) });
        },
      );
      // The image may change again before it comes, which then comes too late to show.
      return () => {
        current = false;
      };
    },
  );
  const source = () => {
    const now = shown();
    return now !== undefined && "source" in now ? now.source : undefined;
  };
  const why = () => {
    const now = shown();
    return now !== undefined && "why" in now ? now.why : undefined;
  };
  return (
    <>
      <Show when={source()}>
        {(image) => (
          <img
            class="inline max-w-full"
            src={image()}
            alt={props.alt}
            title={props.title}
            width={props.width}
            height={props.height}
            onError={() => show({ why: () => t("image.unreadable") })}
          />
        )}
      </Show>
      <Show when={why()}>{(reason) => <UnshownImage alt={props.alt} why={reason()()} />}</Show>
    </>
  );
}
