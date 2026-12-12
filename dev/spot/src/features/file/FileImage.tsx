// How an image of the repository shows in a rendered Markdown file, as GitHub shows it.
import { createDeferred, createSignal, onCleanup, Show } from "solid-js";
import { whyOf } from "../../elements/Failure";
import UnshownImage from "../../elements/UnshownImage";
import { t } from "../../i18n/language";
import { imageOf, useRefreshOnChange, Unshown } from "../../state/files";

type Shown = { source: string } | { why: () => string };

async function shownOf(path: string): Promise<Shown> {
  // The address made for the image, which holds it in memory until it's let go, once another takes
  // its place or the image leaves the page, so the image stays on the page while it's read again.
  // The letting go is set before the first await, as only there the computation that runs this owns
  // it.
  let source: string | undefined;
  onCleanup(() => {
    if (source !== undefined) URL.revokeObjectURL(source);
  });
  try {
    source = URL.createObjectURL(await imageOf(path));
    return { source };
  } catch (error) {
    if (error instanceof Unshown) return { why: error.why };
    // An address with no token, whose notice stays in the language it came in.
    return { why: () => whyOf(error) };
  }
}

export default function FileImage(props: {
  path: string;
  alt: string;
  title: string | undefined;
  width?: string | undefined;
  height?: string | undefined;
}) {
  const shown = createDeferred(() => shownOf(props.path), { loadingValue: undefined });
  useRefreshOnChange(shown, () => props.path);
  const [unreadable, setUnreadable] = createSignal<string>();
  const source = () => {
    const now = shown();
    return now !== undefined && "source" in now ? now.source : undefined;
  };
  const why = () => {
    const now = shown();
    if (now !== undefined && "why" in now) return now.why;
    return source() !== undefined && source() === unreadable()
      ? () => t("image.unreadable")
      : undefined;
  };
  return (
    <>
      <Show when={source() !== unreadable() && source()}>
        {(image) => (
          <img
            class="inline max-w-full"
            src={image()}
            alt={props.alt}
            title={props.title}
            width={props.width}
            height={props.height}
            onError={() => setUnreadable(image())}
          />
        )}
      </Show>
      <Show when={why()}>{(reason) => <UnshownImage alt={props.alt} why={reason()()} />}</Show>
    </>
  );
}
