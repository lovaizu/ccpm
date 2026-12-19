import type { ParentProps } from "solid-js";

// Inline, not a tracked .svg file, as .claude/rules/figures.md holds each tracked .svg to the
// README figures' gray style.
const ICON_SVG =
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16">' +
  "<style>rect{fill:#c4185f}circle{fill:#ffffff}" +
  "@media (prefers-color-scheme:dark){rect{fill:#f574aa}circle{fill:#2a0716}}</style>" +
  '<rect width="16" height="16" rx="4"/><circle cx="8" cy="8" r="3.5"/></svg>';

const ICON_HREF = `data:image/svg+xml,${encodeURIComponent(ICON_SVG)}`;

export default function Document(props: ParentProps) {
  return (
    <html lang="en">
      <head>
        <meta charset="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <meta name="referrer" content="no-referrer" />
        <title>spot</title>
        <link rel="icon" type="image/svg+xml" href={ICON_HREF} />
      </head>
      <body class="h-screen bg-canvas font-sans text-body text-ink">{props.children}</body>
    </html>
  );
}
