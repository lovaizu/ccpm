# spot architecture

## User stories

- S1: the user wants their feedback on the exact lines or words that they mean, or on no file,
  answered and fixed beside where they meant it, while they read on and send more.
- S2: the user wants to review what their branch's pull request changes, with each fix in it the
  moment that it's made.
- S3: the user wants to review an HTML file, such as a slide deck, as it looks and works, and give
  feedback on what they see.
- S4: the user wants to read a file's prose in their own language, English or Japanese, and give
  feedback on what they read.
- S5: the user wants to stop reviewing and pick it up later, in this session or a later one, where
  they left off.
- S6: the user wants their code to reach no one else, and no site that a file they review loads
  from.

## Solution strategy

### Principles

spot hands each comment, with the exact place that it's on, to a Claude Code worker of its own,
and keeps the talk and the fix beside that place on the page, so that the user reviews on without
waiting or leaving the page.

- P1: the exact place
  - P1.1: each comment carries the lines that it's on, in the version of the file that the user
    saw, with the words that they selected there.
  - P1.2: a pick on what the page draws, such as a rendered block, an element of an HTML file, or a
    translated paragraph, names the source lines that it comes from.
  - P1.3: where the file changed under a pick since the user saw it, no comment opens on it.
- P2: no waiting
  - P2.1: each comment and reply starts the moment it's sent, whatever the terminal's session is
    doing.
  - P2.2: the work on one file goes one at a time, in the order sent, and the work on other files,
    or on no file, goes alongside it.
  - P2.3: a choice or a permission that a work needs is asked in its thread, and nothing else waits
    on the answer.
  - P2.4: a fix shows on the page the moment that the file changes: the page draws that file anew
    wherever it shows it, and draws no other file anew.
  - P2.5: the terminal's session goes on undisturbed, and learns at its next turn what each work
    changed.
- P3: what the user sees and types, kept
  - P3.1: as a message comes or a file changes, all that doesn't show the changed file stays as
    drawn: the threads and each message in them, with the user's selection, images, and diagrams.
  - P3.2: when the file changes, what the user types, its caret, and the text that an input method
    still converts stay as the user left them.
  - P3.3: a file shown again after a change opens where the user was in it.
  - P3.4: a reload, a stop and a start, or a resumed session brings back the open threads, the file
    and the mode, and the works that still run.
- P4: a thread read at a glance
  - P4.1: each message gives its conclusion and its reason in a few plain sentences, in the
    comment's language.
  - P4.2: each comment shows whether its work waits, runs, or is done.
  - P4.3: a work that fails, or that the user stops, says so in its thread, and the comment goes
    again as it is.
- P5: the code stays the user's
  - P5.1: only the page that the user opened, on their machine, reaches spot.
  - P5.2: a file shown as it looks runs apart from the page, and reaches only its own folder of the
    repository.
  - P5.3: the repository's text leaves the machine only to Claude Code.
- P6: spending only on the user's word
  - P6.1: a file's prose is translated only once the user asks, and each block once for each
    language.
- P7: the way the user already works
  - P7.1: a comment or a reply goes by the keys that send in the user's Claude Code prompt.
  - P7.2: the works run on the session's model until the user picks another on the page.
  - P7.3: spot asks nothing as it installs, and finds by itself where it runs.
- P8: code that its developer changes by what they know
  - P8.1: the page does each thing that its framework has a way for by that way, and by no way
    written by hand.
  - P8.2: each piece of what the page holds lies in one place, and what was kept of it for a later
    visit is read only when the page first links.
  - P8.3: each thing that the page hears from the session goes to the one place that holds what it
    says, and a check finds one that no place takes.
  - P8.4: how a file shows and how its diff shows each change without the other, and what both show
    lies in one place.
  - P8.5: each value's type holds what the value is, and data from outside the code that comes in
    a wrong shape fails where it comes in, saying what came.
  - P8.6: what the page does for one kind of file, such as a Markdown file, lies in one place of its
    own, which holds only what that kind does otherwise than every file, so a kind is added or
    changed without touching another.

### Concept model

