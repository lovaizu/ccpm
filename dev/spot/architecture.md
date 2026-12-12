# spot architecture

## User stories

- S1: the user wants each piece of their feedback on the exact lines or words that they mean, or
  on no file, settled beside where they meant it, with the file shown as fixed, while they go on
  reviewing and sending more.
- S2: the user wants to review what their branch's pull request changes, each fix included the
  moment that it's made.
- S3: the user wants to review an HTML file, such as a slide deck, as it looks and works, and give
  feedback on what they see in it.
- S4: the user wants to read a file's prose written in the other of English and Japanese in their
  own language, and give feedback on what they read.
- S5: the user wants to stop reviewing and pick it up later, in this session or a later one, where
  they left off.
- S6: the user wants their repository to stay unreadable to anyone else, and to any site that a
  file they review loads from.

## Solution strategy

### Principles

spot gives each piece of the user's feedback, with the exact place it's about, to a Claude Code of
its own, and keeps the talk and the fix beside that place, so that the user reviews on without
leaving the page or waiting.

- P1: the place the user means
  - P1.1: each comment carries the lines it's on, the side of a diff that they lie on, and the
    words that the user selected there, so that Claude Code reads what the user means.
  - P1.2: a pick on what the page draws, such as a rendered block, an element of an HTML file, or a
    translated paragraph, names the source lines that it comes from.
  - P1.3: a comment opens only on what the user saw: where the file changed under a pick, no
    comment opens on it.
- P2: no waiting
  - P2.1: each comment and reply starts the moment it's sent, whatever Claude Code is doing in the
    terminal.
  - P2.2: the work on one file goes one at a time in the order sent, and the work on other files
    or on no file goes side by side, so that two changes never write over each other.
  - P2.3: the result reaches the user the moment the file changes, before the check, the commit,
    and the push, and the thread speaks again only where one of those fails.
  - P2.4: a choice or a permission that the work needs is asked in its thread, and nothing else
    waits while it's open.
  - P2.5: the talk in the terminal goes on undisturbed, and learns at its next turn what each work
    on the page changed.
- P3: the user's place kept
  - P3.1: what the page already shows stays as drawn when a message comes or a file changes, the
    user's selection, an image, and a diagram included.
  - P3.2: while the file changes, what the user types stays as they left it, down to the caret and
    the text that an input method still converts.
  - P3.3: a file shown again after a change opens where the user was in it.
  - P3.4: a reload, a stop and start of spot, or a resumed session brings back each open thread, the
    file, and the mode where the user left them, and the works that still run.
- P4: a thread read at a glance
  - P4.1: each message gives the conclusion and one reason in a few plain sentences, in the language
    of the comment.
  - P4.2: each comment shows where its work stands: waiting, doing, or done.
  - P4.3: a work that fails, or that the user stops, says so in its thread, and stops for good, and
    the comment goes again as it is.
- P5: the user's code stays theirs
  - P5.1: only the page that the user opened, on their machine, reaches spot.
  - P5.2: a file that the page shows as it looks runs apart from the page, and reaches only its own
    folder of the repository.
  - P5.3: the repository's text leaves the machine only to Claude Code, which already holds the
    user's work.
- P6: spending only on the user's word
  - P6.1: a file's prose is translated only once the user asks, and each block once in each
    language.
- P7: the way the user already works
  - P7.1: the page sends a comment or a reply by the keys of the user's Claude Code prompt.
  - P7.2: the work on a comment runs on the session's model until the user picks another on the
    page.
  - P7.3: spot asks nothing at its install, and finds where it runs by itself.
- P8: a page that a developer changes by what they know
  - P8.1: the page takes its framework's own way for each thing that the framework has one for, and
    writes none by hand.
  - P8.2: each piece of what the page holds has one holder, and a record kept for a later page is
    read once, where the piece is first needed.
  - P8.3: each event that the server sends reaches the one holder of what it says, and a check finds
    an event that no holder takes.
  - P8.4: the parts that show a file and the parts that show its diff each change without the
    other, and what both show lies in one place.

### Concept model

