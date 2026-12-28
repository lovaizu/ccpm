# Form

Purposes: spot behaves as it did (design: "spot's behavior, unchanged"); a developer changes one
part without breaking another. Kept: the layers and their direction, each state's holder, every
term, the wire between page, server, and mod, and the build's two outputs.

The form: each job of the mod and of the server's domain has a module named after it, and each
rule that two sides or two lists shared is written once.

## Changes

- `hooks/register.ts` keeps the registration of the hooks alone. Beside it, all Handler:
  `state.ts` (the mod's shared state), `telling.ts` (to the server), `session.ts` (to the main
  loop and the header's status), `works.ts` (works and their workers), `permissions.ts` (workers'
  tool calls and cards), `commands.ts` (the pull and what each command runs).
- `hooks/domain/workers.ts` keeps `Workers`; `Heard` and `Untold` move to `heard.ts` and
  `untold.ts`, as each changes for a reason of its own.
- `server/domain/session.ts` keeps the header's status; `commandQueue.ts` and `permissionWaits.ts`
  take the other two jobs. The server still holds all three.
- `contract/mod.ts` writes each telling's body (`bodyOf`) beside its reader.
- `contract/commands.ts` says which commands go to a thread (`isThreadCommand`).
- `contract/preferences.ts` and `linesIn`: the type check and the schema's own entries catch a
  field that one list lacks.
- Page: `page/panes.ts` holds the pane widths and the hidden file list, with their send and resend.
  `FromApp.kept` hands it the kept preferences whole. Page still holds that state.
- `handlers/answer.ts` holds the wait without a time limit; `domain/limits.ts` the shown size.

## Left

- The page's features, kinds, translations, and views: the plays met no loss there.
- The HTTP paths written on both sides: a slip fails the joined tests at once, and each reads in
  place.