![spot's concepts of a comment and its work](images/concept-model-review.svg)

![spot's concepts that the page and the session hand on](images/concept-model-handoffs.svg)

- Pick\
  The lines that the user points at or selects, with the words selected, named in the version of
  the file that they saw.
- Comment\
  What the user asks about a pick, or with no file at all.
- Reply\
  What the user says next in a thread, an answer on a card among them.
- Thread\
  Holds the talk on one comment, and where its work stands.
- Message\
  What a work says in its thread, a card that asks the user to choose or to allow among them.
- Work\
  One run of Claude Code on a comment or a reply.
- Handover note\
  What a work tells the terminal's session as it ends: what it changed, and what it left open.
- File\
  A file of the repository as the working tree holds it.
- Diff\
  What the branch's pull request changes in one file, with the fixes not yet pushed.
- Command\
  What the page asks of the session, such as a comment to work on, a file to read, or a block to
  translate.
- Event\
  What the session tells the page as it happens: a thread or a file that changed, the answer to a
  command, or what the page starts from.
- Session status\
  What the session does beside the page: whether a turn runs, its branch and that branch's pull
  request, and how much of its conversation it has used.
- View\
  The file and the mode that the user stands in, kept for the next visit.
- Preferences\
  What the user sets on the page, alike in every repository.
- Translation\
  One block of a file's prose in the page's language.

Strategies:

- A pick on a diff lies on one side of it: a removed line counts in the file where the branch left
  its base branch, and an added or unchanged line in the working tree. A selection over both sides
  takes the side where it starts, with the words of both. [P1.1]\
  Intent: a line's number names a line only in its version of the file, and Claude Code reads every
  word that the user selected.\
  Over: one range across both sides, as no range of line numbers names it.
- The view keeps the file and the mode for the next visit, and the page's address holds them during
  a visit. [P3.4]\
  Intent: a reload or a step back shows the same file and mode, and the next `/spot:up` opens where
  the user left off.\
  Over: the address alone, as each `/spot:up` then opened in Local mode.
- A translation is found by its language, the block's form, and the block's text. [P6.1]\
  Intent: a file opened again, or changed by Claude Code, sends only the blocks not yet translated.

### Components

![spot's components in the user's browser](images/components-browser.svg)

![spot's components in the Claude Code session](images/components-session.svg)

- page (Solid web app)\
  Answers for what the user sees and types, and for the lines that each pick names.
- picker (script)\
  Tells the page what the user picked in an HTML file, and where they were in it.
- server (Bun server)\
  Answers for the threads that the page shows, and for what of the repository the page and a shown
  HTML file reach.
- /spot:up, /spot:dn (skill)\
  Let the user start spot for the session and stop it.
- mod (mod)\
  Answers for which work takes each comment and reply, and when, as the one part that reaches
  Claude Code's engine.
- worker (agent)\
  Answers for one comment's work, and for all that its thread says.
- main loop (prompt)\
  Keeps the user's talk in the terminal apart from the page's comments, and takes in what each work
  changed.
- scripts (script)\
  Read the repository's files, its tree, and its pull request's diffs from git and GitHub.

Strategies:

- The mod starts a worker of its own for each comment, a subagent in the background, and resumes it
  for each reply. [P2.1]\
  Intent: a comment starts at once, whatever the main loop does, and each step reads only what its
  comment needs.\
  Over: the comment as a prompt of the main loop, as it waited behind the main loop's turns, and
  Claude Code ran no hook of a mod's own on it (issue #209).\
  Over: a fork of the main loop, as it reads the main loop's whole conversation at each step, so it
  costs more and answers later.
- The worker's agent holds what each worker must know of spot and of what the user expects of the
  page. [P4.1]\
  Intent: Claude Code makes an agent's body the subagent's system prompt, so it reaches each worker.
- `/spot:up` tells the main loop of the workers, and the mod adds each worker's handover note to the
  main loop's conversation with no turn. [P2.5]\
  Intent: the main loop neither takes a comment on again nor writes over a worker's change, and
  only the worker knows what it left open.
- The model that the page picks runs the workers, the session's by default. [P7.2]\
  Intent: where a result falls short or speed comes first, the user switches on the page, and the
  main loop keeps its own model.
- The page shows its words in English or Japanese, the one that the user picks or else the
  browser's, and translates a file into that language. [S4]\
  Intent: the user reads the page and the file's prose in one language.
- The page meets each kind of case that Solid 2 has a way for by that way. For a value that comes
  later, it takes a deferred value. For a change of what a holder keeps, it takes a setter given a
  function. For what loads again when the server says that something changed, it takes an async
  computation and its refresh. For what loads once a part first needs it, it takes an async
  computation of its own. For a step that acts on what the page drew, it waits for the page to
  settle. [P8.1]\
  Intent: a developer who knows Solid 2 reads and changes the page by what they know, and Solid
  holds the cases that a hand-written way had to check, such as an answer that comes after a newer
  one was asked for.\
  Over: the hand-written ways that issue #227 names, as each did by hand what one call of Solid 2
  does.\
  Over: the router's query for what loads again on a change, as it loads data for a navigation, and
  a change comes with no navigation.
- The page takes each thread that the server sends into what it holds, matched by id. [P3.1]\
  Intent: a message that didn't change keeps what shows it, so the user's selection, an image, and
  a diagram in it stay while a worker writes on.\
  Over: the thread put whole in place of the one held, as each worker's message then drew every
  message of the open thread anew (issue #227).
- The comment form stays the same one while it's open, and a change to the file's lines moves only
  where it lies. [P3.2]\
  Intent: Claude Code may change the file while the user writes a comment on it.\
  Over: the form made again with its place, as each change of the file then moved the caret to the
  end and committed the input method's text again (issue #227).
- Each piece of the page's state has one holder, which alone writes it and the record that the
  server or the browser keeps of it. The page reads the record only when it first links. When the
  page links again after it lost the link, it sends the server what it holds. [P8.2, P3.4]\
  Intent: a developer finds each piece in one place, and a change made while the link was down
  stays.\
  Over: two holders kept in step by hand, as one written alone then showed a value that the server
  didn't keep.\
  Over: the record read at each link, as it took back each change made while the link was down.
- The server holds the one list of its events, each event's name with the form of its data. The
  page hands each event to the holder of what it says, by one table made from that list. Each holder
  exists from the page's start. [P8.3]\
  Intent: a developer follows each event to its holder in one line, the type check finds an event
  that one side alone changed, and no event comes before what takes it.\
  Over: a listener of each holder on the stream, as a holder that began to listen late lost what
  came before (issue #239).\
  Over: a chain of tests of each event's name, as it dropped an unknown name without a word.
- The server, the mod, the scripts, and the page check each piece of data from outside the code
  where it comes in, by a valibot schema whose type the code takes. Oxlint refuses `as`, `any`,
  and `!` in that code and its tests, and, in all of them but the mod and the mod's tests, any use
  of a value typed `any`, such as what `JSON.parse` gives. The page reads what the server keeps by
  the server's own checks. The plugin carries only the part of valibot that the server, the mod,
  and the scripts name, bundled into `plugins/spot/packages/`, and the page's build takes valibot
  from the page's packages in its place. [P8.5]\
  Intent: a developer of spot trusts each type in its code, as none is taken on someone's word,
  and whoever sent a wrong shape, Claude Code, the page, the server, or a file in `.spot/`, reads
  what to fix. A plugin installs no packages, and the page carries valibot once.\
  Over: a type guard written by hand for each shape, which can drift from its type unseen.\
  Over: the type-aware rules in the mod, as Claude Code's declarations, which type what the engine
  gives the mod, lie outside the repository, so each such value reads as untyped there.

### Sequences

#### S1: a comment answered and fixed beside its place

```mermaid
sequenceDiagram
  actor U as user
  participant P as page
  participant B as server
  participant M as mod
  participant W as worker
  participant S as scripts
  participant L as main loop
  P->>B: asks for the keys that send in the user's prompt, as it asks for the file below (Command) [P7.1]
  U->>P: picks lines or words, or none, and writes a comment (Pick, Comment) [S1]
  P->>B: sends it by those keys (Command) [P1.1]
  M->>B: pulls it (Command) [P2.1]
  opt a work on the same file still runs [P2.2]
    Note over M: holds the comment until that work ends [P2.2]
  end
  M->>W: starts a worker in the background (Comment) [P2.1]
  Note over W: runs on the model that the page picked [P7.2]
  M->>B: says that the comment runs (Thread) [P4.2]
  B-->>P: streams the thread (Event) [P3.1]
  W->>M: writes a first word, then its result (Message) [P4.1]
  M->>B: hands each message on (Message) [P4.1]
  B-->>P: streams the thread, and that the file changed (Event) [P2.4]
  P->>B: asks for the file again (Command) [P2.4]
  M->>S: runs the command (Command) [P2.4]
  S-->>M: the file as it stands (File) [P2.4]
  M->>B: answers with it (File) [P2.4]
  B-->>P: streams the answer, and the open comment form keeps its text (Event) [P3.2]
  alt the work needs the user's choice [P2.3]
    W->>M: asks on a card, then ends (Message) [P2.3]
    U->>P: picks an option, or writes an answer [P2.3]
    P->>B: sends it as a reply (Command, Reply) [P2.3]
    M->>W: resumes the worker in its file's turn (Reply) [P2.2]
  else the work asks to use a tool [P2.3]
    M->>B: asks, and waits for the answer (Message) [P2.3]
    B-->>P: streams the card (Event) [P2.3]
    U->>P: allows or denies, unless the terminal answered first [P2.3]
    P->>B: sends the answer (Command) [P2.3]
    B-->>M: answers its request [P2.3]
  else the user stops the work, or it fails [P4.3]
    U->>P: stops the work [P4.3]
    P->>B: stops the thread's work (Thread) [P4.3]
    M->>W: stops it, or starts none [P4.3]
    M->>B: says how the work ended, and why (Thread) [P4.3]
  end
  W->>M: ends, with its handover note (Handover note) [P2.5]
  M->>L: adds the note, with no turn (Handover note) [P2.5]
  U->>P: resolves the thread [S1]
  P->>B: resolves it (Thread) [S1]
```

Strategies:

- The mod runs one work at a time on each file, in the order that its comments and replies came.
  [P2.2]\
  Intent: two works that change one file at once may write over each other's change, and a unit
  test runs the order where the mod holds it.\
  Over: one work at a time across the repository, as spot then refused the main loop's call to
  start an agent, which Claude Code showed as an error (issue #207).
- A worker writes to its thread only by spot's tool, and the mod finds the thread by the worker that
  calls it. [P4.1]\
  Intent: each message lands in its comment's thread, in order, with nothing matched by words.\
  Over: the report that Claude Code hands on as the worker ends, as it comes once, after all the
  work.
- A worker that needs the user's choice asks it on a card by spot's tool, and ends. [P2.3]\
  Intent: a subagent can't use Claude Code's own question, and a worker that has ended holds back
  no other comment on its file.
- A permission request shows as a card in its thread. Where the terminal shows it too, the first
  answer counts. The mod waits for the answer as the response to its own request to the server.
  [P2.3]\
  Intent: the user answers where they work, and may take minutes. Claude Code counts a hook's own
  waiting against a budget of seconds, but not a request that the hook has in flight.
- Stop and Resolve end a thread's work from the moment the mod takes its comment or reply. [P4.3]\
  Intent: the user often stops a comment right after sending it, and trusts that no worker changes
  the file after that.\
  Over: stopping only a worker that Claude Code had named, as a worker still starting then went on
  to change the file (issue #242).
- A mouse selection of text opens the comment form on its lines at once, and copies its words.
  [P1.1]\
  Intent: the user selects text on the page to comment on it, and the open form takes the keys
  that would copy the text.

#### S2: the pull request's changes reviewed

```mermaid
sequenceDiagram
  actor U as user
  participant P as page
  participant B as server
  participant M as mod
  participant S as scripts
  participant G as git, GitHub
  U->>P: turns to PR [S2]
  P->>B: asks for the pull request's files (Command) [S2]
  M->>B: pulls it (Command) [S2]
  M->>S: runs it (Command) [S2]
  S->>G: asks the pull request's base branch, and what changed since it [S2]
  alt no pull request, or GitHub can't be asked [S2]
    S-->>M: why not [S2]
  else
    S-->>M: each file changed, untracked ones among them (Diff) [S2]
  end
  M->>B: answers with it (Diff) [S2]
  B-->>P: streams the answer, which the page lists or says why not (Event) [S2]
  U->>P: opens a file [S2]
  P->>B: asks for its diff, which goes as the files did (Command, Diff) [S2]
  U->>P: comments on lines of one side, or on a rendered block (Pick, Comment) [P1.1]
  P->>B: sends the comment, on the pull request, which goes on as in S1 (Command) [S2]
  loop each change of a file [P2.4]
    B-->>P: streams the change (Event) [P2.4]
    P->>B: asks for the files again, one request at a time (Command, Diff) [P8.1]
  end
```

Strategies:

- The diff runs from where the branch left the pull request's base branch to the working tree,
  files not yet tracked included, as git on the user's machine reads it. [S2]\
  Intent: the diff starts where GitHub's Files changed starts, and a fix shows the moment Claude
  Code writes it. Neither its commit nor its push needs to come first.\
  Over: the diff that GitHub gives, as a fix would show only after its push.
- A Markdown file shows rendered with its changes marked on it, and any other file as a unified
  diff. [S2]\
  Intent: the user reviews a Markdown file as it reads.\
  Over: the unified diff alone, as it shows a Markdown file's source, not how it reads.
- A paragraph, a heading, or a list item's text that the pull request rewrites shows once in the
  rendered diff, each added and removed word marked where it stands, as the browser segments the
  text's language into words. A table, a code block, a diagram, a block only added or only removed,
  a block rewritten for the most part, and any block while Translate is on show as a removed block
  and an added block. A comment on a block shown once names its lines in the working tree. [S2]\
  Intent: the user reads each changed word in its sentence, Japanese text among them, which puts no
  space between its words. Marks over most of a paragraph read worse than two copies, a translation
  has no place for the words that the pull request changed, and Claude Code makes the fix in the
  working tree.\
  Over: a removed block and an added block for every change, as the user then found a one-word
  change only by comparing the two copies by eye.
- A comment in PR mode says that it's on the pull request. [S2]\
  Intent: Claude Code commits and pushes its fix to the pull request with no word from the user.
- The page asks for the pull request's files one request at a time, and the changes that come
  meanwhile share the next request, by Solid 2's refresh of an async computation. [P8.1, P2.4]\
  Intent: each request reaches GitHub over the network, and one fix writes many files at once.

#### S3: an HTML file reviewed as it looks

```mermaid
sequenceDiagram
  actor U as user
  participant P as page
  participant H as HTML file, with the picker
  participant B as server
  participant O as other sites
  U->>P: opens an HTML file [S3]
  P->>B: asks for the file's address [P5.2]
  B-->>P: an address that holds a key of the file's folder [P5.2]
  P->>H: opens a sandboxed frame at it [P5.2]
  H->>B: loads the file, each start tag marked with its line, the picker first (File) [P1.2]
  H->>B: loads each file of the repository that it names (File) [S3]
  alt the file lies outside the HTML file's folder [P5.2]
    B-->>H: refuses [P5.2]
  else
    B-->>H: the file, sandboxed too (File) [P5.2]
  end
  H->>O: loads what it names there [S3]
  U->>P: turns Point on [S3]
  P->>H: turns Point on [S3]
  U->>H: clicks an element with Point on, or selects text (Pick) [S3]
  H->>P: tells what was picked, with the source that it shows (Pick) [P1.2]
  alt the file's lines changed since [P1.3]
    Note over P: says that the file changed, and opens no form [P1.3]
  else
    Note over P: opens the comment form on the lines of the nearest marked element, as in S1 [P1.2]
  end
  B-->>P: streams a change of the file, or of a file that it loaded (Event) [P3.3]
  P->>H: asks where the user is [P3.3]
  H-->>P: the address's fragment, and how far each element is scrolled [P3.3]
  P->>H: opens a new frame there [P3.3]
```

Strategies:

- An HTML file, and each file that it loads from the server, goes out with a policy that sandboxes
  it with no origin of its own, and that lets only spot's page frame it. [P5.2]\
  Intent: the file works as in a browser, its styles stay off the page's, and its scripts reach
  neither the page, which holds the token, nor spot's API.\
  Over: the frame's own sandbox alone, as the file opened in a tab of its own would then run with
  the page's origin.
- An HTML file reads the repository only in its own folder and the folders under it, at an address
  that holds a key of that folder made from the token. [P5.2]\
  Intent: a script that the file loads from another site reaches only that folder, as a browser
  long kept a local HTML file to its folder.\
  Over: the whole repository, as such a script could then read any of its code.\
  Over: the token in the address, as the file's scripts read their address and could hand it on.
- The server marks each start tag with its line in the source, and puts the picker first, so a pick
  on an element that a script drew names the nearest element that the source holds. [P1.2]\
  Intent: a pick names its place in the source, and the picker hears each event before the file's
  own scripts do.
- The page finds a pick's lines in the source that the frame shows, not in the file as it now
  stands. [P1.3]\
  Intent: the comment lands on the lines that the user saw.
- A click works as in a browser, and picks only while Point is on. A selection needs no Point.
  [S3]\
  Intent: the user turns a deck's slides and follows a link as usual, and picks as with a browser's
  element picker.\
  Over: a pick on each click, as the user could then use nothing of the file that a click works.
- The page and the picker talk by messages to any origin, and each takes only the other's messages
  of the form that it knows. [P5.2]\
  Intent: the frame has no origin to name, and a message of the file's own scripts opens at most
  the comment form.
- A change of the file, or of a file that it loaded, shows in a new frame at the old frame's
  fragment and scroll. [P3.3]\
  Intent: a change of the file's styles or scripts shows too, and the user stays where the file
  keeps its place, such as a deck's slide in its fragment.\
  Over: code for each slide framework, as no general way brings back a slide that a deck keeps in
  its script alone.

#### S4: a file's prose read in the user's language

```mermaid
sequenceDiagram
  actor U as user
  participant P as page
  participant T as browser's storage
  participant B as server
  participant M as mod
  participant K as Claude Haiku
  U->>P: turns on Translate on a Markdown or a text file [S4]
  alt the file's prose is in the page's language already [P6.1]
    Note over P: shows the file as written [P6.1]
  else
    loop each paragraph and heading, a few at a time, down the file [S4]
      P->>T: reads the block's translation (Translation) [P6.1]
      opt the browser keeps none [P6.1]
        P->>B: sends the block, with the page's language (Command) [S4]
        M->>B: pulls it (Command) [S4]
        M->>K: asks for one completion, with no tools (Translation) [P5.3]
        K-->>M: the block in the page's language, or why not (Translation) [S4]
        M->>B: answers with it (Translation) [S4]
        B-->>P: streams the answer (Event) [S4]
        alt a translation came [P6.1]
          P->>T: keeps it (Translation) [P6.1]
        else none came [S4]
          Note over P: leaves the block as written, and says why [S4]
        end
      end
    end
  end
  U->>P: picks a translated block, or selects its words (Pick) [P1.2]
  Note over P: the comment names the block's source lines, and goes on as in S1 [P1.2]
```

Strategies:

- The mod asks Claude Haiku in one completion with no tools, on Claude Code's own credentials, as
  soon as it takes the command. [P5.3, P6.1]\
  Intent: the translation comes soon, even while a turn runs, costs little, and stays out of the
  session's conversation.\
  Over: a subagent, as it starts later, costs more, and shows in the conversation.\
  Over: the browser's own translator, as the user found that it read poorly.
- A file opens as written, and its prose goes to Haiku only once the user turns on Translate.
  [P6.1]\
  Intent: a file that the user never translates costs nothing, and they can always read it as
  written.\
  Over: translating each file in the other language as it opens, as the user then couldn't read it
  as written.
- Only prose goes to Haiku, each block alone, from a Markdown file or any file that the page doesn't
  color as code, and a few blocks at a time down the file. [P1.2, S4]\
  Intent: code, diagrams, formulas, and tables stay exactly as the file holds them, a comment on a
  block names the lines that it comes from, and the top of the file reads first.
- The browser keeps each translation, and the page clears them when its storage is full. [P6.1]\
  Intent: a translation rests on the block's text and the language, not on the review, so it needs
  no route of the server.

#### S5: the review stopped and picked up later

```mermaid
sequenceDiagram
  actor U as user
  participant D as /spot:up, /spot:dn
  participant M as mod
  participant B as server
  participant P as page
  U->>D: /spot:dn [S5]
  D->>M: stops the server [S5]
  M->>B: stops it [S5]
  Note over M: keeps each message and ending of the works that still run [P3.4]
  U->>D: /spot:up, in this session or a later one [S5]
  D->>M: starts the server [S5]
  alt the session was resumed [P3.4]
    M->>B: starts it on the same address, with the same token (Message) [P3.4]
  else
    M->>B: starts it with a new token, and what it kept of the works (Message) [P3.4]
  end
  M-->>D: the page's address [S5]
  D-->>U: the page's address [S5]
  U->>P: opens it, or keeps the page left open [S5]
  P->>B: follows the server's events [S5]
  B-->>P: what the page starts from (Event, Thread, View, Preferences, Session status) [P3.4]
  Note over P: hands each event to the one holder of what it says [P8.3]
  alt the page's first link [P8.2]
    Note over P: takes the view and the preferences from the record [P8.2]
  else a link again [P8.2]
    P->>B: keeps the view and the preferences that it holds (View, Preferences) [P8.2]
  end
```

Strategies:

- While no server runs, the mod keeps what the works say and how they end, and hands the next
  server the works that still run. [P3.4]\
  Intent: a work goes on across `/spot:dn` and `/spot:up`, and the page shows what it wrote and
  how it ended, so the user doesn't send the comment again.\
  Over: failing each work that the last server left under way, as a work that succeeded then showed
  as failed.
- A resumed session starts the server again on the same address, with the same token. [P3.4]\
  Intent: a page left open links to it again.

#### S6: the code kept from others

```mermaid
sequenceDiagram
  participant X as someone else, or another site
  participant B as server
  participant H as HTML file, with the picker
  participant P as page
  X->>B: sends a request [S6]
  alt from another machine [P5.1]
    Note over B: never gets it, as it listens on loopback, or behind a port published to it [P5.1]
  else without the token, or from another address or origin [P5.1]
    B-->>X: refuses it [P5.1]
  end
  H->>B: sends a request to spot's API [S6]
  B-->>H: refuses it, as the frame holds no token [P5.2]
  H->>P: sends a message of the picker's form [P5.2]
  Note over P: opens at most the comment form [P5.2]
```

### Deployment

![spot's deployment](images/deployment.svg)

The user runs `/spot:up` in a Claude Code session in their repository, and opens the address that
it gives in their browser.

Strategies:

- The server is a Bun process of its own, which the mod starts and pulls from. [P2.1]\
  Intent: the mod's engine fetches but listens on nothing, so only a server of its own takes the
  browser's requests.
- The mod reaches the server over a Unix socket that only the user who started the session opens.
  [P5.1]\
  Intent: the side that starts workers and stops the server stays off the network, even where the
  page's port listens on every address of a sandbox.\
  Over: the mod's requests on the page's port, as anyone who reaches that port could send them.
- The token lies after `#` in the page's address, and the page sends it in a header. The server
  takes a request only where it carries the token, with the host and the origin of the address that
  `/spot:up` gave. The one other request that it takes is a shown HTML file's read of its folder.
  [P5.1]\
  Intent: a browser never sends what follows `#`, and sends a header only with the page's own
  requests.\
  Over: a query string, as it goes with every request and into logs.\
  Over: a cookie, as the browser sends it with requests that other sites start.
- The server listens on the loopback address. Inside a Docker Sandbox, it listens on every address,
  and where the user sets an address in Claude Code's environment, it listens on that one.
  [P5.1, P7.3]\
  Intent: only a port published to a sandbox's host needs every address, and spot learns that it
  runs in a sandbox from the environment, with no word from the user.\
  Over: an option in the plugin's manifest, as Claude Code asks for it at each install.
- The server listens on the first free port of ten, and on a port that the system gives only where
  all ten are in use. [P7.3]\
  Intent: the user publishes the ten ports to a sandbox's host once, then opens each page that
  they run there with no other command.\
  Over: one port, as each page after the first would need its own publishing.
- The server keeps the threads and the view in `.spot/` at the repository's top, which ignores
  itself in git, and the preferences in spot's data folder. [P3.4]\
  Intent: the threads and the view belong to one repository, the preferences hold alike in every
  one, and the user's own `.gitignore` stays untouched.
- The page is built ahead into the plugin, and the server hands it to the browser. [S1]\
  Intent: the user gets the page by installing spot, as a plugin installs no packages.

### Directory structure

```text
plugins/spot/                what Claude Code installs for the user
├── skills/                  /spot:up and /spot:dn
├── agents/worker.md         the worker
├── domain/main-loop.md      the main loop
├── hooks/                   the mod
├── scripts/                 the scripts
├── packages/                what the server, the mod, and the scripts carry of valibot
├── server/                  the server
│   ├── events.ts            the list of the server's events
│   └── picker.ts            the picker
└── dist/                    the page, as built from dev/spot/src/
dev/spot/                    what only spot's developers use
├── packages/                the build of plugins/spot/packages/
├── src/                     the page's source
│   ├── layouts/
│   ├── routes/
│   ├── features/
│   │   ├── sheet/           what more than one view or kind shows
│   │   ├── file/            a file, as every kind shows it
│   │   ├── diff/            a diff of the pull request, as every kind shows it
│   │   ├── kinds/           what the page does for one kind of file alone
│   │   │   ├── registry.ts  the kinds, in the order that the page asks them
│   │   │   ├── markdown/
│   │   │   ├── html/
│   │   │   ├── code/
│   │   │   └── text/
│   │   ├── feedback/        the threads and the comment form
│   │   ├── tree/
│   │   ├── session/
│   │   └── about/
│   ├── elements/
│   ├── state/               each piece of the page's state in its holder, but the language
│   │   └── session.ts       the table from each event to its holder
│   ├── api/                 the page's requests to the server
│   └── i18n/                the page's words but each kind's own, and the language
├── tests/                   the unit and E2E tests
└── images/                  this document's figures
```

Strategies:

- The page's folders of what it draws import only from those below them, in the order `layouts/`,
  `routes/`, `features/`, `elements/`, and `state/` and `api/` import none of them. [P8.2, P8.4]\
  Intent: a change to a part reaches only the folders that come before its own in that order, and
  what the page holds and asks of the server stays in one place, apart from each part that draws it.
- `features/file/` and `features/diff/` import neither the other, and what both show lies in
  `features/sheet/`, or, where only one kind shows it, in that kind's folder, in which a file's
  part and a diff's part import neither the other either. [P8.4]\
  Intent: a developer changes how a file shows, or how its diff shows, without reading the other.\
  Over: `features/diff/` importing `features/file/`, as a change of a file's view then reached the
  diff unseen.\
  Over: what both show in `elements/`, as it shows the threads of `features/feedback/`, and
  `elements/` imports no feature.
- Each kind of file has a folder of its own in `features/kinds/`, which holds all that the page
  does for that kind alone, for its file and its diff alike, and imports no other kind's folder.
  `features/kinds/registry.ts` lists the kinds, and `features/file/` and `features/diff/` reach a
  kind only through that list. [P8.6]\
  Intent: a pull request that adds or changes what the page does for one kind holds that kind's
  folder and its line in the list, and no other kind's code.\
  Over: each view branching on the kind, as a pull request for one kind then changed the list of
  kinds and the branches of both views, where two such pull requests clash (issue #258).\
  Over: a folder for the kind in both `features/file/` and `features/diff/`, as a change to one
  kind then spans two folders and two lists.
- The page asks the kinds in the list's order, and the first that takes the file's name holds the
  file, each kind before any that takes a wider set of files. [P8.6]\
  Intent: a kind takes a file by more than its extension, such as code by a language whose grammar
  the page carries, which a Markdown file has too.\
  Over: the kinds' folders found by the build with no list, as which kind holds a file that two
  kinds take would then lie in no one place.
- A kind gives only the parts that it does otherwise than every file, such as a rendered view,
  Translate, or Point. For each part that it leaves out, the views do what they do for every file:
  they show the file's lines as written, colored where the page knows the language, and its diff
  as a unified diff. The views hand each kind, as values and functions, what every kind shares:
  the file's lines, the user's selection, and the opening of the comment form on lines, among
  others. [P8.6, P8.4]\
  Intent: a kind's folder holds only what sets the kind apart, and a change to what every file
  does reaches each kind through what the views hand it.\
  Over: a base that each kind extends, as the page's parts are functions, and `Sheet` and the
  Markdown renderer already take what differs as functions and props, so a base would bring a
  second way of sharing into the page.
- `features/kinds/` imports `features/sheet/` and the folders below `features/`, and neither
  `features/file/` nor `features/diff/`. What a kind uses that a view or another kind uses too,
  such as the prose that both a Markdown file and a text file's Translate show, lies in
  `features/sheet/`, or the views hand it to the kind. A pull request that first gives a second
  kind a part of one kind's folder moves that part there. [P8.6, P8.4]\
  Intent: the views reach the kinds by the list, no import runs back from a kind to a view, and a
  change to one kind's folder reaches no other kind.\
  Over: the second kind importing the first kind's folder, as a change to the first then reached
  the second unseen, and pull requests for the two kinds both changed one folder.\
  Over: a copy of the part in each kind's folder, as the two copies drift apart.\
  Over: a folder in `features/kinds/` for what kinds share, as what more than one part shows then
  lay in two places, and a developer would choose between them.
- The words that only one kind shows, such as Point's label or the notice that a pick lies outside
  the source, lie in that kind's folder, in each language that the page shows, each language's
  words checked against the English as `i18n/` checks the rest. `i18n/` holds the page's other
  words, picks the language, and gives each kind the way to show its words in it. [P8.6, P8.2]\
  Intent: a pull request for one kind's words holds only that kind's folder, and the language
  still lies in one place.\
  Over: every word of the page in `i18n/`, as a pull request for one kind's words then changed the
  dictionaries that every other kind's pull request changes too, where they clash (issue #258).\
  Over: the list gathering each kind's words into the dictionaries of `i18n/`, as `i18n/`, which
  the folders of what the page draws import, would then import `features/`.

## Test strategy

| Check | Test target | Kind | When | Exit criteria or measure |
|---|---|---|---|---|
| Lint | Parts | Quality | During the work | 0 findings. |
| Static analysis | Parts | Quality | During the work | 0 findings. |
| Complexity analysis | Parts | Quality | During the work | Each limit at the default of the tool that checks it. |
| Unit testing | Parts | Quality | During the work | Every case passes. |
| Code coverage | Parts | Quality | During the work | 100% statement (C0) and branch (C1) coverage of the server, the mod, the scripts, and the page's modules that draw nothing, as the user checks on the page what it draws. |
| Data compatibility testing | Parts | Quality | During the work | The server reads, without loss, each kind of record that each earlier version kept in `.spot/` or in spot's data folder. |
| Security testing | Architecture | Quality | During the work | Each request that S6 names is refused. |
| Contract testing | Architecture | Quality | Apart from the work | For each recorded step of Claude Code, GitHub's command-line tool, and the browser, the real thing gives the same result as the double. |
| Scenario testing | Product | Quality | During the work, as each case replays a recorded run of the workers in minutes; and at stages, the user's E2E run in each work that changes a prompt, as only that run checks the prompts | Every case passes, and the user's E2E run of a real comment reaches its result with no stop that a fault caused. |
| Installation testing | Product | Quality | At stages | The README's commands install spot on a fresh system, and `/spot:up` opens the page. |
| Configuration testing | Product | Quality | During the work, as each setting is a case that runs in seconds | Every case passes inside a Docker Sandbox, outside one, and at an address that the user sets. |
| Conformance and compliance testing | Product | Quality | During the work | Claude Code's strict check of the plugin passes. |
