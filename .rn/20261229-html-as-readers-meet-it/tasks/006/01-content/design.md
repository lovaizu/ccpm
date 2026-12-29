# Design

## Purposes of what's touched

- kinds/html: the frame shows the file as it is, at work, in both views; Point, pick, Translate, and
  reload stay as they are.
- The file's header names the file and holds what acts on it.
- New: in the pull request's view, the reader goes to each change, also one not drawn, and doesn't
  miss those that no element shows.

## Form

- htmlChanges.ts keeps what changed (`marks`, `unshown`) and adds `placeOfMark(source, mark)`: the
  nearest heading of the source, else the mark's line. The nearest holder of the element that has a
  heading decides: its last heading at or before the element, else its first.
- FileHtml.tsx only passes messages: it sends `reveal` for each new `sought` object, and hands up
  `showing`, unset at each load.
- kind.tsx, diff only: a slim bar of the header's kind, right below the file's header and above the
  frame. Inside the header's own row, at 1280 wide with the lane, these controls left the file's
  path no width and cut the words to nothing (seen on the built page), and that row can't wrap.
  - one button with the count of all changes, or "n of m on the page" once one is gone to, which
    goes to the next marked one in the file's order and wraps;
  - a button that counts those no element shows and turns to Source;
  - the place of the change gone to, only while the picker doesn't list its mark as showing, so the
    words leave once the user turns to it. The heading takes its translation where one came.
  - With nothing marked, the Source button alone tells the count. With no change, "0 changes".
    A file the pull request adds (no sides) gets no bar.
  - The change gone to is forgotten when the new source changes or the view leaves Rendered.
- words.ts holds the words in English and Japanese.

## Left as they are

picker.ts, its contract, the sheet, DiffView.tsx, routes/index.tsx: a diff's kind already gets
`htmlAddress`, `hearChanges`, and `onRendered`.
