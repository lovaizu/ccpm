design.md was written on spot's code before #314's last changes, #256, #297, and #331 reached main. This branch now holds all four (merge e777f2d33), and dev/spot/architecture.md follows them. So whoever builds tasks 003 to 005 by design.md meets files that it doesn't place, and passages that speak of these works as still to come.

Bring it in step with the code as it stands. What changed since design.md was last checked against the code: `git diff d878f0233 1bdf05351 -- dev/spot plugins/spot ':!plugins/spot/dist'`. Among what it meets:

- src/state/ gained untranslatedProse.ts, so it now holds 22 files, and each needs its place; what passageReply.ts, passages.ts, proseInPlace.ts, translations.ts, and preferences.ts export has changed.
- src/layouts/FilesBeside.tsx, src/elements/BelowHeader.tsx, src/features/sheet/linesSeen.ts and wrappedProse.ts, and src/features/kinds/json/lineRule.ts are new, and samePaths.ts and words.ts of json are gone.
- Whether the file list is hidden is kept in Preferences and held by Page, beside the widths (architecture, State).
- #256's `seen` and #331's refusal are in the code, so the table "What other work brings" now tells where existing code goes, or says less.
- The layout tests: the check with the file list hidden no longer waits for #297's button.
- The page asks once more by itself for what a translation's reply left out (architecture, Translation). Say what of this the interfaces, the test cases, and the step that has a failed translation asked for again need.
- The counts and the list of what the tests waste, where the tests changed. The measures of time may stay as they were taken, with their date.

Leave the layers, the holders of each state, the places of the modules, and the order of the tasks as they are.
