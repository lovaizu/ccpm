# Design of spot's layers and their tests

For whoever makes tasks 003, 018, and 013 to 017 of this work. It rests on [spot's architecture
strategy](../../dev/spot/architecture-strategy.md), named here as the strategy, and settles what
that leaves to them: which module takes today's code, what each layer holds and may import, what the
modules hand each other, who changes which files when, and which tests show it. No code exists for
it yet. The signatures are in TypeScript, and a name not yet in the code is new. Once the work is
done, the code holds all of it.

## Order of the change

1. Tasks 003 and 018 build the guards on today's code.
2. Task 013 makes what the parts share, alone.
3. Tasks 014, 015, and 016 build the server, the mod, and the page at the same time, each in files
   of its own.
4. Task 017 joins them.

Spot works, with every check and test passing, after steps 1, 2, and 4. During step 3 the parts
don't fit each other, so each maker shows its part alone, and the checks of the whole repository
wait for step 4. A maker that finds a shared name or form wrong hands it back to the orchestrator
and changes nothing of another's.

### Tasks 003 and 018: the guards, on today's code

1. Have the double of the mod stop a work, take the answer of a permission request, and replay a
   translation, and have the harness start the server again, naming in `SPOT_WORKING` the works that
   still run, as the mod does.
2. Add the E2E cases `html-file`, `json-file`, `translation`, `cards`, `return`, and `layout`.
3. Add the integration cases of the real mod and the real server that pass on today's code.
4. Keep pictures of the main screens outside the repository, at 1280 and 900 pixels wide, light and
   dark: no file open, `README.md` rendered and as source with a thread open, its diff both ways,
   `docs/slides.html`, `docs/options.json`, and `docs/design.md` translated.

Task 003 holds steps 1, 2, and 4, and task 018 holds step 3.

### Task 013: the contract

