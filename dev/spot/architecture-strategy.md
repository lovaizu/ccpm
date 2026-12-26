# spot architecture strategy

## User stories

- As a user, I want what catches my eye in Claude Code's work fixed as I meant it, by saying only
  what to fix, so that I don't spend time telling which place I mean.
- As a user, I want to give the next piece of feedback without waiting for the answer to the last,
  so that I'm done with my review sooner.
- As a user, I want to read each answer beside what it's about, when it suits me, and see which
  feedback is done, so that an answer doesn't take me away from what I'm reading.
- As a user, I want to judge what Claude Code made as its readers meet it, such as a document as it
  reads or a slide deck as it works, so that what to fix catches my eye.
- As a user, I want to review what my branch's pull request changes, with each fix as it's made, so
  that I can point at a changed line and talk it through there.
- As a user, I want each fix to reach my branch's pull request without asking for it, so that my
  review waits for no other person.
- As a user, I want to read what Claude Code made in English or Japanese, as if it had been written
  in that language, so that I understand it at the first read and can review by it.
- As a user, I want to give each piece of feedback once, and have it followed from then on, so that
  the same faults don't come back with later work.
- As a user, I want to talk in the terminal about my feedback without telling it again, so that I
  can go on from the page to the terminal in one talk.
- As a user, I want to stop reviewing and pick it up later where I left off, so that I review at the
  time that suits me.
- As a user, I want to review without leaving the way I already work in Claude Code, so that I can
  start at once, with nothing new to set up or learn.
- As a user, I want to pay for no more than I ask for, so that my usage is left for the work that I
  choose.
- As a user, I want my code to reach no one else, so that I can trust the page with what Claude Code
  made.
- As a developer of spot, I want to change one part of spot without breaking another, so that its
  users get each fix soon and lose no feedback.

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
- The page keeps the code of each file kind apart, behind a registry, and its folders import only
  downward, so that a developer adds or changes a kind without breaking another.

![spot's components](images/components.svg)

- page (Solid web app): answers for what the user reads and sends, and for the place that each Pick
  names.
- picker (script): answers for picking and translating inside an HTML file's frame, which the page
  can't reach.
- server (Bun server): answers for keeping what was said and set on the page, for what reaches the
  repository from a browser, and for telling the page of each change.
- commands (skills): answers for letting the user or Claude start and stop spot.
- mod (mod): answers for what the page gives Claude Code, such as which Work takes each Comment and
  when, and how Claude's model is asked for a Translation.
- worker (agent): answers for one Comment's answer and fix.
- main loop (prompt): answers for the talk in the terminal keeping the Review in mind and undoing no
  worker's fix.
- scripts (script): answers for reading the repository's files and its pull request's changes.

Oxlint fails on an import cycle and on an import against the order of the page's folders, and no
tool checks the direction between these layers.

| State | Held by | For how long |
|---|---|---|
| The Review, with its Threads | server | As long as the working tree |
| The View | server | As long as the working tree |
| The Preferences | server | Until the user deletes spot's data |
| The Session status | server | While the server runs |
| The waiting and running Works, and each Thread's worker | mod | As long as the session's process |
| The server's address and token | mod | As long as the session, including when it's resumed |
| Translations and Names | page | Until the browser's storage fills |

### Flows

- At run time, the page reaches the session only through the server, which holds each Command
  until the mod pulls it, as the mod can't listen for requests.
- A worker writes to its Thread only by spot's tool, so that each Message lands beside what it's
  about.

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

#### The page reads what only the session can give

- The Diff comes from git in the working tree, not from GitHub, so that a fix shows before it's
  pushed.
- A Translation comes the same way, except that the mod asks Claude's model instead of a script.

```mermaid
sequenceDiagram
  actor U as user
  participant P as page
  participant B as server
  participant M as mod
  participant S as scripts
  U->>P: File
  P->>B: Command
  B->>M: Command
  M->>S: Command
  S->>M: File, Diff
  M->>B: File, Diff
  B->>P: Event
  P->>U: File, Diff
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
- The server listens on loopback, or on every address inside a Docker Sandbox. Its ports are known
  beforehand, so that the user publishes them to the sandbox's host only once.

![spot's deployment](images/deployment.svg)

The user installs spot into Claude Code from the ccpm marketplace, runs `/spot:up` in a session in
their repository, and opens the address that it gives in their browser.

### Directory structure

- The plugin holds the page and the packages as built, so that the user installs Bun and no package.

```text
plugins/spot/                what Claude Code installs for the user
├── skills/                  commands
├── agents/                  worker
├── domain/                  main loop
├── hooks/                   mod
├── server/                  server, picker
├── scripts/                 scripts
├── packages/                the packages that the server, the mod, and the scripts use, as built
└── dist/                    page, as built
dev/spot/                    what only spot's developers need
├── src/                     page
├── packages/                the build of plugins/spot/packages/
└── tests/                   the unit and E2E tests
```

## Test strategy

| Check | Test target | Kind | When | Exit criteria or measure |
|---|---|---|---|---|
| Lint | Parts | Quality | During the work | 0 findings. |
| Static analysis | Parts | Quality | During the work | 0 findings. |
| Complexity analysis | Parts | Quality | During the work | Each limit at the default of the tool that checks it. |
| Unit testing | Parts | Quality | During the work | Every case passes. |
| Code coverage | Parts | Quality | During the work | 100% statement (C0) and branch (C1) coverage of the server, the mod, the scripts, and the page's modules that draw nothing, as the user checks on the page what it draws. |
| Data compatibility testing | Parts | Quality | During the work | The server reads, without loss, each kind of record that each earlier version kept in the working tree or in spot's data folder. |
| Security testing | Architecture | Quality | During the work | Each request for code is refused unless it comes from the user's page, or from a shown file for code within that file's folder. |
| Contract testing | Architecture | Quality | Apart from the work | For each recorded step of Claude Code and of GitHub's command-line tool, the real thing gives the same result as the double. |
| Scenario testing | Product | Quality | During the work, as each case replays a recorded run of the workers in minutes. The user's E2E run is at stages, in each piece of work that changes a prompt, as only that run shows the prompts at work in the whole product | Every case passes, and the user's E2E run reaches its result with no stop that a fault caused. |
| Installation testing | Product | Quality | At stages | The README's commands install spot on a fresh system, and `/spot:up` opens the page. |
| Configuration testing | Product | Quality | During the work, as each setting is a case that runs in seconds | Every case passes inside a Docker Sandbox, outside one, and at an address that the user sets, all on Linux. CI runs nothing on macOS. |
| Conformance and compliance testing | Product | Quality | During the work | The host's validator of plugins finds 0 faults. |
| Performance testing | Product | Benchmark | At stages | The wait and the cost of what the user asks for, such as a Translation. |
| Alpha and beta testing | Product | Benchmark | Apart from the work | The key results of [the product vision](product-vision.md). |