![spot's concepts of a comment and its work](images/concept-model-work.svg)

![spot's concepts that the browser and the session hand on](images/concept-model-page.svg)

- Thread\
  Holds the talk on one comment, and where its work stands.
- Comment\
  What the user asks, on a place of a file or on no file, with the words that they selected there.
- Reply\
  What the user says next in a thread, an answer to a card among them.
- Message\
  What a work says in its thread, a card that asks the user to choose or to allow among them.
- Work\
  One run of Claude Code on a comment or a reply, from its start to its end.
- Handover note\
  What a work tells the session in the terminal as it ends: what it changed, and what it left
  open.
- File\
  A file of the repository as it stands in the working tree.
- Diff\
  What the branch's pull request changes in a file, with the fixes not yet pushed.
- Command\
  What the user's browser asks of the Claude Code session, such as a comment to work on, a file to
  read, or a block to translate.
- Event\
  What the session tells the browser as it happens, such as a thread or a file that changed, what
  a visit starts from, or the answer to a command.
- Session status\
  What the Claude Code session is doing beside the page: whether a turn runs, the branch it works
  on and that branch's pull request, and how much of its conversation it has used.
- View\
  The file picked and the mode, kept for the next visit.
- Preferences\
  What the user sets for spot, the same in every repository.
- Translation\
  A block of a file's prose in the language that the user reads spot in.

Strategies:

- A comment's lines lie on one side of a diff: removed lines count in the file where the branch
  left its base branch, and added and unchanged lines in the working tree. [P1.1]\
  Intent: a line's number names a line only in its version of the file, so Claude Code counts the
  lines in that version.\
  Over: a selection across both sides, as no one range of line numbers names it.
- A selection over removed and added lines names the lines of the side that the drag starts on,
  and carries the words of both sides. [P1.1]\
  Intent: the comment's lines still lie on one side, and Claude Code still reads every word that
  the user selected.
- A comment keeps its own id when it goes again. [P4.3]\
  Intent: the thread shows one comment where the user sent one.
- The view holds the file picked and the mode for the next visit, and the address in the browser
  holds them during a visit. [P3.4, P8.2]\
  Intent: a reload or a step back shows the same file and mode, and the next `/spot:up` opens where
  the user left off.\
  Over: the address alone, as each `/spot:up` then opened in Local mode.
- A translation is kept by its language, the block's form, and the block's text. [P6.1]\
  Intent: a file opened again, or edited by Claude Code, sends only the blocks that aren't
  translated yet.

### Components

![spot's components in the Claude Code session](images/components-session.svg)

![spot's components in the user's browser](images/components-browser.svg)

- /spot:up, /spot:dn (skill)\
  Let the user start spot for the session and stop it.
- mod (mod)\
  Answers for which work takes each comment and reply, when it starts, and where each comment
  stands, as the one part that reaches Claude Code's engine.
- worker (agent)\
  Answers for its comment's work, and for all that its thread says.
- main loop (prompt)\
  Keeps the user's talk in the terminal off the page's comments, and takes in what each work
  changed.
- scripts (script)\
  Read the repository's files, its tree, and the pull request's diffs for the page, as git and
  GitHub give them.
- server (Bun server)\
  Answers for the threads, and for what of the repository the page and a shown HTML file may reach.
- page (Solid page)\
  Answers for what the user sees and types: each file, its diff, and its threads, and which lines
  each pick names.
- picker (script)\
  Tells the page what the user picked or selected in an HTML file, and where they were in it.

Strategies:

- For each comment and each reply, the mod starts a worker of its own, a subagent in the
  background. [P2.1]\
  Intent: each comment starts as it comes, whatever the main loop is doing, and each step reads
  little and answers in moments.\
  Over: each comment as a prompt of the main loop, as spot 0.3.0 sent it, as comments then waited
  behind the main loop's turns, and Claude Code ran no hook of a mod's own on a prompt that the
  mod sent (issue #209).\
  Over: a fork of the main loop, as it reads the main loop's whole conversation at each step, so it
  costs more and answers later.
- spot's agent `worker` holds what each worker needs to know: what spot is, what the user expects
  of the page, and why. The mod starts each worker as that agent. [P4.1]\
  Intent: Claude Code makes the agent's body the worker's system prompt, so it reaches every worker
  on every version of Claude Code.
- The main loop learns from `/spot:up` what the workers do beside it, and the mod adds each
  worker's handover note to its conversation with no turn. [P2.5]\
  Intent: the main loop neither takes a comment on again nor writes over a worker's change, and
  answers the user from what the workers left. Only the worker knows what it left open.
- The page's choice decides the workers' model, the session's by default. [P7.2]\
  Intent: where a worker's work falls short, or speed comes first, the user switches on the spot,
  and the main loop goes on in its own model.
- The page takes Solid 2's own way for each thing that Solid 2 has one for, and writes none by
  hand: a value that comes later, a copy of a signal's value, a load again on the server's notice
  of a change, and a wait for drawing among them. [P8.1]\
  Intent: a developer who knows Solid 2 reads and changes the page by what they know, and Solid
  holds the cases that a way written by hand had to check, such as a result that comes after the
  page asked for a newer one.\
  Over: the ways written by hand that issue #227 found, as each was made of what one call of Solid
  2 does, which the lint doesn't catch.\
  Over: the router's own loading for the pull request's files and diffs, as it's for data that a
  navigation loads, and these change as the server reports a change, with no navigation.
- The page takes each thread from the server into what it holds matched by id, so a message that
  didn't change keeps what shows it. [P3.1]\
  Intent: a worker writes to its thread many times while the user reads it, and the user's
  selection, an image, and a diagram in a message already shown stay as they were.\
  Over: the thread put whole in place of the one held, as each message from a worker then drew
  every message of the open thread anew (issue #227).
- The comment form stays the same one while it's open, and a change to the file's lines moves only
  where it lies. [P3.2]\
  Intent: Claude Code may edit the file while the user writes a comment on it.\
  Over: the form made again with its place, as each change to the file then made the form anew,
  its caret jumping to the end and the input method's text committed again (issue #227).
- Each piece of the page's state has one holder, which writes the record that the server or the
  browser keeps of it for a later page. The page reads that record only the first time that the
  server tells it what to start from. At a later time, as the link stands again after
  `claude --resume`, it keeps what it holds and sends it to the server again. Where a library
  keeps a value whatever the page does, such as UI SDK's color scheme, the library holds it, and
  the record takes it from there. [P8.2, P3.4]\
  Intent: a developer finds each piece in one place, and no change reaches one copy and leaves
  another behind.\
  Over: two holders kept in step by hand, as spot 0.3.0 did, as one written alone showed one value
  while the server kept another.\
  Over: the record read again each time, as it took back each change that the user made while
  the link was down.
- The server holds the list of events, each name with the form of its data, and sends only an
  event of the list. The page takes the list as the type of what it reads. [P8.3]\
  Intent: the type check finds an event that the server sends and the page doesn't take, or a form
  that changed on one side alone.\
  Over: each event's name as a bare string on both sides, as spot 0.3.0 did, as no type check held
  the two together.
- The page hands each event that the server sends to the one holder of what it says, by one table
  from each name of the server's list. Each holder stands from the page's start, and a command
  waits under its id before it goes. [P8.3]\
  Intent: a developer follows each event to its holder in one line, and no event comes before what
  takes it.\
  Over: a chain of tests of the event's name, as spot 0.3.0 did, as it dropped without a word an
  event whose name it didn't hold.\
  Over: a listener of each holder on the stream, as one added after the stream opened missed what
  came before it, and the page lost a result that came before its waiter (issue #239).

### Sequences

#### S1: a comment settled beside its lines

```mermaid
sequenceDiagram
  actor U as user
  participant P as page
  participant B as server
  participant M as mod
  participant W as worker
  participant L as main loop
  participant S as scripts
  U->>P: selects lines or words of a file, or none, and writes a comment [S1]
  P->>B: sends the comment, with its lines and words (Command, Comment) [P1.1]
  M->>B: pulls the page's commands (Command) [P2.1]
  opt a work on the comment's file still runs [P2.2]
    Note over M: the comment waits in its file's queue, in the order sent [P2.2]
  end
  M->>W: starts one in the background (Comment) [P2.1]
  M->>B: answers where the comment stands (Thread) [P4.2]
  B-->>P: sends the thread (Event, Thread) [P3.1]
  W->>M: writes a first word, then the result once the file changes (Message) [P2.3]
  M->>B: answers with each message (Message) [P4.1]
  B-->>P: sends the thread, and the change to the file (Event, Thread, File) [P3.1]
  P->>B: asks for the file again (Command, File) [S1]
  M->>S: runs the command (Command) [S1]
  S-->>M: the file as it stands (File) [S1]
  M->>B: answers with it (File) [S1]
  B-->>P: sends the result, which the open comment form keeps its text through (Event, File) [P3.2]
  opt the work needs the user's choice [P2.4]
    W->>M: asks on a card, then ends (Message) [P2.4]
    U->>P: picks an option, or writes an answer of their own [P2.4]
    P->>B: sends it as a reply (Command, Reply) [P2.4]
    M->>W: resumes it with the reply, in its file's queue (Reply) [P2.2]
  end
  opt the work asks permission to use a tool [P2.4]
    M->>B: asks, and waits for the answer (Message) [P2.4]
    B-->>P: sends the card (Event, Thread) [P2.4]
    U->>P: allows or denies, unless the terminal answered first [P2.4]
    P->>B: sends the answer (Command) [P2.4]
    B-->>M: the answer to its request [P2.4]
  end
  opt the check, the commit, or the push fails [P2.3]
    W->>M: says so in the thread (Message) [P2.3]
  end
  W->>M: ends, with its handover note (Handover note) [P2.5]
  M->>L: adds the note, with no turn (Handover note) [P2.5]
  opt the user stops the work, or it fails [P4.3]
    U->>P: presses Stop [P4.3]
    P->>B: stop (Command) [P4.3]
    M->>W: stops it, or starts none [P4.3]
    M->>B: how the work ended, and why (Thread) [P4.3]
    B-->>P: sends the thread, with a way to send the comment again (Event, Thread) [P4.3]
  end
  U->>P: presses Resolve [S1]
  P->>B: resolve (Command) [S1]
  B-->>P: sends that the thread is resolved (Event) [S1]
```

Strategies:

- One work at a time on each file, in the order that its comments and replies came, held by a
  queue in the mod. A work may change another file, and the queue holds only its comment's file.
  [P2.2]\
  Intent: two works that change one file at once may write over each other's change, and the mod
  is where a test can run the queue.\
  Over: one change at a time across the repository, as spot 0.3.0 held it by refusing the main
  loop's Agent call, which Claude Code showed as an error (issue #207).
- A worker writes to its thread only by spot's tool, and the mod finds the thread by the worker
  that calls it. [P4.1]\
  Intent: each message lands in its comment's thread, in the order it came, with nothing to match
  by words.\
  Over: the report that Claude Code delivers as the worker ends, as it comes once, after all the
  work.
- A reply goes to the worker of its thread, which takes it in the conversation that it ended with.
  [P2.2]\
  Intent: the worker goes on with what it already read and found, and a short reply such as "yes"
  answers what it last asked.\
  Over: a new worker with the thread so far, as it reads again each file that the first one read.
- A worker that needs the user's choice asks it on a card by spot's tool, then ends. [P2.4]\
  Intent: a subagent can't use Claude Code's own question, and a worker that ends holds nothing
  while the user decides, so no comment on its file waits on the answer.
- A permission request of a worker shows as a card in its thread. Where Claude Code shows the
  terminal's dialog too, the first answer counts, and the card ends once the request no longer
  waits. [P2.4]\
  Intent: the user answers where they work, and the card never asks what no longer waits. A
  worker's request shows no dialog while a hook may still answer it.
- The mod waits for the page's answer to a permission request as the answer to its own request to
  the server, which holds it until the user decides, no longer than Claude Code lets a request
  wait. [P2.4]\
  Intent: the user may take minutes, and Claude Code counts a hook's own waiting against a budget
  of seconds, but not a call that the hook has in flight.\
  Over: the answer through the mod's pull of the page's commands, as the hook would wait on its own
  and run out its budget.
- Stop and Resolve end a thread's work through the mod from the moment it takes the comment or
  reply: one that waits leaves the queue, and one whose worker is still starting stops once Claude
  Code names it. [P4.3]\
  Intent: the user often stops a comment right after sending it, and trusts that no worker changes
  the file after that.\
  Over: stopping only a worker that Claude Code had named, as a stop given while the worker started
  found none, and the worker went on to change the file (issue #242).
- A mouse selection of text on any view opens the comment form at once, on the lines from the first
  that it selects text of to the last, and copies its words to the clipboard at the click that ends
  it. [P1.1]\
  Intent: the user selects text on the page only to comment on it, and the form takes the keys
  that would copy it.\
  Over: leaving a drag's words to copy, as the user then wrote out which words they meant
  (issue #203).

#### S2: the pull request's changes reviewed

```mermaid
sequenceDiagram
  actor U as user
  participant P as page
  participant B as server
  participant M as mod
  participant S as scripts
  participant G as GitHub
  B-->>P: sends the branch and its pull request, as each changes (Event, Session status) [S2]
  U->>P: turns to PR [S2]
  P->>B: asks for the pull request's files (Command) [S2]
  M->>B: pulls it (Command) [S2]
  M->>S: runs it (Command) [S2]
  S->>G: asks the pull request's base branch [S2]
  alt no pull request, or no way to ask GitHub [S2]
    S-->>M: why it can't [S2]
  else
    S-->>M: each file changed since the branch left its base, untracked ones among them (Diff) [S2]
  end
  M->>B: answers with what it got (Diff) [S2]
  B-->>P: sends the result, which the page lists or says why it can't (Event, Diff) [S2]
  U->>P: opens a file [S2]
  P->>B: asks for its diff, which goes as the files did (Command, Diff) [S2]
  Note over P: a Markdown file shows rendered with its diff on it, and any other as a unified diff [S2]
  U->>P: comments on lines of one side, or on a block [P1.1]
  P->>B: sends the comment, which says it's on the pull request, and goes on as in S1 (Command, Comment) [S2]
  loop each change to a file that the server reports [S2]
    B-->>P: sends the change (Event, File) [S2]
    P->>B: asks for the files again, once at a time, the changes meanwhile sharing the next asking (Command, Diff) [S2]
  end
```

Strategies:

- The diff runs from where the branch left the pull request's base branch to the working tree, and
  git on the user's machine reads it. The base branch stands where the remote's stood at the last
  fetch. [S2]\
  Intent: the diff starts where GitHub's Files changed starts, and a fix shows the moment Claude
  Code writes it, before its push.\
  Over: the pull request's diff that GitHub gives, as a fix would show only after its push.
- The diff lists a file that git doesn't track yet, as Local mode does. [S2]\
  Intent: a new file that a fix makes shows the moment Claude Code makes it, before its commit.
- A Markdown file opens rendered with its diff on it, a removed item among the items of its list.
  [S2]\
  Intent: the user reviews a Markdown file as it reads, and a list, such as a changelog, is what a
  pull request changes most.\
  Over: the unified diff alone, as it shows a Markdown file's source, not how the file reads.
- A library of diffs, at a pinned version, draws the unified diff that Source and every file that
  isn't Markdown show, and the threads lie in the page's own lane beside their lines. [S2]\
  Intent: the user reads a change in its context, with the least that serves the review of a file
  with no rendered view. An update of the library may change what the page relies on of it.
- A comment in PR mode says that it's on the pull request's diff. [S2]\
  Intent: Claude Code commits and pushes its fix to the pull request, with no word from the user
  beyond the talk.
- The page asks for the pull request's files no more than once at a time, and the changes that come
  during an asking share the next one. Solid 2's own way to load a value again holds this, so the
  page keeps no queue of its own. [S2, P8.1]\
  Intent: each asking goes to GitHub over the network, and a fix writes many files at once, each of
  which would otherwise start one.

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
  H->>B: reads the file [S3]
  B-->>H: the file, each start tag marked with where it starts, the picker first (File) [P1.2]
  H->>B: reads each file of the repository that it names (File) [S3]
  alt the file lies outside the HTML file's folder [P5.2]
    B-->>H: refuses [P5.2]
  else
    B-->>H: the file, sandboxed too (File) [P5.2]
  end
  H->>O: loads what the file names [S3]
  U->>P: turns Point on [S3]
  P->>H: Point on [S3]
  U->>H: clicks an element, or selects text with Point off [S3]
  H->>P: what was picked or selected, with its marks and the source shown [P1.2]
  alt the file's lines differ from the source shown [P1.3]
    Note over P: a note says the file changed, and no form opens [P1.3]
  else
    Note over P: the comment form opens on the lines of the nearest marked element, and goes on as in S1 [P1.2]
  end
  B-->>P: sends a change to the file, or to a file that the frame loaded (Event, File) [P3.3]
  P->>H: reload [P3.3]
  H->>P: where the user was: the address's # and how far each element is scrolled [P3.3]
  P->>H: opens a new frame there [P3.3]
```

Strategies:

- An HTML file shows in a frame sandboxed by the policy that it's sent with, its scripts and
  pop-ups allowed but no origin of its own, and only spot's page may frame it. Each file that it
  loads from the server goes out with the same policy. [P5.2]\
  Intent: the file shows and works as in a browser, its styles stay off the page's, and what it
  runs reads neither the page, which holds the token, nor spot's API.\
  Over: the frame's own sandbox alone, as the file opened at its address in a tab of its own would
  then run with the page's origin.
- An HTML file loads from the repository only its own folder and the folders under it, at an
  address that holds a key of that folder made from the token. The server lets the frame's
  origin-less requests read that folder, and nothing else. [P5.2]\
  Intent: a script that the file loads from another site reaches only that folder, as a browser
  long kept a local HTML file to its folder.\
  Over: the whole repository, as a script from another site could then read any of its code.\
  Over: the token in the address, as the file's scripts read their address and could hand it on.
- An HTML file loads what it names from other sites, as the user's browser would. [S3]\
  Intent: a file that Claude Code writes may take a slide framework, a diagram's script, or a web
  font from a content delivery network (CDN), and shows as it looks only with them. The sites never
  get the token.
- The server marks each start tag with where it starts in the source, and puts the picker first,
  after the doctype where one leads. An element that a script draws has no mark, so a pick on it
  names the nearest element that the source holds. [P1.2]\
  Intent: an element picked names its place in the source, and the picker hears each event before
  the file's own scripts do.
- The page finds a pick's lines from its marks in the source that the frame shows, read as the
  HTML standard reads it. [P1.3]\
  Intent: the comment lands on the lines that the user saw.\
  Over: the marks read against the file's current lines, as a pick in a frame older than the file
  then opened the form on another element's line while Claude Code edited it.
- A click works as in a browser, and only while Point is on does it pick the element under it,
  which the file's own handlers then don't get. A pick or Esc turns Point off. [S3]\
  Intent: the user turns a deck's slides and follows a link as usual, and picks as with a
  browser's element picker.\
  Over: a pick on each click, as the user could then use nothing of the file that reacts to one.
- A selection in the frame needs no Point, and only the click that ends it tells the page. [S3]\
  Intent: selecting words costs the user no click of the file.\
  Over: telling the page on each click while text stays selected, as a later click, such as on a
  deck's Next, opened the form again on the old words.
- The page and the picker talk by messages sent to any origin, and each side takes only the other
  window's messages of the form it knows. A message of that form from the file's own scripts opens
  at most the comment form and puts its words on the clipboard. [P5.2]\
  Intent: the frame has no origin to name.
- The page shows the file again in a new frame once the server reports a change to it or to a file
  that it loaded, at the frame's `#` and each element's scroll, and the picker keeps scrolling each
  back while the file lays out, until the user's first act. [P3.3]\
  Intent: a change to the file's styles or scripts shows too, and the user stays where the file
  keeps its place, such as a deck's slide in its `#`.\
  Over: code for each slide framework, as no general way brings back a slide that a deck keeps in
  its script alone.

#### S4: a file's prose read in the user's language

```mermaid
sequenceDiagram
  actor U as user
  participant P as page
  participant T as localStorage
  participant B as server
  participant M as mod
  participant K as Claude Haiku
  U->>P: turns on Translate on a Markdown or a text file [S4]
  alt the file's prose is in the page's language, or holds no letter [P6.1]
    Note over P: the file shows as written [P6.1]
  else
    loop each paragraph and heading, a few at a time, down the file [S4]
      P->>T: reads the block's translation (Translation) [P6.1]
      opt the browser keeps none [P6.1]
        P->>B: sends the block, the page's language, and the block's form (Command) [S4]
        M->>B: pulls it (Command) [S4]
        M->>K: asks for one completion, with no tools, even while a turn runs [P5.3]
        K-->>M: the block in the page's language, or why it gives none (Translation) [S4]
        M->>B: answers with it (Translation) [S4]
        B-->>P: sends the result (Event, Translation) [S4]
        alt a translation came [P6.1]
          P->>T: keeps it (Translation) [P6.1]
        else none came, or the link to the session ended [S4]
          Note over P: the block stays as written, and a notice says why, once for each reason [S4]
        end
      end
      Note over P: the translation shows in place of the block's words [P1.2]
    end
  end
  U->>P: presses a translated block, or selects its words [P1.2]
  Note over P: the comment names the block's source lines, carries the words as shown, and goes on as in S1 [P1.2]
```

Strategies:

- The mod asks Claude Haiku in one completion with no tools, on Claude Code's own credentials, the
  moment it takes the command. Each call counts toward the session's cost, which spot's README
  states. [P5.3, P6.1]\
  Intent: the call starts sooner and costs less than a subagent, waits for no turn, and shows
  neither in the session's conversation nor in its list of agents. The file's text goes only to
  Claude Code.\
  Over: a subagent, as it starts later, costs more, and shows in the conversation.\
  Over: the browser's own translator, as the user found its result reading poorly.
- Each file opens as written, and its prose goes to Haiku only once the user turns on Translate in
  the file's header. [P6.1]\
  Intent: the user sometimes reviews a file by its words as written, and a file that they never
  translate costs nothing.\
  Over: translating each file in the other language as it opens, as it left the user no way to read
  a file as written.
- The page takes a file as Markdown or HTML by its extension, as code where it colors the file's
  language, and as text otherwise, and each file in plain ink has Translate. [S4]\
  Intent: one choice decides whether the page colors a file and whether its prose translates, and
  the user reads each file in plain ink as text.\
  Over: `.txt` files alone, as they left a log file and a file with no extension as written.
- Only prose goes to Haiku, each block alone: each paragraph and heading of a Markdown file, and
  each paragraph of a text file, which shows by its paragraphs while Translate is on. [P1.2]\
  Intent: what the user reviews of code, diagrams, formulas, and tables is exactly what the file
  holds, and a comment on a translated block names the lines that it comes from.
- The page asks for a few blocks at a time, in the order that the file reads. [S4]\
  Intent: the top of the file reads in the page's language first, and a long file sends no burst
  that the API's rate limit turns away.
- The browser's localStorage keeps each translation beyond the page's life, and the page clears
  them where the browser's storage for it is full. [P6.1]\
  Intent: a translation rests on the block's text and the page's language, not on the work that
  `.spot/` keeps, so the browser keeps it with no route of the server.

#### S5: the review stopped and picked up later

```mermaid
sequenceDiagram
  actor U as user
  participant D as /spot:up, /spot:dn
  participant M as mod
  participant B as server
  participant P as page
  U->>D: /spot:dn [S5]
  D->>M: calls the tool that stops the server [S5]
  M->>B: stops it [S5]
  Note over M: keeps each message, state, and ending of the works that still run [P3.4]
  U->>D: /spot:up, in this session or a later one [S5]
  D->>M: calls the tool that starts the server [S5]
  alt the session was resumed [P3.4]
    M->>B: starts it on the same address, with the same token (Message) [P3.4]
  else
    M->>B: starts it with a new token, and what it kept of the works that still run (Message) [P3.4]
  end
  M-->>D: the page's address [S5]
  D->>U: the page's address [S5]
  U->>P: opens it, or keeps the page left open [S5]
  P->>B: follows the server's events [S5]
  B-->>P: what the page starts from: the threads, the view, the preferences, and the session's status (Event, Thread, View, Preferences, Session status) [P3.4]
  alt the page's first start [P8.2]
    Note over P: takes the view and the preferences from the record [P8.2]
  else a later one, as the link stands again [P8.2]
    P->>B: keeps the view and the preferences that it holds (View, Preferences) [P8.2]
  end
```

Strategies:

- While no server runs, the mod keeps each message, state, and ending that goes to the page, and
  hands the next server the works that still run. A work that the session lost still shows as
  failed. [P3.4]\
  Intent: a comment's work goes on across `/spot:dn` and `/spot:up`, and the page shows what it
  wrote meanwhile and how it ended, so the user doesn't send the comment again.\
  Over: failing each work that the last server left under way, as it showed a work that succeeded
  as failed.
- `claude --resume` starts the server again on the same address and port, with the same token.
  [P3.4]\
  Intent: a page left open links to the server again.\
  Over: a new token, as the open page would carry it no longer.

#### S6: the repository kept from others

```mermaid
sequenceDiagram
  participant X as someone else, or another site
  participant B as server
  participant H as HTML file, with the picker
  participant P as page
  X->>B: a request [S6]
  alt from another machine [P5.1]
    Note over B: it never arrives, as the server listens on the loopback address, or behind a port published to the host's loopback [P5.1]
  else without the token, or from another address or origin [P5.1]
    B-->>X: refused [P5.1]
  end
  H->>B: a request to spot's API [S6]
  B-->>H: refused, as the frame holds no token [P5.2]
  H->>P: a message of the picker's form [P5.2]
  Note over P: opens at most the comment form, and puts its words on the clipboard [P5.2]
```

### Deployment

![spot's deployment](images/deployment.svg)

The user types `/spot:up` in a Claude Code session in their repository, and opens the address that
it gives in their browser.

Strategies:

- The server is a Bun process of its own, and the mod pulls from it. [S1]\
  Intent: the mod's engine can fetch but has nothing that listens, so the mod can't take a request
  from the browser.
- The mod reaches the server over a Unix socket that only the user who started the session can
  open. [P5.1]\
  Intent: the mod's side, which starts workers and stops the server, stays off the network, even
  where the page listens on every address inside a Docker Sandbox.\
  Over: the mod's requests on the page's port, as anyone who reaches that port could try them.
- The token sits after `#` in the address, and the page sends it in a header. The server takes a
  request only with a `Host` and an `Origin` of the exact address that `/spot:up` gave, or the
  origin-less read of a shown HTML file's folder. [P5.1]\
  Intent: a browser never sends the part after `#`, so the token stays out of request lines and
  logs, and a header goes only with requests that the page's own code makes.\
  Over: a query string, as it goes with every request.\
  Over: a cookie, as the browser sends it with requests that other sites start.
- The server listens on the loopback address, and on every address only where the session runs
  inside a Docker Sandbox. [P5.1, P7.3]\
  Intent: only port publishing to a sandbox's host needs every address.
- The server listens on the first free port of a range of ten, and on a port that the system gives
  only where all ten are in use. [P7.3]\
  Intent: the user publishes the ten ports to a sandbox's host once, and then opens each page that
  they run there at once with no other command.\
  Over: one port of spot's own, as each page after the first would need a new publishing.\
  Over: a port that the user sets, as it asks the user what spot can pick.
- Inside a Docker Sandbox, `/spot:up` gives the command that publishes the ports only where the
  server listens on every address, and otherwise says why the host's browser can't open the page.
  [P7.3]\
  Intent: a published port reaches the sandbox's network interface, never its loopback.\
  Over: the command on every address, as spot 0.1.0 gave it, and the user ran it to no end.
- The user sets another address in Claude Code's environment, and spot asks nothing at its
  install. [P7.3]\
  Intent: spot finds the address without the user where it reads the environment right.\
  Over: options in the plugin's manifest, as Claude Code asks for them at each install, even one
  with a default.
- The server keeps the threads and the view in `.spot/` at the repository's top, with a
  `.gitignore` of its own, and the preferences in spot's data folder. [P3.4]\
  Intent: the threads and the view belong to one repository, so the next `/spot:up` there goes on
  where the user left off, and the preferences hold in every repository alike.\
  Over: a line in the user's `.gitignore`, as it changes the user's repository.

### Directory structure

```text
plugins/spot/              what Claude Code installs for the user
├── skills/                /spot:up and /spot:dn
├── agents/worker.md       the worker
├── domain/main-loop.md    the main loop
├── hooks/                 the mod
├── scripts/               the scripts
├── server/                the server
│   ├── events.ts          the list of events that the server sends the page
│   └── picker.ts          the picker
└── dist/                  the page, as built from dev/spot/src
dev/spot/                  what only spot's developers use
├── src/                   the page's source
│   ├── layouts/
│   ├── routes/
│   ├── features/
│   │   ├── sheet/         what a file's view and its diff both show
│   │   ├── file/          a file in Local mode
│   │   ├── diff/          a file's diff in PR mode
│   │   ├── tree/          the file tree
│   │   ├── session/       the header's parts of the session
│   │   ├── feedback/      the lane of threads and the comment form
│   │   └── about/
│   ├── elements/
│   ├── state/             each piece of the page's state in its one holder, but its language
│   │   └── session.ts     what hands each server event to its holder
│   ├── api/               the page's requests to the server
│   └── i18n/              the page's words in English and Japanese, and the language it shows
├── tests/                 the unit and E2E tests
└── images/                this document's figures
```

Strategies:

- `features/file/` and `features/diff/` import neither the other, and what both show lies in
  `features/sheet/`, which both import. The file tree, which the layout shows beside the sheet in
  both modes, lies in `features/tree/`, and the image of the repository that a file and a thread's
  message both show lies in `elements/`. [P8.4]\
  Intent: a developer changes how a file shows, or how a diff shows, without reading the other, and
  finds what both show in one place.\
  Over: `features/diff/` importing `features/file/`, as a change to a file's view then reached the
  diff unseen.\
  Over: what both show in `elements/`, as the sheet shows the lane of threads of
  `features/feedback/`, and the lint keeps `elements/` from importing a feature.

## Test strategy

| Check | Test target | Kind | When | Exit criteria or measure |
|---|---|---|---|---|
| Lint | Parts | Quality | During the work | 0 findings. |
| Static analysis | Parts | Quality | During the work | 0 findings of mismatched types, unused code, copied code, or import cycles. |
| Complexity analysis | Parts | Quality | During the work | Each limit of a function at the default of the tool that checks it. |
| Unit testing | Parts | Quality | During the work | Every case passes. |
| Code coverage | Parts | Quality | During the work | 100% statement (C0) and branch (C1) coverage of the server, the mod, the scripts, and the page's code apart from what it draws, which the user checks on the page. |
| Data compatibility testing | Parts | Quality | During the work | The server reads, without loss, each kind of record that each earlier version kept in `.spot/` or in spot's data folder, the preferences among them. |
| Security testing | Architecture | Quality | During the work | Each request that S6 names is refused. |
| Contract testing | Architecture | Quality | Apart from the work | For each recorded step of Claude Code, its workers, and GitHub's command-line tool, the real thing gives the same result as the double. |
| Scenario testing | Product | Quality | During the work, as each case replays a recorded work in minutes. The user's E2E run comes at stages, once the unit tests pass, in each work that changes the worker's or the main loop's prompt, as only that run checks the prompts | Every case passes, and the user's E2E run of a real comment reaches its result with no stop that a fault caused. |
| Installation testing | Product | Quality | Apart from the work | The README's commands install spot on a fresh system, and `/spot:up` opens the page. |
| Configuration testing | Product | Quality | During the work | Every case passes inside a Docker Sandbox and outside one, and at an address that the user sets. |
| Conformance and compliance testing | Product | Quality | During the work | Claude Code's strict check of the plugin passes. |
