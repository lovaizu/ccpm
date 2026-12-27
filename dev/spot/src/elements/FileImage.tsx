// How a file of the repository that's an image shows.
import {
  type Accessor,
  createMemo,
  createSignal,
  Errored,
  Loading,
  onCleanup,
  Show,
  untrack,
} from "solid-js";
import { Unshown, useWords } from "../i18n/words";
import { whyOf } from "./Failure";
import UnshownImage from "./UnshownImage";

export type ReadImage = (path: Accessor<string>) => Accessor<Blob>;

type Attributes = {
  alt: string;
  title: string | undefined;
  width?: string | undefined;
  height?: string | undefined;
};

function Shown(props: Attributes & { blob: Accessor<Blob> }) {
  const t = useWords();
  // The address is let go only once another takes its place or the image leaves the page, so that
  // the image stays on the page while it's read again.
  const source = createMemo(() => {
    const address = URL.createObjectURL(props.blob());
    onCleanup(() => URL.revokeObjectURL(address));
    return address;
  });
  const [unreadable, setUnreadable] = createSignal<string>();
  return (
    <Show
      when={source() !== unreadable()}
      fallback={<UnshownImage alt={props.alt} why={t("image.unreadable")} />}
    >
      <img
        class="inline max-w-full"
        src={source()}
        alt={props.alt}
        title={props.title}
        width={props.width}
        height={props.height}
        onError={() => setUnreadable(source())}
      />
    </Show>
  );
}

export default function FileImage(props: Attributes & { path: string; read: ReadImage }) {
  const useRead = untrack(() => props.read);
  const blob = useRead(() => props.path);
  return (
    <Errored
      fallback={(error) => (
        <UnshownImage
          alt={props.alt}
          why={(() => {
            const now = error();
            // An address with no token, whose notice stays in the language it came in.
            return now instanceof Unshown ? now.why() : whyOf(now);
          })()}
        />
      )}
    >
      <Loading>
        <Shown
          blob={blob}
          alt={props.alt}
          title={props.title}
          width={props.width}
          height={props.height}
        />
      </Loading>
    </Errored>
  );
}
