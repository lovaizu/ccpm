// The HTML document that the page is drawn in, prerendered into dist/index.html.
import type { ParentProps } from "solid-js";

export default function Document(props: ParentProps) {
  return (
    <html lang="en">
      <head>
        <meta charset="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <meta name="referrer" content="no-referrer" />
        <title>spot</title>
      </head>
      <body class="h-screen bg-canvas font-sans text-body text-ink">{props.children}</body>
    </html>
  );
}
