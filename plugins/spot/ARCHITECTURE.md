# spot architecture strategy

The user stories that these choices bring about are in [the product vision](PRODUCT.md).

## Solution strategy

### Core strategy

- spot is a Claude Code plugin with a page in the user's browser, so that the user sees what Claude
  Code made as it looks while their session goes on.
- Claude Code itself does all of the model's work, so that the user sets up no account or key, and
  spot itself sends their code nowhere else.
- Each part checks the data that comes to it from outside by a valibot schema, and the linter
  refuses type assertions and `any`, so that data in a wrong shape fails where it comes in.
- The page is built on Solid 2, and does each thing in Solid's own way where Solid has one, so that a
  developer who knows Solid 2 can change the page.

### Concept model

- Whatever the page draws, a Pick names lines of the source file in the version that the user saw, so
  that Claude Code changes the very thing that they meant. On a JSON file, a Pick names the part's
  path too.
- A working tree holds one Review, resolved Threads included, so that feedback given once holds for
  every later Comment there.

![spot's concepts of a comment and its work](images/concept-model-review.svg)

![spot's concepts that the page and the session hand on](images/concept-model-handoffs.svg)

![spot's concepts of what was said on the page](images/concept-model-said.svg)

- Pick: the place in a file that the user points at or selects.
- Comment: what the user asks about a Pick, or about no file.
- Reply: what the user says next in a Thread, including an answer on a card.
- Thread: the talk on one Comment.
- Message: what a Work says in its Thread, including a card that asks the user to choose or allow
  something.
- Work: one run of Claude Code on a Comment or a Reply.
- Handover note: what a Work tells the terminal's session as it ends.
- Review: all that was said on the page in one working tree.
- File: a file of the repository as the working tree holds it.
- Diff: what the branch's pull request changes in one File, including the fixes not yet pushed.
- Command: what the page asks of the session.
- Event: what the server tells the page as it happens.
- Session status: what the session does beside the page, such as the branch it's on.
- View: where the user stands on the page.
- Preferences: what the user sets on the page for every repository.
- Translation: one block of a File's prose in the page's language.
- Names: what the things that a File tells of are called in the page's language.

### Components

- The mod alone calls Claude Code's engine, so that a change of the engine reaches one component.
- Each Comment goes to a worker of its own, a subagent in the background that's given the Comment
  and the Review alone, so that the user waits on no other work, and each answer costs only what its
  Comment needs.
- The mod runs one Work at a time on each File, so that no two Works write over each other.
- A worker makes its fix in the session's own working tree, and commits and pushes it to the
  checked-out branch, so that each fix reaches the user's pull request without the user asking.
- The server keeps the Review, and the mod alone words it for Claude Code, so that the main loop and
  every worker read the same words.
- The page keeps the code of each file kind apart, behind a registry, so that a developer adds or
  changes a kind without breaking another.
- The page, the server, and the mod are each split into layers, and each layer depends only as the
  figure of the layers shows, so that a change to a layer reaches only the layers that use it.
- A route only picks what the address names, so that a view changes without a change to the
  addresses.
- What a component works out without drawing lies in a `.ts` module beside it, so that each reads as
  one rule and a test checks it without a page.
- Only App and Page call the server, and a Feature takes what it shows, and what it can ask for, in
  its props, so that a Feature is tried with no server.
- Domain takes of Infra at most its types, as the server's entry point and the mod's Handler hand it
  what it calls, so that a developer tries what spot decides without Git or a running server.
- Each state has one holder, and a second copy stays only for a reason, given in the table of states
  below, so that no two copies disagree unnoticed.
- The page shows the Threads, the Session status, Files, and Diffs only as the server last gave
  them, and the server reads each File and Diff anew at each request, so that no older copy stands
  in for the working tree's.

![spot's components](images/components.svg)

![The layers of spot's page, server, and mod](images/layers.svg)

- page (Solid web app): answers for what the user reads and sends, and for the place that each Pick
  names.
- picker (script): answers for picking and translating inside an HTML file's frame, which the page
  can't reach.
- server (Bun server): answers for keeping what was said and set on the page, for what a browser
  reads of the repository and its pull request, and for telling the page of each change.
- commands (skills): answers for letting the user or Claude start and stop spot.
- mod (mod): answers for what the page gives Claude Code, such as which Work takes each Comment and
  when, and how Claude's model is asked for a Translation.
- worker (agent): answers for one Comment's answer and fix.
- main loop (prompt): answers for the talk in the terminal keeping the Review in mind and undoing no
  worker's fix.
- contract (valibot schemas): answers for the form of what the page, the server, and the mod send
  one another, and the paths that carry it.

Oxlint fails on an import cycle and on an import that goes against the direction of the layers.

Around a card, `features/feedback/pageMoves.ts` alone moves the page and the focus, and the lane alone
lays the cards:

| Case | What moves | Why |
|---|---|---|
| A form is made, with its field | The field takes the focus, and the page stays. | The user types at once, and keeps their place in the file. |
| The user writes in a card's field | The page goes back where the browser scrolled it to the caret, before that shows, as the card itself goes up as it grows. | The user keeps their place in the file, also as they paste a long text. |
| What an open card draws changes, as when a reply arrives | The card's own list goes to its newest message, and the page stays. | The user keeps their place in the file. |
| A card or a form opens, or an open one grows | The lane lays the card, or the form, within the part of it that shows, and the page stays. | The user sees what they opened, and keeps their place in the file. |
| The user reaches for a card past the lane's edge | The page brings the cards there into view. | The user asked to see them. |
| The cards beside one element change | Their box stays, as its key is its threads', not the element's, whose line changes with the file, and the form's is its own. | A box made anew makes its fields again, which take the focus. |

The line that the user reads stays at its place in the window as the file's text changes. For that,
`features/sheet/readingPlace.ts` alone moves the page, by as much as the change moved the line. A
change draws the text anew, which leaves the browser nothing to hold the page by. The line is the
commented one while it's in the window and the user hasn't scrolled since its card opened, as they
look at it. Else it's the one in the middle of the window, as what they read on scrolling stands
there more likely than at an edge. A rendered file's elements are each measured to find it, as
footnotes show at the file's end wherever their lines are.

A state that only a part's drawing needs, and by whose loss the user loses nothing, such as a
measured height or a button's wait, lives in that part while it's drawn and has no row here. Each
other state has its row here, with why it's held.

| State | Held by | For how long | Why it's held |
|---|---|---|---|
| The Review, with its Threads | server | As long as the working tree | Feedback given once holds for every later Comment. |
| The record of the View | server | As long as the working tree | The user picks up where they left off. |
| The record of the Preferences | server, in a file that it reads at each use | Until the user deletes spot's data | Every session's server shares what the user set. |
| Which Comments and Replies were sent again | server | Until each one's Work ends | One that fails to reach the session stays in its Thread, where a new one is taken back. |
| The Session status that the page shows | server | While the server runs | Only the mod can tell it, and the page asks the server. |
| What GitHub says of the branch's pull request | server | Until a turn or a Work ends | `gh` may take seconds, so asks made at once run it once. |
| The branch and pull request as last read | server | Until a newer read lands | A change of whether Claude Code is busy shows without waiting for `gh`, and no older read replaces a newer one. |
| The pages that follow the events | server | While each page is open | Every open page hears each change. |
| The changes of files not yet told | server | For a pause after a File's last write | One save, or a checkout, writes a File more than once, and the page reads it again at each change told. |
| The Commands that the mod hasn't pulled | server | Until the mod pulls each | The mod can't listen for requests. |
| The permission requests not yet answered | server | Until the user or the mod settles each | The answer goes back to the request that waits for it. |
| The server that runs, and the session that it's kept under for `claude --resume` | mod | Until the server ends | A stop that the user asked for isn't told as a fault, and after `/clear` or `/resume` the record moves to the new session. |
| Whether a turn runs | mod | As long as the session's process | Claude Code's own state counts a worker as busy too. |
| Whether a pull of the Commands is under way | mod | Until the pull ends | A pull that outlasts the timer doesn't take the next Commands out of order. |
| Why the last pull was refused | mod | Until a pull succeeds | The terminal says each reason once, not at every pull. |
| Whether the main loop is still to be told the Review | mod | Until told | The main loop hears it once in each conversation. |
| The waiting and running Works, and each Thread's worker | mod | As long as the session's process | Works on one File take turns, a Reply resumes its Thread's worker, and a stop given before a worker starts still reaches it. |
| Each worker's tool calls that run | mod | Until each call ends | Claude Code's permission request doesn't name the Comment or Reply whose call asks. |
| The permission requests that ended with no answer from the page, not yet told to the server | mod | Until the next pull, or the server ends | Claude Code refuses the calls of a hook whose dispatch the user ended, so the next pull closes the card. |
| What each worker has heard | mod | As long as the session's process | A worker hears each thing said once, so no Reply pays for it again. |
| What of the Works the server is yet to hear | mod | Until the server takes it | A worker's words wait for a server that takes them, in the order said. |
| The Review as the mod last read it | mod | As long as the session's process | A Work waiting on its File still gets the Review after the server stops. |
| The server's address and token | mod | Until `/spot:dn`, through `claude --resume` | The page left open reaches the server that starts again. |
| The token, and the language and color scheme shown | page, in App | While the page is open | Requests carry the token, and a choice shows before the server keeps it. |
| The Threads, the Session status, and spot's version as the server last told them | page, in App | While the page is open | Each event changes one of them, and every part shows the same one. |
| What the server's first `ready` hands Page | page, in App | While the page is open | A server linked again leaves Page, and what the user does on it, standing. |
| Who hears each change of a File, and each Thread that's gone | page, in App | While each hearer is there | A part reads its File again at its change, and Page drops the drafts of a Thread that's gone. |
| The models shown, and the change of a model under way | page, in App | While the page is open | Each change of a model turns from what the server holds after the change before. |
| The value last sent to each path, not yet answered | page, in App's client of the server | Until the server answers | The next value waits for it, so that the server keeps the last one sent. |
| Whether the link to the server stands, and the Commands that wait for their results | page, in App | While the page is open | A lost link is told once, a Command waits for the link, and its result may come before the server answers the Command. |
| The Claude Code keys that send and break a line | page, in Page | While the page is open | The comment form takes the keys of the user's Claude Code as its own. |
| The files of the pull request as last read | page, in Page | While the page shows them | Each ask runs `gh` over the network, so the whole page shares one. |
| The View, the pane widths shown, and whether the file list is hidden | page, in Page | While the page is open | The page follows the user's acts before the server keeps them. |
| The kept file, mode, and card that the page has yet to open | page, in Page | Until each opens, or the user goes elsewhere | A later choice of the user's holds over the kept one. |
| What the user is writing | page, in Page | Until the server has kept it, the user drops it, or the page reloads | No one else has the user's words until they're sent. |
| Whether Translate is on | page, in Page | Until the user picks another file or mode | A Translation takes time and usage, so the user asks for it for what they're reading. |
| The heading of an opened link, not yet scrolled to | page, in Page | Until the File that holds it is drawn | The link is followed before its File is there. |
| Translations and Names | page, in Page | Until the browser's storage fills | Asking the model again costs time and usage. |
| The Translations still coming or unfinished, and the Names asked for | page, in Page | While the page is open | The browser's storage keeps only whole Translations, so none is asked for twice while it's coming, and an unfinished one can be asked for again. |
| The passages that wait for a turn to be asked | page, in Page | Until each is sent | Only a few requests go at once, so that a long File sends no burst that the API's rate limit turns away. |
| Why Translations failed, as already told | page, in Page | Until the user asks for a File again | Every passage of a File fails alike, so the user hears the reason once. |
| The libraries that draw code, diagrams, formulas, emoji, and front matter, with the count of diagrams drawn and the watch of the color scheme | page, in the Feature or UI component that draws with it | While the page is open | Each loads or starts only once it's needed, and then serves every other part that needs it, and each diagram takes an id of its own. |

### Flows

- At run time, the page reaches the session only through the server, which holds each Command
  until the mod pulls it, as the mod can't listen for requests.
- A worker writes to its Thread only by spot's tool, so that each Message lands beside what it's
  about.
- The server reads the repository and its pull request in its own process and answers the page
  itself, so that a file opens without waiting for the session.
- The Diff comes from git in the working tree, not from GitHub, so that a fix shows before it's
  pushed.
- A Translation goes to the mod as a Command, so that Claude Code does the model's work.

#### A comment is answered and fixed

```mermaid
sequenceDiagram
  actor U as user
  participant P as page
  participant B as server
  participant M as mod
  participant W as worker
  participant L as main loop
  U->>P: Pick, Comment
  P->>B: Command
  B->>M: Command
  B->>M: Review
  M->>W: Comment, Review
  M->>L: Comment
  W->>M: Message
  M->>B: Message
  M->>L: Message
  B->>P: Event
  P->>U: Message, File
  W->>M: Handover note
  M->>L: Handover note
```

#### A worker asks what only the user can settle

- A worker asks for the user's choice on a card and ends, and the Reply resumes it, as a subagent
  can't use Claude Code's own question tool.

```mermaid
sequenceDiagram
  actor U as user
  participant P as page
  participant B as server
  participant M as mod
  participant W as worker
  W->>M: Message
  M->>B: Message
  B->>P: Event
  P->>U: Message
  U->>P: Reply
  P->>B: Command
  B->>M: Command
  M->>W: Reply, Review
```

#### An HTML file is reviewed as it looks

- An HTML file runs its scripts, those from other sites too, so that the user reviews it at work. As
  they aren't spot's code, the server sends the file sandboxed, with no origin of its own, and gives
  it only the files of its own folder and below, as a browser long kept a local HTML file to them.

```mermaid
sequenceDiagram
  actor U as user
  participant P as page
  participant H as picker
  participant B as server
  P->>B: File
  B->>P: File
  P->>H: File
  B->>H: File
  U->>H: Pick
  H->>P: Pick
```

### Deployment

- The mod reaches the server over a Unix socket that only the session's user can open, so that what
  starts workers stays off the network.
- The server takes the page's requests only with the secret in the address that `/spot:up` gives, so
  that no one else who reaches the port reaches the code.
- The server listens on loopback, or on every address inside a Docker Sandbox, unless the
  user sets another. Its ports are known
  beforehand, so that the user publishes them to the sandbox's host only once.

![spot's deployment](images/deployment.svg)

The user installs spot into Claude Code from the ccpm marketplace, runs `/spot:up` in a session in
their repository, and opens the address that it gives in their browser.

### Directory structure

- The plugin holds the page and the packages as built, so that the user installs Bun and no package.

```text
plugins/spot/                what Claude Code installs for the user, with PRODUCT.md and ARCHITECTURE.md
├── images/                  the figures of ARCHITECTURE.md and the README
├── skills/                  commands
├── agents/                  worker
├── domain/                  main loop
├── hooks/                   mod: Handler
│   ├── domain/              mod: Domain
│   └── infra/               mod: Infra
├── contract/                contract
├── server/                  server: its entry point; picker, in no layer, uses only contract
│   ├── handlers/            server: Handler
│   ├── domain/              server: Domain
│   └── infra/               server: Infra
├── packages/                the packages that the server and the mod use, as built
└── dist/                    page, as built
dev/spot/                    what only spot's developers need
├── src/                     page
│   ├── app/                 App
│   ├── layouts/             Page
│   ├── routes/              Page
│   ├── page/                Page: its state
│   ├── translation/         Page: its translations
│   ├── features/            Feature
│   │   ├── kinds/           each file kind, in a folder of its own
│   │   └── prose/           a File's or Diff's prose, made ready to translate and put back
│   ├── elements/            UI component
│   │   ├── images/          an image, and what stands where one isn't shown
│   │   ├── lane/            what the lane of threads and its cards are drawn with
│   │   ├── markdownView/    what draws Markdown
│   │   ├── notices/         what tells the user that something happened
│   │   ├── panes/           the page's panes and their headers
│   │   └── picking/         a part that the user picks by its line
│   ├── api/                 the client of the server
│   └── i18n/                the page's words
├── packages/                the build of plugins/spot/packages/
└── tests/                   the unit and E2E tests
```

## Test strategy

| Check | Test target | Kind | When | Exit criteria or measure |
|---|---|---|---|---|
| Lint | Parts | Quality | During the work | 0 findings, where a comment in code is one, unless it's a directive to a tool, a license notice, or a test's Given, When, and Then. |
| Static analysis | Parts | Quality | During the work | 0 findings. |
| Complexity analysis | Parts | Quality | During the work | Each limit at the default of the tool that checks it. |
| Unit testing | Parts | Quality | During the work | Every case passes, those that join the real mod to the real server among them. |
| Code coverage | Parts | Quality | During the work | 100% statement (C0) and branch (C1) coverage of the server, the mod, the contract, and the page's modules that draw nothing, as scenario testing checks what it draws, and the user judges what a new feature draws. |
| Data compatibility testing | Parts | Quality | During the work | The server reads, without loss, each kind of record that each earlier version kept in the working tree or in spot's data folder. |
| Security testing | Architecture | Quality | During the work | Each request for code is refused unless it comes from the user's page, or from a shown file for code within that file's folder. |
| Contract testing | Architecture | Quality | Apart from the work | For each recorded step of Claude Code and of GitHub's command-line tool, the real thing gives the same result as the double. |
| Scenario testing | Product | Quality | During the work, as each case replays a recorded run of the workers in minutes. An E2E run in the user's place is at stages, in each piece of work that changes a prompt, as only that run shows the prompts at work in the whole product | Every case passes, those that check in a real browser that nothing on a main screen overlaps, runs out of its place, or is too narrow to read among them, and that run reaches its result with no stop that a fault caused. |
| Installation testing | Product | Quality | At stages | The README's commands install spot on a fresh system, and `/spot:up` opens the page. |
| Configuration testing | Product | Quality | During the work, as each setting is a case that runs in seconds | Every case passes inside a Docker Sandbox, outside one, and at an address that the user sets, all on Linux. CI runs nothing on macOS. |
| Conformance and compliance testing | Product | Quality | During the work | The host's validator of plugins finds 0 faults. |
| Performance testing | Product | Benchmark | At stages | The wait and the cost of what the user asks for, such as a Translation. |
| Alpha and beta testing | Product | Benchmark | Apart from the work | The key results of [the product vision](PRODUCT.md). |