1. Move each shared form to `plugins/spot/contract/`, with its cases to
   `dev/spot/tests/unit/contract/`, and have today's code import it from there. What
   [the page](#page-devspotsrc) sends to `contract/` moves here too, as task 016 changes no file of
   it.
2. Write the forms that [the parts share](#contract-what-two-parts-share) and today's code lacks,
   with their cases.
3. Move three things to where the page's tests keep importing them: `server/marks.ts` to
   `server/domain/marks.ts`, with `pickerFor` of `html.ts` in it, and `hooks/translate.ts` to
   `hooks/domain/translation.ts`.
4. Write the [settings of the checks](#dependency-rule) for every folder to come, so that tasks
   014 to 016 change none.
5. Build `plugins/spot/dist/`, as CI compares it.

### Tasks 014, 015, and 016: the parts, at the same time

| Task | What it alone changes |
|---|---|
| 014, server | `plugins/spot/server/` but `root.ts`, and `dev/spot/tests/unit/server/` but `root.test.ts` |
| 015, mod | `plugins/spot/hooks/`, and `dev/spot/tests/unit/hooks/` but `joined.test.ts` |
| 016, page | `dev/spot/src/`, `dev/spot/tests/unit/page/`, `dev/spot/DESIGN.md`, and `plugins/spot/CHANGELOG.md` |

Each other file stays, the helpers at the top of `dev/spot/tests/unit/` among them. Each maker runs
the tests of its own folder, with Oxlint and the type check, and takes the findings in its own files
alone. The page's tests import `markedHtml` and `pickerFor` of `server/domain/marks.ts`, and
`passagePartsOf` and `passageEnded` of `hooks/domain/translation.ts`, so 014 and 015 keep those
names and what they take and give.

#### Task 014: the server

- It splits `index.ts` into `main.ts`, `handlers/`, `domain/`, and `infra/`, adds the server's
  reads, keeps each change before it tells of it, and reads the header's Git and `gh`.
- It takes the rules of the scripts into `domain/`, with their cases. The scripts, their tests, and
  `root.ts`, which they import, stay for task 017.
- It records the real `gh`'s answer to the call of `infra/github.ts` in
  `tests/unit/server/recorded/gh-<version>.json`, in the form of today's `gh-2.105.0.json`.
- **Shown alone:** Domain with plain objects for Infra, except that Git runs as itself. The handlers
  with a double of Domain. Infra with a repository of its own and a double of `gh` that gives the
  recorded answer. `main.ts` as a process, asked over HTTP as the page asks and over the socket as
  the mod does, with each request of the tables of the contract.

#### Task 015: the mod

- It moves the rest of `hooks/` into its layers, with `serverClient` reading each answer, as a
  refusal that the mod passes over would lose a message without a word.
- It starts `server/main.ts`, takes the script routes out of its table, and removes `header.ts`.
- **Shown alone:** the real `register` on the recorded engine of `tests/unit/hooks/engine.ts`, whose
  `http.fetch` answers for the server: a success, a refusal with its status and words, or no answer,
  each body in the contract's form.

#### Task 016: the page

A Feature turns to props while its caller still imports the state. The imports thus climb to Page,
and only then do the state modules become factories, so that no step needs both forms of one.

1. UI components: give each what it shows by props, and move `createLasting`, `showError`, and
   `HARD_LINE_BREAK` to `elements/`. The link in `dev/spot/DESIGN.md` to `src/state/notices.ts`
   follows to `src/elements/notices.ts`.
2. The words: a context in place of the global `t`.
3. Features, one folder at a time: `feedback/`, `kinds/`, `sheet/`, `file/` and `diff/`, then
   `tree/`, `session/`, and `about/`. The types that a Feature is given move beside it.
4. `src/state/` goes: each module that's left moves to `src/app/`, `src/page/`, or
   `src/translation/`, its tests with it, and becomes a factory there, as `src/api/` does. App makes
   Page once `ready` came. `api/client.ts` asks the server's reads and `PATCH` in place of the
   commands and `PUT`.
5. What the user writes moves to Page, a file fails apart from its threads, and turning Translate
   on again asks again for what still lacks its translation. This is what the user notices, so
   `CHANGELOG.md` says it.

- **Shown alone:** the page's tests with a double of the server, the `fetch` of
  `tests/unit/page/browser.ts`, whose answers and events each pass the contract's check. An HTML
  file's frame is served by `markedHtml` and `pickerFor`, in place of `htmlFileOf` of the server.

### Task 017: join

Only the whole shows that the real page and mod send what the real server takes, and take what it
gives. Task 017 changes any file to show that, and holds what spans the parts:

1. Remove `plugins/spot/scripts/`, `server/root.ts`, `tests/unit/scripts/`, and `root.test.ts`, and
   what names them in the settings of Oxlint, knip, TypeScript, and the coverage, and `index.ts` and
   `src/state/` there too.
2. Bring what takes the old names in step: `tests/e2e/`, whose double of the mod and `record.ts`
   take `workOf` of `prompts.ts`, whose harness starts `main.ts` and reads the record of `gh` that
   task 014 made, `dev/spot/video/`, and the comment of `vite.config.ts`.
3. Add the integration cases and the `draft` E2E case that need the new code, and pass every unit,
   integration, and E2E case, every check, and the coverage.
4. Put answers recorded from the real server in place of those that task 016 wrote by hand.
5. Build `plugins/spot/dist/`, and add to `CHANGELOG.md` what the user notices of the server and the
   mod.
6. What the tests waste goes, as [What the tests waste](#what-the-tests-waste) lists.
7. Compare the main screens with the pictures of task 003, and the tests' time with that of before.

## Skeleton

### Dependency rule

A layer imports only what this table names, so that a change reaches only the layers that use it.
Each part also imports `contract/`, which imports nothing of spot, and imports nothing of another
part. The page's layers each import `src/i18n/` too.

| Part | Layer | Its files | What it imports of its part |
|---|---|---|---|
| page | App, which makes the API client, links, and holds what's the same whatever the page shows | `App.tsx`, `app/` | Page, `api/` |
| page | Page, which lays out, holds what the user decides of the view, and asks and sends | `layouts/`, `routes/`, `page/`, `translation/` | `features/`, `elements/`, and the types of `app/` and `api/` |
| page | Feature, which shows one thing and tells Page by a callback what the user wants | `features/` | `elements/` |
| page | UI component, which shows what looks alike everywhere | `elements/` | `elements/` |
| server | main | `main.ts`, `environment.ts` | Every layer |
| server | Handler | `handlers/` | `domain/` |
| server | Domain | `domain/` | The types of `infra/`, which main hands it |
| server | Infra | `infra/` | Nothing above it |
| mod | Handler | `register.ts`, `lifecycle.ts` | `domain/`, `infra/` |
| mod | Domain | `domain/` | The types of `infra/`, which the Handler hands it |
| mod | Infra | `infra/` | Nothing above it |

Only App and Page call the API. `features/file/` and `features/diff/` import neither the other, a
file kind imports no other kind and no view, and the views reach a kind through
`features/kinds/registry.ts`, as Oxlint already holds them to.

Oxlint holds the table by the folders, and task 013 writes its rules:

- For Domain on `server/infra/` or `hooks/infra/`, and for Page on `src/app/`, the rule takes
  `allowTypeImports`. A type import is gone once the code runs, so the lower side still depends on
  nothing, and the form of what it's handed is written once. In a trial, this repository's Oxlint
  1.95 refused the value import and let the type import pass.
- The page's folders that the parts make take these:

  | Folder | Who imports it | What it may import of `src/` |
  |---|---|---|
  | `src/app/` | `App.tsx`, and Page its types | `src/api/`, `src/i18n/` |
  | `src/page/` | `src/layouts/`, `src/routes/` | `src/elements/`, `src/i18n/`, and the types of `src/app/`, `src/api/`, and `src/features/` |
  | `src/translation/` | `src/layouts/`, `src/routes/` | `src/elements/`, `src/i18n/`, and the types of `src/app/` and `src/features/` |
  | `src/api/` | `App.tsx`, `src/app/`, and Page its types | `src/i18n/` |

  `src/elements/` is let in for its modules that draw nothing, such as `notices.ts`.
- Today's override refuses every layer to `src/state/`. While that folder lasts, it lets
  `elements/` and the types of `features/` in.
- `ASSERTING_NOTHING` in `oxlint.config.ts`, `tsconfig.bun.json`, and `COUNTED` and `COUNTED_PATH`
  in `tests/coverage/instrument.ts` take `contract/`. The last two match one level of folders today
  and must match every level, or the new folders go uncounted with no failure.
- knip takes `server/main.ts` as an entry beside `index.ts`.
- Each rule is seen to fail on a throwaway import against it.

### Module opening

#### Contract, `plugins/spot/contract/`

| Module | The one decision that it hides | From |
|---|---|---|
| `message.ts` | How a wrong shape is refused, and in what words | `server/message.ts` |
| `thread.ts` | What a thread, a message, a choice, a permission request, and a place hold, those of earlier versions included | `server/thread.ts`, `choice.ts`, `permission.ts` |
| `commands.ts` | Which commands the page may give, and what each carries | `server/relay.ts`, `hooks/commands.ts` |
| `events.ts` | Which events the server tells | `server/events.ts` |
| `reads.ts` | What each read of the repository gives | the five scripts |
| `session.ts` | What the header shows, and which part of it the mod tells | `server/session.ts` |
| `view.ts`, `preferences.ts` | What is kept of where the user stands, and of what they prefer | the same names |
| `languages.ts`, `models.ts` | The one list of languages, and that of models with their traits | `i18n/language.ts`, `server/translationModel.ts` |
| `translation.ts` | What is asked of a model for a passage and for names, what comes back, and the number of the way of asking | `server/passage.ts`, `translationReply.ts`, `WAY_OF_*` of `hooks/translate.ts` |
| `mod.ts` | What the mod tells the server | the readers in `server/relay.ts` |
| `picker.ts` | What the page and the picker say to each other, and the mark on each tag | `kinds/html/htmlPicker.ts`, `MARK` |
| `address.ts` | Which addresses and ports a page may stand on, and how a server proves that it's the one | `server/every.ts`, `ports.ts`, `probe.ts` |

The commands become a closed list, so the server refuses an unknown one, where today the mod does.

#### Server, `plugins/spot/server/`

| Module | The one decision that it hides | From |
|---|---|---|
| `main.ts` | What is made as the server starts, and in what order | the end of `index.ts` |
| `environment.ts` | Which settings the mod hands the server, and the first free port | `settings.ts`, `ports.ts` |
| `handlers/guard.ts` | Who gets in: host, origin, token, and the key of an HTML file's address | `guard.ts`, `keyOf` of `html.ts` |
| `handlers/page.ts` | Which request of the page gets which answer, with its headers | `index.ts`, `image.ts`, `html.ts` |
| `handlers/mod.ts` | The same for the mod's socket | `index.ts` |
| `handlers/stream.ts` | How events reach every open page | `Relay` |
| `domain/threads.ts` | What the review holds, and how a comment goes from waiting to done | `threads.ts` |
| `domain/session.ts` | What waits between the page and the session, for this run alone | `Relay`, `undecided` and `kept` of `index.ts` |
| `domain/files.ts` | Which files may be read, and as what | `scripts/tree.ts`, `file.ts`, `root.ts`, `image.ts`, `html.ts` |
| `domain/marks.ts` | How an HTML file is marked with its lines | `marks.ts`, `pickerFor` of `html.ts` |
| `domain/diff.ts` | Where the pull request starts, what it changes, and how long GitHub's word holds | `scripts/pr.ts`, `diff.ts`, `hooks/header.ts` |
| `domain/settings.ts` | What Preferences hold, and which keys send | `index.ts`, `scripts/keys.ts` |
| `infra/git.ts` | How Git is asked | `root.ts`, `scripts/` |
| `infra/github.ts` | How `gh` is asked | `scripts/pr.ts`, `hooks/header.ts` |
| `infra/fileSystem.ts` | How files are read and watched | `root.ts`, `changes.ts` |
| `infra/storage.ts` | How a record is written whole and read back | `kept.ts`, `work.ts`, `data.ts` |

`picker.ts` and `frameText.ts` stay side by side, as the picker's bundle is all that uses the
second. `domain/files.ts` refuses hidden files and those of Vite's list, as `html.ts` does today, for
a shown HTML file alone, as the user may open any file of theirs on the page.

#### Mod, `plugins/spot/hooks/`

| Module | The one decision that it hides | From |
|---|---|---|
| `register.ts` | What spot does as Claude Code tells it something, and as the page commands | `register.ts`, the table of `commands.ts` |
| `lifecycle.ts` | When the server starts, stops, and starts again | `register.ts`, `resume.ts` |
| `domain/workers.ts` | Which work runs when, what each worker has heard, and what is still untold | `workers.ts`, `heard.ts`, `untold.ts` |
| `domain/prompts.ts` | What a worker and the main loop read of the page | `commands.ts`, `review.ts`, `said.ts` |
| `domain/translation.ts` | How a model is asked for a translation, and its reply read | `translate.ts`, `items.ts` |
| `domain/sandbox.ts` | Where the page opens, inside a Docker Sandbox and outside one | `sandbox.ts` |
| `infra/serverClient.ts` | How the server is reached, and what its answer means | `register.ts`, `published.ts` |

The folder's top is the Handler layer. `register.ts` keeps the table of commands to itself.

#### Page, `dev/spot/src/`

| Module | The one decision that it hides | From |
|---|---|---|
| `App.tsx` | What is the same whatever the page shows, and when Page may start | `App.tsx`, `state/session.ts` |
| `app/link.ts` | How the page follows the server, and links again | `state/session.ts` |
| `app/commands.ts` | When a command goes, and when it settles | `state/commands.ts` |
| `app/threads.ts` | The threads as last given, and what the user does to them | `state/feedback.ts` |
| `app/preferences.ts` | What the page holds of Preferences, and when it's sent | `state/preferences.ts` |
| `app/changes.ts` | Who hears that a file changed | `state/files.ts` |
| `layouts/SpotLayout.tsx` | Where each part sits, how wide each pane is, and whether the file list is hidden | itself, what `FilesBeside.tsx`, `Sheet.tsx`, and `state/preferences.ts` hold of the panes |
| `layouts/FilesBeside.tsx` | How the file list and its button lie beside the open file | itself, with the width and whether it's hidden handed by `SpotLayout.tsx` |
| `routes/index.tsx` | What is asked for as a file or a diff opens, and what a comment carries of its place | itself, `FileView`, `DiffView`, and `withSeen` of `features/sheet/linesSeen.ts` |
| `page/context.ts` | What Page's two folders share: a context, as the router hands a route no props | new |
| `page/view.ts` | Where the user stands: the address, and what is kept of it | `view.ts`, `mode.ts`, `picked.ts`, and `seen.ts` of `state/` |
| `page/drafts.ts` | What the user is writing, by its place, and when it goes | the signals in `Sheet`, `ThreadChat`, `ChoiceCard` |
| `page/reads.ts` | When something read of the repository is read again | `files.ts`, `pullRequest.ts`, and `keys.ts` of `state/` |
| `page/copied.ts` | How a selection is copied, and how long the notice of it shows | `state/copied.ts` |
| `translation/translations.ts` | Which block goes to which model when, and what is kept | `state/translations.ts` |
| `api/client.ts` | How the server is asked, and how its refusal reads | `api/server.ts`, `api/token.ts` |
| `i18n/words.ts` | Which language the page's words are in | `i18n/language.ts` |

- `layouts/` draws, and `page/` draws nothing, so the context that hands Page's state on lies in
  `page/`.
- The other modules of `state/` that serve the translation, `keptTranslations.ts`,
  `passageReply.ts`, `passages.ts`, `proseInPlace.ts`, `translationAnswers.ts`, `turns.ts`, and
  `untranslatedProse.ts`, hold no state of the page. They move to `translation/` under their names,
  and Page imports `translations.ts` alone.
- `state/lasting.ts` and `state/notices.ts` move to `elements/` under their names. With the
  table and the point before, that's all 22 files of `state/`.
- What a Feature or a UI component needs of these it gets by props. What else it or Page imports of
  `state/` today, and may not import of the new folders, goes here:

  | What | Of today's | Goes to |
  |---|---|---|
  | `HARD_LINE_BREAK` | `passages.ts` | `elements/translation.ts` |
  | `FIRST_PASSAGE_CHARS`, by which `features/sheet/runs.ts` cuts the source too | `passages.ts` | `contract/translation.ts` |
  | `FileBlock` and `FileProse`, which the sheet makes and `translation/` takes | `passages.ts` | `features/sheet/fileProse.ts` |
  | `FitsLine`, the rule by which a kind says what may show for a line, as `kinds/json/lineRule.ts` does | `proseInPlace.ts` | `features/sheet/fileProse.ts`, as `FileProse` carries it |
  | `FileTranslation` | `translations.ts` | `features/sheet/open.ts`, beside `Translate` |
  | `KeyAction` and `Sent` | `keys.ts`, `feedback.ts` | `features/feedback/feedback.ts`. `app/threads.ts` names no `Sent`, and the type check holds what it gives to it where Page hands that on |
  | The types of a thread and its parts, such as `LineRange`, of a diff, and of the open card | `feedback.ts`, `pullRequest.ts`, `view.ts` | `contract/thread.ts`, `contract/reads.ts`, `contract/view.ts` |
  | `nextModel`, `nextTranslationModel`, and `nextScheme`, which name what a press turns to | `preferences.ts` | `contract/models.ts` and `contract/preferences.ts`, beside the lists that they go through |
  | `Point` | `copied.ts` | `elements/CopiedNotice.tsx` |
  | `Unshown`, the error whose words follow the language | `files.ts` | `i18n/words.ts`, as `api/client.ts` throws it and `elements/FileImage.tsx` reads it |

- `readByServer` of `api/server.ts` goes to `contract/message.ts`, as `translation/` checks what a
  model gave by it too, and doesn't import `api/`.
- `page/copied.ts` is a factory that Page makes.
- What a Feature works out of a thread, such as its state, is a function beside that Feature.
- `elements/` and `features/` keep their files. Of `features/sheet/linesSeen.ts`, `withSeen` alone
  moves, into `routes/index.tsx` itself, as each file of `routes/` is a route. `rangeNow` stays with
  what both use, such as `cut`, and `withSeen` takes that from there, so that the form of `seen` is
  written once.

#### State

State is what the user decides and nothing else gives, or what a part must remember to go on. Each
piece has one holder, which alone changes it, and what can be worked out from another piece is held
nowhere.

| Holder | What it holds | How long it stays |
|---|---|---|
| App | The token | While the page is open, from the page's address |
| App | The language and the color scheme | Kept in Preferences. Until the user picks, the browser's |
| Page | Local or PR, and the open file | In the page's address, and in the View for the next visit |
| Page | Rendered or source, and the messages seen | Kept in the View |
| Page | The width of each pane, and whether the file list is hidden | Kept in Preferences |
| Page | The open card, with the lines of a new comment | Kept in the View, and closed as another file opens |
| Page | What the user is writing, by its place | Until the server has kept it. It stays as another file opens, and a reload drops it |
| Page | Whether Translate is on | For the open file alone |
| Page | The heading that a followed link names | Until the page has scrolled to it |
| Feature, UI component | What the user loses nothing by, such as a pressed button's wait, a measured height, or Point | While it's drawn |
| server | The review and the View, in `.spot/` | As long as the working tree |
| server | The models and the rest of Preferences, in spot's data folder | In every repository |
| server | What the session does, the commands not yet pulled, and the permission requests not yet answered | While the server runs |
| mod | The works that run and wait, each thread's worker, what each has heard, what's untold while no server runs, and the review as last read | While the session's process runs |
| mod | The server's address and token | Kept from the session's end until it's resumed |

The page only shows the threads, the session, the models, the files, and the diffs, as the server
last gave them.

### Interface

#### Contract: what two parts share

Task 013 writes each form as a valibot schema, with its type and, where a part reads it, its check
named `<name>Of`, such as `treeOf`. A form that today's code has keeps its name and fields.

| Module | Form | What it holds |
|---|---|---|
| `reads.ts` | `Tree` | `{ paths: string[] }` |
| | `FileLines` | `{ lines: string[] }` |
| | `Keys` | `{ submit: string[]; newline: string[] }` |
| | `PullRequestFiles` | `{ base: string; paths: string[] }` |
| | `Diff` | `{ diff: string; sides: { old: string; new: string } \| null }` |
| | `HtmlAddress` | `{ address: string }` |
| `commands.ts` | `PageCommand` | `{ command, params }`, `command` one of `comment`, `reply`, `again`, `passage`, `names`, `compact`, `clear` |
| | `ThreadCommand` | The `PageCommand` of `comment`, `reply`, or `again`, with its `id` |
| | `Command` | What the mod pulls: `{ id, command, params }`, `command` one of `comment`, `reply`, `passage`, `names`, `compact`, `clear`, `stop` |
| `preferences.ts` | `PreferencesChange` | Each field of `Preferences`, left out, a value, or `null` |
| `models.ts` | `WorkerModel` | `"opus"`, `"sonnet"`, or `"haiku"` |
| `session.ts` | `Session` | Today's: `isBusy`, `branch?`, `pullRequest?`, `context?` |
| | `SessionStatus` | `isBusy` and `context?` |
| `mod.ts` | `ToldByMod` | As under [Mod](#mod-what-crosses-the-layers) |

The `params` of each command keep today's fields. A new comment's worker answers `{ taken: true }`,
`compact` and `clear` answer `{ text }`, `passage` and `names` answer what `contract/translation.ts`
says, and a refused command answers `{ error }`. The events keep their names and data, in
`contract/events.ts`.

The mod starts `bun <plugin>/server/main.ts` with today's `SPOT_*` settings, and the server prints
`ready http://<host>:<port>/` once it listens.

The page asks these, each with the token as today:

| Request | Takes | Gives |
|---|---|---|
| `GET /api/events` | | The stream of events |
| `GET /api/tree` | | `Tree` |
| `GET /api/file?path=` | | `FileLines` |
| `GET /api/keys` | | `Keys` |
| `GET /api/pull-request` | | `PullRequestFiles` |
| `GET /api/diff?base=&path=` | | `Diff` |
| `GET /api/images/<path>` | | The image's bytes |
| `GET /api/html?path=` | | `HtmlAddress` |
| `POST /api/commands` | `{ id }` with a `PageCommand` | 202, `{ id }` |
| `POST /api/permissions` | `{ id, request, decision }` | 202 |
| `POST /api/threads/<id>/stop` | | 202 |
| `DELETE /api/threads/<id>` | | 204 |
| `PUT /api/view` | `View` | 204 |
| `PATCH /api/preferences` | `PreferencesChange` | The whole `Preferences` as then kept |

`GET /html/<key>/<path>` and `GET /spot-probe` stay as today. The mod asks these over the socket:

| Request | Takes | Gives |
|---|---|---|
| `GET /commands` | | `Command[]` |
| `GET /review` | | `Thread[]` |
| `GET /model` | | `{ model?: WorkerModel }` |
| `POST /permissions` | `{ id, request, tool, input }` | Once decided or ended, `{ decision?: Decision }` |
| `POST` to each `to` of `ToldByMod` | The rest of its `ToldByMod` | 204 |
| `POST /stop` | | 204 |

A refusal of either side is its status of the table below, with the words in plain text after
`spot: `.

#### Server: what crosses the layers

Domain refuses by one error, and only the handlers know statuses.

```ts
// domain/refusal.ts
type Why = "wrong" | "outside" | "missing" | "ended" | "unfit" | "unkept" | "failed";
class Refusal extends Error { readonly why: Why }
```

| `why` | Status | When |
|---|---|---|
| `wrong` | 400 | A wrong shape. `WrongMessage` answers so too. |
| `outside` | 403 | A path out of the repository, or a file that a shown HTML file may not have |
| `missing` | 404 | No such file, or no such thread |
| `ended` | 409 | A permission request already answered, or nothing to stop |
| `unfit` | 415 | A binary file, one past 1 MiB, a folder's diff, or no image type |
| `unkept` | 500 | A record that can't be written |
| `failed` | 502 | Git or `gh` failed, or `gh` has no pull request |

As today, a record that can't be read keeps the server from starting, and `main.ts` says which file
to mend.

```ts
// infra/git.ts: every call but top() is asynchronous, so that a slow one holds up no other answer.
function gitIn(folder: string): Git;
type Git = {
  top: string;
  branch(): Promise<string | undefined>;
  files(): Promise<string[]>;
  mergeBase(upstream: string): Promise<string>;
  /** The one place of the two commands that pr.ts and diff.ts repeat today. */
  changedSince(base: string, path?: string): Promise<{ changed: string[]; added: string[] }>;
  diff(base: string, path: string, context?: "whole file"): Promise<Buffer>;
  diffFromNothing(path: string): Promise<Buffer>;
};

// infra/github.ts: one call for the diff and the header, `gh pr view --json
// baseRefName,number,url,state`, stopped after 10 seconds.
type GitHub = { pullRequest(): Promise<PullRequest & { base: string }> };

// infra/fileSystem.ts
type FileSystem = {
  /** Undefined where nothing is there. Whether the path may be read is Domain's to judge. */
  realPath(path: string): string | undefined;
  isFile(real: string): boolean;
  sizeBytes(real: string): number;
  bytes(real: string): Promise<Uint8Array>;
  keybindings(): string | undefined;
  watch(changed: (path: string) => void): void;
};

// infra/storage.ts: a write is synchronous, so that no change comes between keeping and telling.
type Storage = {
  readWork(): Work; keepWork(work: Work): void;
  readPreferences(): Preferences; keepPreferences(preferences: Preferences): void;
};
```

Git, `gh`, and the file system throw their own error with what they were told. Domain turns it into
a `Refusal` that says what the user can do.

```ts
// domain/threads.ts
class Threads {
  constructor(from: {
    work: Work; working: readonly string[]; keep: (work: Work) => void; tell: Tell;
  });
  shown(): Thread[]; review(): Thread[]; view(): View;
  keepView(view: View): void;
  take(command: ThreadCommand): Command;
  advance(id: string, state: State): void;
  say(id: string, said: Said): void;
  end(id: string, ending: Ending): void;
  withdraw(id: string, why: string): void;
  requestPermission(id: string, asked: PermissionRequest): boolean;
  endPermission(id: string, request: string, decision?: Decision): void;
  working(id: string): string[];
  /** Ends the open cards in the same change, and gives what is then to be stopped and settled. */
  resolve(id: string): { working: string[]; requests: string[] };
}

// domain/session.ts
class Session {
  status: SessionStatus;
  hold(command: Command): void;
  take(): Command[];
  decisionOn(request: string): Promise<Decision | undefined>;
  settle(request: string, decision?: Decision): void;
}

// domain/files.ts
type Files = {
  tree(): Promise<Tree>;
  lines(path: string): Promise<FileLines>;
  image(path: string): Promise<{ bytes: Uint8Array; type: string }>;
  /** `folder` is the one that the address's key opens. An HTML file comes marked. */
  shownFile(path: string, folder: string): Promise<{ bytes: Uint8Array; type: string }>;
};

// domain/diff.ts
type Diffs = {
  pullRequest(): Promise<PullRequestFiles>;
  diff(base: string, path: string): Promise<Diff>;
  header(): Promise<Pick<Session, "branch" | "pullRequest">>;
  forgetPullRequest(): void;
};
```

- **Each change of `Threads`** is made on a copy, given to `keep`, and only then taken and told.
  Where `keep` throws, `Threads` throws `unkept`, and holds and has told what it did before.
- **A call may come after its thread was resolved or its card ended**, as the works and the page
  speak on until they hear of it. It then changes nothing, and nothing goes to `keep`. The answers
  are today's:

  | Call | Its thread is resolved, or was never there | Its card has ended |
  |---|---|---|
  | The page's reply, or a comment sent again | `WrongMessage`, 400 | |
  | The page's stop or resolve | `missing`, 404 | |
  | The page's decision | `ended`, 409 | `ended`, 409 |
  | The mod's state, message, or ending | 204 | |
  | The mod's permission request | `requestPermission` gives false, and the wait is answered `{}` at once | |
  | The mod's end of a request, which carries no decision | 204 | 204 |
  | The mod's result that refuses a comment | 204, and the page is told the result | |

  `settle` does nothing where no one waits on the request. To the mod, a 204 is a success, so the
  worker reads `It's in the thread.` and the terminal says nothing. After `{}`, the terminal's
  dialog decides, again with no word. The mod in turn takes a stop of a work that has ended, and
  does nothing.
- **Stop works with no record**, as it only holds a command. Resolve and an answer on a card are
  kept first, and stop the work or settle the wait after.
- **A result always reaches the page**, even where taking its comment back can't be kept, as the
  page waits on it. The mod then gets the refusal.
- **`gh`'s word** is kept as the promise, by the branch's name, so that two asks at once run `gh`
  once. A failure takes its own entry away. `forgetPullRequest` empties the cache, and an answer
  asked for before that is neither kept nor told.
- **The header** is read as the server starts, as a session that was busy no longer is, and as a
  work is done or ended, right after `forgetPullRequest`. It's told by `session`, joined to the last
  status that the mod gave. A failure of `gh` leaves the pull request out, as today.

The page's reads are answered at once, no longer over the stream.

- `base` stays with the diff, so that the list and each diff that the page shows start at one
  commit.
- A `PATCH` carries only what changed, and `null` takes a preference away, such as the workers'
  model going back to the session's. App holds the language and the scheme, Page the widths and
  whether the file list is hidden, and the server the models, so each sends its own and none writes
  over another's.

The limits stay: 1 MiB for a file and for a diff, as a longer one is slow to draw, and 3 MiB for one
pull of commands. A file is binary by a NUL in its first 8000 bytes. The server has what `gh` and
the keys need: a running one holds `HOME`, `PATH`, and `GH_TOKEN` of the session beside spot's
settings.

#### Mod: what crosses the layers

```ts
// infra/serverClient.ts: made anew in each hook, as Claude Code refuses the calls of a `$` whose
// dispatch has ended.
function serverClient($: EngineInterface, socket: string): ServerClient;
type ServerClient = {
  commands(): Promise<Command[]>;
  review(): Promise<Talk[]>;
  model(): Promise<WorkerModel | undefined>;
  tell(told: ToldByMod): Promise<void>;
  ask(request: PermissionRequest & { id: string }): Promise<Decision | undefined>;
  stop(): Promise<void>;
};
class Refused extends Error {}
class Unreached extends Error {}
function isPublished($: EngineInterface, url: string): Promise<boolean>;

// domain/prompts.ts
function workOf(command: Comment | Reply): Asked;

// contract/mod.ts
type ToldByMod =
  | { to: "/states"; id: string; state: State }
  | { to: "/messages"; id: string; said: Said }
  | { to: "/endings"; id: string; ending: Ending }
  | { to: "/parts"; id: string; part: unknown }
  | { to: "/results"; id: string; result: unknown }
  | { to: "/permission-ends"; id: string; request: string }
  | { to: "/session"; status: SessionStatus };
```

The bodies on the socket stay as they are, and `tell` writes them. `SessionStatus` holds `isBusy`
and `context` alone. Any answer but a success throws `Refused` with the server's words, and no
answer throws `Unreached`. What the Handler does then:

| What was told | `Refused` | `Unreached` |
|---|---|---|
| A worker's message | The tool answers the worker `spot: your message isn't in the thread: <why>. Post it again.`, and the main loop isn't told it | Kept as untold, for the next server, and the tool answers as if none ran |
| How a work stands or ended | The terminal shows on which place the work is, how it stands, and why the page doesn't show it | Kept as untold |
| A permission request | The terminal's dialog alone decides, and the terminal says why no card shows | The terminal's dialog alone decides, with no word, as the server has stopped or the wait's 10 minutes are over |
| Anything else | The terminal says what the page lacks, and why | The same |

Where one side has ended before the answer comes:

- A message kept as untold has no tool call left to answer. Where the next server refuses it, the
  terminal says so, as for how a work stands.
- Once the tool call of a permission request has gone on, what its wait gives is dropped with no
  word.
- While no server runs, a part, a result, the session, and the end of a permission request are
  dropped with no word, as the page gave up its commands with the link, and the next server ends
  the cards left open and is told the session anew.
- `commands()` that isn't answered is left to the next pull. `stop()` that isn't answered counts as
  heard, as `/spot:dn` waits for the server's end. `review()` and `model()` that fail do what they
  do today.

#### Page: what App and Page make

```ts
// api/client.ts. A refused read throws the server's words alone, as a refused command does today,
// and a refused image the page's own words for its status, as today.
function makeClient(token: string, t: Words): Client;
type Client = {
  events(signal: AbortSignal): AsyncGenerator<ServerEvent>;
  command(id: string, command: PageCommand): Promise<void>;
  resolve(thread: string): Promise<void>;
  stop(thread: string): Promise<void>;
  permit(id: string, request: string, decision: Decision): Promise<void>;
  keepView(view: View): Promise<void>;
  changePreferences(change: PreferencesChange): Promise<Preferences>;
  tree(): Promise<string[]>; lines(path: string): Promise<string[]>; keys(): Promise<Keys>;
  pullRequest(): Promise<PullRequestFiles>; diff(base: string, path: string): Promise<Diff>;
  image(path: string): Promise<Blob>; htmlAddress(path: string): Promise<string>;
};

// src/app/, made by App
function makeCommands(client: Client): Commands;
function makeThreads(client: Client, ask: Ask): Threads;
function makePreferences(client: Client, showError: ShowError): Preferences;
function followServer(client: Client, holders: Holders, t: Words): Link;
type Holders = { [E in EventName]: (data: ServerEvents[E]) => void };
function makeChanges(): Changes & { tell(path: string | undefined): void };
/** A path that changed, or undefined as the link opens again, when any may have. */
type Changes = { hear(take: (path: string | undefined) => void): () => void };

// src/page/, made by Page
function makeView(kept: View, keep: (view: View) => void, isFile: IsFile): ViewState;
function makeDrafts(): Drafts;
function makeReads(client: Client, changes: Changes): Reads;

// src/translation/, made by Page
function makeTranslations(from: {
  ask: Ask; language: Accessor<Language>; model: Accessor<TranslationModel>;
  /** As a lost link has told the user why already, so no translation tells it again. */
  link: FromApp["link"];
  t: Words;
}): Translate & {
  /** For Page alone, which calls it right before it turns `translated` on. */
  askAgain(path: string): void;
};

// page/context.ts: what App hands SpotLayout as its props. SpotLayout makes Page's state from it,
// and gives the routes both by the context.
type FromApp = {
  client: Client; ask: Ask; threads: Threads; preferences: Preferences; changes: Changes;
  link: Accessor<"connecting" | "open" | "lost">;
  session: Accessor<Session>; version: Accessor<string>;
  /** As the first `ready` gave them, for Page to start from. */
  kept: { view: View; widthsPx: { files?: number; lane?: number }; filesHidden: boolean };
};

// i18n/words.ts. App makes the language's signal first, as the client's words follow it.
function makeWords(language: Accessor<Language>): Words;
```

- **App** builds `Holders`, so the type check finds an event that no holder takes. It shows Page
  from the first `ready` on. Until then it shows the link's state, and why it failed. The page's
  notifications sit in App, so that such an error shows.
- **At each later `ready`** App takes the threads, the session, the version, and the models. It does
  not take the view, the language, the scheme, the widths, or whether the file list is hidden, and
  Page and App send what they hold of these instead. `Changes` then tells every reader to read again.
  Page sends the view, the widths, and whether the list is hidden as `link` opens again. Before
  that, and as Page is made, it cuts the messages seen to those that `threads` still holds, as today.
- **Preferences.** The language and the scheme show at once, and the server keeps them after. A
  model shows only once the `PATCH` has answered, and its button waits until then, so that two quick
  presses turn it twice.
- **`ViewState`** takes the file and the mode from the address alone. Where the address names no
  file as Page is made, it puts the kept one there, if that's still a file. One effect sends the
  view as any part of it changes, and none sends what `ready` just gave. The open card and Translate
  are each a signal derived from the file, which starts over as the file changes. Translate starts
  over as the mode changes too, as today.
- **`Reads`** gives memos: `lines(path)`, `diff(path)`, `image(path)`, `htmlAddress(path)`, and one
  `pullRequest` for the page. Whoever calls one owns it, and it reads again as its file changes
  while it's shown. A change of any file has `pullRequest` read again, where the page shows it.
- **`Translate`** outlives the open file, as a file opened again asks for nothing twice. It asks
  once more by itself for what an ended reply left out, so no Feature takes part in that, and
  `isComing` stays true meanwhile. `askAgain` lets go of each block of the file whose asking has
  ended with no whole translation, and of the reasons already told, so that the view's next call
  asks for those blocks alone, as a page opened anew does today, and the user hears why where they
  fail again.

```ts
// features/feedback/feedback.ts
type DraftPlace =
  | { comment: { path?: string; onDiff: boolean } }
  | { reply: { thread: string } }
  | { card: { message: string } };
type Draft = { text: Accessor<string>; write(text: string): void;
  picks: Accessor<Picks>; pick(picks: Picks): void; clear(): void };

// page/drafts.ts
type Drafts = { at(place: DraftPlace): Draft; forget(thread: Thread): void };
```

A comment's draft lies by its file and mode, not by its lines, as today a press on another line of
the file moves the form with its text. It goes once the server has kept the message, once the user
cancels, or once its thread is resolved, and nothing else takes it away.

#### Page: what a Feature is given

Each object's type lies beside the Feature that takes it, and Page makes the object.

```ts
// features/feedback/feedback.ts: the one object of the threads
type Feedback = {
  on(path: string | undefined, onDiff: boolean): Thread[];
  comment(place: Place, text: string): Promise<Sent>;
  reply(thread: string, text: string): Promise<Sent>;
  sendAgain(exchange: string): Promise<Sent>;
  permit(id: string, request: string, decision: Decision): Promise<void>;
  stop(thread: string): Promise<void>;
  resolve(threads: string[]): Promise<void>;
  isSeen(message: string): boolean; see(messages: string[]): void;
  draft(place: DraftPlace): Draft;
  links: FileLinks; image: ReadImage;
  actionOf(event: KeyboardEvent): KeyAction | undefined; keysShown(): Record<KeyAction, string[]>;
};

// features/sheet/open.ts: what a view and the kinds are given of the open file
type OpenFile = {
  path: string; onClose(): void;
  rendered: Accessor<boolean>; onRendered(on: boolean): void;
  translated: Accessor<boolean>; onTranslated(on: boolean): void;
  model: Accessor<TranslationModel>; onModel(): Promise<void>;
  translate: Translate;
  card: Accessor<Open | undefined>; onCard(card: Open | undefined): void;
  lane: { widthPx: Accessor<number | undefined>; onWidthPx(px: number): void };
  /** The button that shows the list again then lies over the file's header, which makes room. */
  filesHidden: Accessor<boolean>;
  links: FileLinks; image: ReadImage;
  heading: Accessor<string | undefined>; onLanded(): void;
  language: Accessor<Language>; scheme: Accessor<Scheme>;
  onCopy(text: string, at: Point): void;
};

// features/sheet/Sheet.tsx: the view with no file open
type NoFileProps = { feedback: Feedback } &
  Pick<OpenFile, "card" | "onCard" | "lane" | "filesHidden">;

// features/session/ContextUsed.tsx: settles once Claude Code has run the command, or refused it
type ContextUsedProps = {
  session: Session; onUpkeep(command: "compact" | "clear"): Promise<void>;
};

// elements/FileImage.tsx. FileLinks is the one that elements/Markdown.tsx has today.
type ReadImage = (path: Accessor<string>) => Accessor<Blob>;
```

`FileView` takes `OpenFile`, `Feedback`, `lines`, and, for an HTML file, `htmlAddress` and the
changes that the frame hears. `DiffView` takes `OpenFile`, `Feedback`, and `diff`. A kind's `file`
and `diff` are handed the same objects. The other Features take values: `FileTree` the paths, the
counts, and the unread marks, the header's parts the session and the link, and `About` the version.

- **A worker's message** shows its images and links by `links` and `image` of `Feedback`, so it does
  so with no file open too. Page gives `OpenFile` the same two. A path in a message starts from the
  repository's top.
- **With no file open**, `NoFile` lays out `feedback.on(undefined, false)`. While Page is still
  finding out whether the kept file is there, `card` gives undefined, as the kept card is that
  file's and opens with it.
- **Compact and Clear** go by `ask`, and `ContextUsed` shows why one was refused.
- **An HTML file** is translated anew as `translated`, `language`, or `model` changes, since the
  picker translates only what it shows as written.

- **Errors.** `Sheet` has a boundary around the file and another around the lane. While the file
  can't be read, the lane lays every thread at the sheet's top, so it must read no line of it.
- **Words.** `useWords()` gives `t` where a component runs, and a function outside one takes `t` as
  an argument, such as `nameOf` of `features/feedback/place.ts`. `useWordsOf(words)` does so for a
  kind's own.
- **The lines seen.** `routes/index.tsx` puts them on a place as the form opens, in `onCard`, from
  the `lines` or the `diff` that it handed the view. `Sheet` finds by them where the place lies now.

### Prompt

The prompts keep their words, as this work changes none: `plugins/spot/agents/worker.md` and
`domain/main-loop.md` stay, what differs from one work to the next goes to
`hooks/domain/prompts.ts`, and the requests to the models with the forms of their replies to
`hooks/domain/translation.ts`.

### Gaps

None stops the work. Each is a place where the strategy, as main holds it, is off from what this
design builds, for task 012 to bring in step.

- Components and Flows: they give the repository's reads to scripts that the mod runs, where the
  server reads it.
- Components: `no tool checks the direction between these layers`, where Oxlint holds it, as
  [Dependency rule](#dependency-rule) says.
- Test strategy: no row for layout testing, which [Layout](#layout) makes a test that CI runs at
  each push, as widths and movement broke in issues #205, #257, and #297.
- Test strategy, scenario testing: it names no main thing that the user does. The design takes the
  README's: comment, reply, resolve, question, choice, permission, stop, pull request, HTML, JSON,
  translation, and coming back. The buttons for the language, the scheme, and the models, and
  Compact and Clear, stay with the unit tests.

## Test cases

### E2E cases

The product holds prompts, so no case stands for a key result: the user's own E2E run tries that.
These are the scenario tests of the strategy's Test strategy and the layout tests, in a real browser
with the real server.

Each is an entry of `CASES` in `tests/e2e/case.ts` with a spec and a pilot record, as `tests.sh`
takes the report's word alone and the report reads `CASES`: a spec outside it could fail unseen. A
comment that no record holds shows **Doing** and stays so, which `checks.ts` already takes as meant,
so only `cards` replays works. `checks.ts` must also take the end of a work that the user stopped.

`html-file`, `json-file`, `translation`, `return`, and `layout` run on a project of their own,
`tests/e2e/kinds.sh`, which adds `docs/options.json` to tidy on the pull request of
`pull-request.sh`, and which the harness gives the double of `gh`. tidy itself stays as it is, as
the recorded works rest on it.

| Case | Given | When | Then |
|---|---|---|---|
| `html-file` | tidy's slides open | The user presses Point, picks the first slide's paragraph, and comments; then presses Stop | The thread names the paragraph's line in `docs/slides.html` and shows **Doing**; then the thread says that the work was stopped |
| `json-file` | tidy with `docs/options.json`, an object that holds a list | The user opens it and comments on a value in the list | The file shows as headings and lists, and the comment sent names the value's line and its JSON path |
| `translation` | A page in English and `docs/design.md`, in Japanese | The user presses Translate, then turns it off and on again | Each block shows in English, then as written, then in English with no new command sent |
| `cards` | tidy as `video/pull-request.sh` makes it | The user comments on `README.md`, line 7, picks the recommended option on the card, then comments on the commands of the last slide, lines 31-32, and allows the permission card | The reply names the option and the fix shows in the file; the second card ends as allowed, and the slide's fix shows |
| `return` | `README.md` shown as source, with an open thread whose work runs | The server stops and starts on the same port, and the user then opens the address in a new tab | The first page links again and shows the thread still **Doing**; the new tab shows the same file as source with the thread open |
| `layout` | Each main screen at 1280 pixels, then at 900 | It's drawn | What [Layout](#layout) names holds |
| `draft`, with task 017 | A comment half written on `README.md` | The user opens `src/tidy/cli.py`, comes back, and opens the form again; then sends it while `.spot/` can't be written, and again once it can | The text is there; then the form keeps it and says why, and no thread shows; then its thread shows |

- `translation` replays `translated` of `dev/spot/video/replies.json`, the recorded answer for this
  very file, found by what the page asks, the names among it. It leaves nothing out, so the page asks
  nothing once more. That stays with the unit tests.
- `cards` replays the works `python`, `pick`, and `slides` of the same file, whose post to
  `/permissions` is answered with 200, so `checks.ts` must take that status there. The double puts
  the project's folder in place of `<demo project>` in them, and looks for each work without the
  comment's `seen`, as it does today, since they were recorded before a comment carried it.
- `draft` makes `.spot/` unwritable by putting a file in its place, as a folder's mode doesn't stop
  a test that runs as root.
- With task 017 the double runs no script. The line `ran` goes from `records.ts`, and from
  the pilots by running them again. The double of `gh` then answers the one call of
  `infra/github.ts`, recorded from the real `gh`.

#### Layout

The screens are those of the pictures in task 003, each with a thread open, and one with the comment
form open. The case reads positions and sizes, to 1 pixel:

- The header, the file list, the file, and the lane don't overlap, and the page has no scroll of its
  own to the side.
- In each header, no button, link, or text overlaps another or runs out of it.
- Each card and the form lie within the lane, and no two cards overlap.
- At 1280 pixels, the text of a rendered file has at least 320 pixels.

320 pixels are 20 full-width characters at the page's 16 pixels. #297 looked for a number and
settled none, as no source gives a lower bound. It recorded that studies of Japanese name about 20
characters as where reading stops getting faster, and this takes that figure. It's a floor against a
fault, not a width to aim at.

At 900 pixels, `README.md`'s text has 192 pixels with the file list shown, and 449 with it hidden, as
measured on 2026-12-26. #297 answered the narrow window with the button that hides the list, not with
a narrower layout. So at 900 the case presses **Hide file list** and holds the text to 320 pixels
then, and doesn't with the list shown. The button lies over the panes, in neither of them, so the
case takes it as one of the buttons of the header that it lies over.

### Integration cases

`dev/spot/tests/unit/hooks/joined.test.ts` runs the real `register` on the double of Claude Code's
engine, with `process.spawn` and `http.fetch` carried to the real server, and the page's side asked
over HTTP. It lies with the mod's tests, as only these are left out of the type check, which has no
types of Claude Code's engine. The engine's other answers stay recorded. The clock is the double's,
so a case waits for no pull. Task 018 writes the cases that hold on today's code, and task 017 adds
those marked with it.

| Case, with what it supports | Given | When | Then |
|---|---|---|---|
| A comment's way, P2.1 and P9.1 | The server started by `/spot:up` | The page sends a comment, its worker writes a message and reports | The thread goes through **Doing** with the message to **Done**, and the main loop was told the comment, the message, and the note |
| A reply's way, P9.2 | That thread, and a comment made since in another | The page sends a reply | The same worker gets the reply with what was said in the other thread, once |
| Stop, P4.3 | A work under way and one that waits on the same file | The page stops the first | The first shows stopped, and the second starts |
| Resolve, P4.3 and P2.3 | A work under way with a permission card open, and a comment that waits on the same file | The page resolves the first one's thread, and its worker writes once more and ends as stopped | The hook gives what the hooks beneath gave, the tool answers `It's in the thread.`, the terminal says nothing, and the second starts |
| A permission, P2.3 | A worker that asks to edit | The page allows it | The hook gives Claude Code `allow`, and the card ends |
| The server gone and back, P3.4 | A work under way as `/spot:dn` runs | Its worker writes and ends, and `/spot:up` runs | The thread shows the message and **Done** |
| A refused message, P3.5, with task 017 | `.spot/` unwritable | The worker writes a message | The tool tells the worker that it isn't in the thread, and the page shows none |
| A refused end, P3.5, with task 017 | The same | The worker reports | The terminal says how the work stands |
| The header, S2, with task 017 | A branch with a pull request | A turn ends, then a work | `gh` ran once after each, and the page is told the branch and the pull request |

### Unit cases

What a moved module does stays as its cases of today say, and they move with it, under the path of
the module. `dev/spot/tests/unit/page/` thus gets `app/`, `page/`, and `translation/` in place of
`state/`, and where a module splits, each case goes with what it tries. These are new, or take
another form. A module of Domain is tried with plain objects for Infra, except that Git runs as
itself.

| Module | Given | When | Then |
|---|---|---|---|
| `domain/threads` | A review whose `keep` throws | Each of: a comment, a reply, a message, an end, a view, a permission's answer, a resolve | `unkept` is thrown, nothing was told, and the review and the view are as before |
| `domain/threads` | A thread with a running work and two open cards | It's resolved | One change is kept, both cards have ended in it, and the work and both requests are given back |
| `domain/threads` | A `keep` that throws, a thread resolved while its work ran with a card open, and an id that no thread holds | Each call of the table of late calls | What the table says, with nothing kept or told |
| `domain/diff` | A branch with a pull request | Its files and the header are asked for at once, then again | `gh` ran once |
| `domain/diff` | `gh` that fails, then answers | The files are asked for twice | The first is `failed` with `gh`'s words, the second gives them |
| `domain/diff` | `gh` still running | `forgetPullRequest` is called, then `gh` answers | The next ask runs `gh` again |
| `domain/diff` | Another branch checked out | The files are asked for | `gh` runs for that branch |
| `domain/files` | Each refusal: outside, by a link too, missing, a folder, binary, over 1 MiB | The path is read | The `why` of the table, in today's words less the script's name |
| `domain/settings` | Preferences kept, with a model | A change of the width, then `model: null` | The rest stays, then no model is kept |
| `handlers/page` | Domain that throws each `why` | A request | Its status, and the words after `spot: ` |
| `handlers/page` | An unknown command | It's sent | 400, and nothing is held |
| `handlers/mod` | A comment whose taking back can't be kept | Its refused result comes | The page is told the result, and the mod gets 500 |
| `handlers/mod` | A thread resolved while its work ran | Each call of the mod in the table of late calls | Its answer, the permission request's at once, and the page is told the result |
| `infra/serverClient` | An answer of 204, of 400, of 500, and none | `tell` | Nothing, `Refused` with the words twice, `Unreached` |
| `hooks/register` | Each cell of the table of refusals | The telling fails so | What the cell says |
| `hooks/register` | A message kept while no server ran | The next server refuses it | The terminal says what the thread lacks, and why |
| `hooks/register` | A permission request whose tool call has gone on | The server refuses it | The hook gives what the hooks beneath gave, and the terminal says nothing |
| `hooks/register` | A translation under way as the server stops | A part, then the result comes | Nothing is sent, and the terminal says nothing |
| `api/client` | A refused read, and one with a wrong shape | It's asked | The server's words alone, and what came |
| `app/link` | A page that lost the link and changed the file, a width, whether the file list is hidden, and the language | `ready` comes with the old ones | The page keeps its own, sends them, and reads again what it shows |
| `app/preferences` | A model picked | The `PATCH` answers, or is refused | The new one shows after the answer, or the old one stays with why |
| `page/view` | An address with no file, and a kept one that exists, or is gone | Page is made | The address names it, or the page asks for a file and keeps none |
| `page/view` | An open card on one file, with Translate on | Another file opens, then the first | No card is open, and Translate is off |
| `translation/translations` | A file with one block translated, one whose request failed, and one that the second reply left out too | The view asks for it again, before `askAgain` and after | Nothing goes before, then the last two alone, and where they fail again, the user is told why again |
| `routes/index` | A file whose translation failed | Translate is turned off, then on | What failed goes again |
| `page/drafts` | Text at each kind of place | Another place is written, or the draft is sent, cancelled, or its thread resolved | Each keeps its own, and only that one goes |
| `page/view` | No file in the address, and a kept file with a card open | Page is made, and the paths then come | No card shows with no file open, and the kept one opens with its file |
| `feedback/ThreadChat` | A message with an image and a link to a heading of a file, in the lane of a file and in that of no file | It shows, and the link is pressed | The image is read by its path, and the file opens at the heading |
| `session/ContextUsed` | The header | Compact is chosen, and Clear, which is refused | Each is asked for once, and the page says why Clear was refused |
| `html/FileHtml` | An HTML file with Translate on | The language changes, then the model | Each time the frame is told to translate, and the texts that it handed before are let go |
| `sheet/Sheet` | A half-written reply, and a file that fails to be read | The error shows | It shows in the file's pane alone, and the lane keeps the thread and the text |

Data compatibility: the cases on each earlier version's records in `work.test.ts`, `data.test.ts`,
and `thread.test.ts` move to `infra/storage` and `contract/thread` unchanged. Security: so do the
cases of `guard.test.ts` and `html.test.ts`, those of #331 among them, to the handlers and
`domain/files`, and each new route has one of a request without the token.

#### What the tests waste

Read again on 2026-12-26, on this branch with #314, #256, #297, and #331. The times are of
2026-12-24, when the cases were 1,937. They're 2,054 now, and the copy wasn't tried on those since.

| Waste | As it is now | What to do |
|---|---|---|
| `settle()` of `unit/page/browser.ts` waits 50 rounds, however soon the page is still | Holds. The cases took 11.7 to 11.9 seconds, and 4.4 to 4.5 in a copy that ends after 8 rounds with no change, all passing in each of 3 runs | End after 8 rounds with the document unchanged, and at 50 at most. The copy compared `outerHTML`, which leaves out shadow trees, so watch those too |
| Cases that `unit/server/index.test.ts` repeats of a form's own | 8 now, not 7: a view, a part and a result without an id, a state, a card, an ending, a permission request, and a session | Remove them. First give the part without an id a case beside the form, as it has none. The case of a body that isn't JSON stays |
| `DiffView.test.ts` tries Translate off on 5 kinds, and YAML beside TypeScript | Holds, as do the 2 on YAML in `FileView-translated.test.ts`: 7 cases | Keep one kind with Translate off, and drop YAML, which is the same kind as TypeScript |
| A process for each case of the server and the scripts | Holds. The numbers of processes weren't counted again | The rules of the scripts go to `domain/`, tried in the test's own process. Only what `main.ts` and the socket do, and the start and the stop, start a server |

Whether the coverage stays at 100% without the repeated cases wasn't measured again, and `tests.sh`
shows it as they go.

### Properties

None.

### Trace

None.

### Gaps

None beside those of the skeleton.
