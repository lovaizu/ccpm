# Plays before the refactoring

As a maintainer who didn't write spot's code, with a request and the repository, following each
change to the places it takes. Each is a change of the kind that spot's history repeats. Baseline:
2243 unit tests pass with full coverage, and the E2E replay ran.

## 1. Keep one more preference that the page holds, such as the file list hidden (#337)

Places: `contract/preferences.ts` (`FIELDS`, `Preferences`, `PreferencesChange`), `App.tsx` (picks
the fields out of `ready.preferences` one by one), `page/context.ts` (`FromApp.kept`, `Page`),
`layouts/SpotLayout.tsx` (a signal and a send in `makePage`, a second send in `keepAcrossLinks`).

At a loss:
- A field added to `FIELDS` and left out of `PreferencesChange` passes the type check, and the
  server drops the change without a word.
- One value is spelled out in four places of the page. Which of them sends it again after a lost
  link shows only in the layout, below the header's markup.

## 2. Change how the page's commands reach the mod, such as the most that one pull takes

Places: `server/handlers/page.ts`, `server/handlers/mod.ts`, `server/domain/session.ts`,
`contract/commands.ts`.

At a loss:
- The queue of commands lies in `Session`, whose name, contract type, and concept are the header's
  status. `session.take()` and `session.settle()` say nothing of commands or permissions.
- `page.ts` lists the commands that go to a thread a second time, beside the type `ThreadCommand`.

## 3. Change how a permission request of a worker is answered, or tell the server one more thing

Places: `hooks/register.ts`, `contract/mod.ts`, `hooks/infra/serverClient.ts`,
`server/handlers/mod.ts`.

At a loss:
- `register.ts` holds the telling of the server, the works and their workers, the permission
  cards, the page's commands, the header, and the hooks. To change one, I read through all to learn
  which of the shared state it touches.
- The body of each telling is read in `contract/mod.ts` and written in `serverClient.ts`
  (`bodyOf`). I changed the reader and found the writer only as the joined tests failed.

## Also met on the way

- `handlers/mod.ts` imports `Timeouts` from the page's handler, and both define `NO_TIME_LIMIT`.
- The 1 MiB that a file and a diff are shown up to stands in `files.ts` and in `diff.ts`.
- A field added to `LineRange` must be named again in `linesIn`.
