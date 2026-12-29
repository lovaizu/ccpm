# Design: the joined HTML view, walked through

## Purposes

- The user goes through every change, on a slide that doesn't show and in a change that shows nowhere
  too, checks each, and comments on it with the right lines (this task).
- The page's words are true: a change that's called hidden can be brought on screen (the header).
- The E2E case holds the user's walk on the real server and page; the unit tests hold what counts as
  changed (the steering's design).

## What the trial found

Walked in Chromium on tidy's slides and reveal.js's demo.html (75c0be8^ to 2f76a34): the header's
controls, Point and selection on a gone-to change, Source and back, a comment on a change that shows
only in Source, an edit while open, Japanese, dark, and a narrow window hold. One fault: a `<br>`
added in a slide's title counts as a change of its own on the page, which no mark can show, so the
header says "Hidden now" of what the user is looking at.

## Form

- `htmlChanges.ts`: an element that never has a box of its own (`br`, `wbr`, `source`, `track`,
  `option`, `optgroup`) takes its holder's mark. It shows by what it does to its holder, so the
  holder is what the user sees changed; a holder already marked stays one change. Nothing else of
  the picker, the header, or the messages changes.
- E2E case `pr-diff-html`: the walk replaces the keyboard turn to the last slide with the header's
  control, then adds Point and a comment on the gone-to commands (lines on the new side; it waits
  behind the first), reads the header's count of what shows only in Source, and turns to Source by
  that button, where the style's line shows and each thread lies beside its lines. The replaced
  "show its source" by the view switch is covered by the other diffs' cases.
- Its `case.ts` entry, pilot records, and paragraph in the E2E README follow; `dist/` is rebuilt.
- Left as they are: the view's loss of the slide after Source and back, as the list of all files does
  the same; a deck with no ids, as the steering accepts it.
