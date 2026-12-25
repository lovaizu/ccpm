# spot architecture

## User stories

- S1: the user wants their feedback on the exact lines or words that they mean, or on no file,
  answered and fixed beside where they meant it, while they read on and send more.
- S2: the user wants to review what their branch's pull request changes, with each fix in it the
  moment that it's made.
- S3: the user wants to review an HTML file, such as a slide deck, as it looks and works, and give
  feedback on what they see.
- S4: the user wants to read the prose of any file, and of its diff, in their own language, English
  or Japanese, from top to bottom as if it had been written in that language for them, and give
  feedback on what they read.
- S5: the user wants to stop reviewing and pick it up later, in this session or a later one, where
  they left off.
- S6: the user wants their code to reach no one else, and no site that a file they review loads
  from.
- S7: the user wants each piece of feedback that they give on the page followed in every later
  answer, without giving it again.
- S8: the user wants to talk in the terminal about what they said on the page, without telling it
  again.
- S9: the user wants to read a JSON file of any shape as a document, without reading braces and
  quotes, and give feedback on any part of it.

## Solution strategy

### Principles

spot hands each comment, with the exact place that it's on and all that the page has said so far,
to a Claude Code worker of its own, and keeps the talk and the fix beside that place on the page, so
that the user reviews on without waiting, leaving the page, or saying a thing twice.

- P1: the exact place
  - P1.1: each comment carries the lines that it's on, in the version of the file that the user
    saw, with the words that they selected there.
  - P1.2: a pick on what the page draws, such as a rendered block, an element of an HTML file, or a
    translation, names the source lines that it comes from. A pick on a part of a JSON file
    names that part's path in the JSON, such as `values[2]`, beside its lines.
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
  - P2.5: the terminal's session goes on undisturbed, and learns at its next turn what was said on
    the page and what each work changed.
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
  - P5.2: a file shown as it looks runs apart from the page.
  - P5.3: what spot itself sends of the repository's text goes only to Claude Code.
- P6: spending only on the user's word
  - P6.1: a file's prose is translated only once the user asks, and each block of it only until its
    whole translation came, for each way that the file shows, each language, and each model that the
    user picks for it, so that a change of the file has only what changed translated again.
- P7: the way the user already works
  - P7.1: a comment or a reply goes by the keys that send in the user's Claude Code prompt.
  - P7.2: the works run on the session's model until the user picks another on the page.
  - P7.3: spot asks nothing as it installs, and finds by itself where it runs.
  - P7.4: a file's prose is translated by the model that the user picks for it on the page, a pick
    apart from the works' model, and until they pick, by the one that reads most naturally.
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
- P9: said once
  - P9.1: the terminal's session knows all that was said on the page, as it's said.
  - P9.2: each work is given all that was said on the page up to the moment that it starts or goes
    on, and nothing of the terminal's conversation.
  - P9.3: what was said on the page lasts as long as the working tree that it was said in.

### Concept model

![spot's concepts of a comment and its work](images/concept-model-review.svg)

![spot's concepts that the page and the session hand on](images/concept-model-handoffs.svg)

![spot's concepts of what was said on the page](images/concept-model-said.svg)

- Pick\
  The lines that the user points at or selects, with the words selected, named in the version of
  the file that they saw, and with the part's path where it's on a part of a JSON file.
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
- Review\
  All that was said on the page in the working tree, the resolved threads' talk among it, which
  each comment's work starts with.
- File\
  A file of the repository as the working tree holds it.
- Diff\
  What the branch's pull request changes in one file, with the fixes not yet pushed.
- Command\
  What the page asks of the session, such as a comment to work on, a file to read, or a passage
  to translate.
- Event\
  What the session tells the page as it happens: a thread or a file that changed, the answer to a
  command or a part of it, or what the page starts from.
- Session status\
  What the session does beside the page: whether a turn runs, its branch and that branch's pull
  request, and how much of its conversation it has used.
- View\
  The file and the mode that the user stands in, kept for the next visit.
- Preferences\
  What the user sets on the page, alike in every repository.
- Translation\
  One block of a file in the page's language, its prose translated by one model: a paragraph, a
  heading, or a table's cell of a rendered Markdown file, a text that a rendered HTML file draws, or
  a run of whole lines of a file's source.
- Names\
  What each thing that a file tells of is called in the page's language, and how each label that
  opens lines in several places, such as `Note:`, is worded, so that every translation of the file
  says it the same, whichever model writes it.

Strategies:

- A pick on a diff lies on one side of it: a removed line counts in the file where the branch left
  its base branch, and an added or unchanged line in the working tree. A selection over both sides
  takes the side where it starts, with the words of both. [P1.1]\
  Intent: a line's number names a line only in its version of the file, and Claude Code reads every
  word that the user selected.\
  Over: one range across both sides, as no range of line numbers names it.
- A pick on a part of a JSON file names the part's path in the JSON beside its lines. [P1.2]\
  Intent: Claude Code changes the very value that the user meant, which a JSON file names by its
  path.\
  Over: the lines alone, as one line of a JSON file may hold many values.
- The view keeps the file and the mode for the next visit, and the page's address holds them during
  a visit. [P3.4]\
  Intent: a reload or a step back shows the same file and mode, and the next `/spot:up` opens where
  the user left off.\
  Over: the address alone, as each `/spot:up` then opened in Local mode.
- A translation is found by its file, its language, its model, the block's text, the way that spot
  asks either model for translations, and whether the view renders the file or shows its source. A
  file's names are found by the file, the language, and the way that spot asks for names.
  [P6.1, P7.4, S4]\
  Intent: a file opened again, or changed by Claude Code, sends only the blocks that the picked
  model hasn't translated yet, a pick changed back shows what that model wrote with nothing sent
  again, and no translation asked for in an earlier way stands among the new ones.\
  Over: the block's text without its file, as a block that two files hold would then stand in one
  of them by the other's names.
- A review holds each thread from its comment on, and a thread that the user resolves leaves the
  page but stays in the review. [P9.2]\
  Intent: feedback given in a resolved thread still holds for each later comment.\
  Over: the thread let go as it's resolved, as each later worker then knew nothing of its feedback,
  and the user gave the same feedback again in each thread (issue #298).
- A working tree holds one review, which nothing clears by itself. [P9.3]\
  Intent: each piece of feedback holds for every later comment on the work that the working tree
  is for, and a working tree of its own for each pull request gives each pull request a review of
  its own.\
  Over: a review for each conversation of the session, as a `/clear` or a new session within the
  same work then dropped the feedback given, and the user gave it again.

### Components

![spot's components in the user's browser](images/components-browser.svg)

![spot's components in the Claude Code session](images/components-session.svg)

- page (Solid web app)\
  Answers for what the user sees and types, and for the lines that each pick names, with the path
  of a part of a JSON file.
- picker (script)\
  Tells the page what the user picked in an HTML file, and where they were in it, and shows the
  file's text in the page's language once the user turns on Translate.
- server (Bun server)\
  Answers for the threads that the page shows and the review that they make, and for what of the
  repository the page and a shown HTML file reach.
- /spot:up, /spot:dn (skill)\
  Let the user or Claude start spot for the session and stop it.
- mod (mod)\
  Answers for which work takes each comment and reply, and when, and for what the session and each
  worker read of the page, as the one part that reaches Claude Code's engine.
- worker (agent)\
  Answers for one comment's work, as the feedback of the review asks, and for all that its thread
  says.
- main loop (prompt)\
  Keeps the user's talk in the terminal apart from the page's comments, and takes in what was said
  on the page and what each work changed.
- scripts (script)\
  Read the repository's files, its tree, and its pull request's diffs from git and GitHub.

Strategies:

- The mod starts a worker of its own for each comment, a subagent in the background, given the
  comment and the review alone, and resumes it for each reply. [P2.1, P9.2]\
  Intent: a comment starts at once, whatever the main loop does, and each step reads only its
  comment and what was said on the page.\
  Over: the comment as a prompt of the main loop, as it waited behind the main loop's turns, and
  Claude Code ran no hook of a mod's own on it (issue #209).\
  Over: a fork of the main loop, as it reads the main loop's whole conversation at each step, so it
  costs more and answers later.
- The worker's agent holds what each worker must know of spot and of what the user expects of the
  page. [P4.1]\
  Intent: Claude Code makes an agent's body the subagent's system prompt, so it reaches each worker.
- `/spot:up` tells the main loop of the workers. The mod adds to the main loop's conversation, with
  no turn, each comment and reply as it takes it, each message as a worker writes it, and each
  worker's handover note. [P2.5, P9.1]\
  Intent: the main loop knows what was said on the page when the user talks in the terminal,
  neither takes a comment on again nor writes over a worker's change, and only the worker knows
  what it left open.\
  Over: the handover notes alone, as the main loop then held three lines of each work and none of
  the feedback that the user gave (issue #298).\
  Over: the main loop reading the threads once the user asks of the page, as it then knows nothing
  of the page until it thinks to ask.
- The server keeps the review, and the mod takes it from the server as it starts or resumes a
  work. The mod alone words what was said on the page for Claude Code. [P9.1, P9.2]\
  Intent: the review lies with the threads that it holds, work held behind another work on its file
  still gets the feedback given while it waited, and the main loop and each worker read the same
  words.\
  Over: the review added as the server takes the comment, as a comment that waited behind another
  work on its file then missed the feedback given meanwhile, which is the feedback that it needs
  most.
- The mod adds the review whole to the main loop's conversation, with no turn, as each of the
  session's conversations starts, or as `/spot:up` starts the server where none ran then. [P9.1]\
  Intent: only the mod hears from Claude Code that a conversation starts, and the main loop knows
  from its start the talk that each later worker is given.
- The model that the page picks runs the workers, the session's by default. [P7.2]\
  Intent: where a result falls short or speed comes first, the user switches on the page, and the
  main loop keeps its own model.
- The page shows its words in English or Japanese, the one that the user picks or else the
  browser's, and translates the prose of a file or a diff into that language. [S4]\
  Intent: the user reads the page and the file's prose in one language.
- The page is built on Solid 2, and meets each case that Solid 2 has a way for by that way. [P8.1]\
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
- The server holds the one list of its events, each with the form of its data, and the page hands
  each event to its holder by that list, each holder there from the page's start. [P8.3]\
  Intent: a developer follows each event to its holder at once, the type check finds an event that
  one side alone changed, and no event comes before what takes it.\
  Over: a listener of each holder on the stream, as a holder that began to listen late lost what
  came before (issue #239).\
  Over: a chain of tests of each event's name, as it dropped an unknown name without a word.
- Each part checks each piece of data from outside the code where it comes in, by a valibot
  schema whose type the code takes, and the linter refuses a type taken on the code's word. [P8.5]\
  Intent: a developer of spot trusts each type in its code, and whoever sent a wrong shape reads
  what to fix.\
  Over: a type guard written by hand for each shape, which can drift from its type unseen.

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
  M->>B: asks for the review as it stands (Review) [P9.2]
  B-->>M: the review (Review) [P9.2]
  M->>W: starts a worker in the background (Comment, Review) [P2.1, P9.2]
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
    M->>B: pulls it (Command) [P2.1]
    Note over M: holds the reply until its file's turn [P2.2]
    M->>B: asks what was said in other threads since the worker last heard (Review) [P9.2]
    B-->>M: that talk (Review) [P9.2]
    M->>W: resumes the worker (Reply, Review) [P9.2]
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
- A block of prose that the pull request changes in part shows once, each changed word marked
  where it stands, and any other changed block shows as a removed block and an added one. A comment
  on a block shown once names its lines in the working tree. [S2]\
  Intent: the user reads each changed word in its sentence, where word marks read better than two
  copies, and Claude Code makes the fix in the working tree.\
  Over: a removed block and an added block for every change, as the user then found a one-word
  change only by comparing the two copies by eye.
- A comment in PR mode says that it's on the pull request. [S2]\
  Intent: Claude Code commits and pushes its fix to the pull request with no word from the user.
- The page asks for the pull request's files one request at a time, and the changes that come
  meanwhile share the next request. [P2.4]\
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
  B-->>P: an address that holds a key of the file's folder [S6]
  P->>H: opens a sandboxed frame at it [P5.2]
  H->>B: loads the file, each start tag marked with its line, the picker first (File) [P1.2]
  H->>B: loads each file of the repository that it names (File) [S3]
  alt the file lies outside the HTML file's folder, or is hidden in it or on Vite's list [S6]
    B-->>H: refuses [S6]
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
  that holds a key of that folder made from the token. [S6]\
  Intent: a script that the file loads from another site reaches only that folder, as a browser
  long kept a local HTML file to its folder.\
  Over: the whole repository, as such a script could then read any of its code.\
  Over: the token in the address, as the file's scripts read their address and could hand it on.
- Within that folder, the server refuses each file whose path from there holds a name that starts
  with a dot, and each that Vite's development server refuses by default, such as a `.pem` key,
  whether the HTML file asks for it by its own name or through a link. [S6]\
  Intent: fewer files that the user never meant to show reach the file's scripts, and an HTML file
  in a hidden folder, such as `.vitepress/dist/`, still opens with the files beside it. Express,
  Jupyter Server, and h5bp's nginx settings leave out hidden files as a whole too.\
  Over: only the files that Vite refuses, as a list of names misses hidden files that hold what the
  user never meant to show.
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
  the comment form, or, while Translate is on, a translation of the text that it hands.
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
  participant H as HTML file, with the picker
  participant T as browser's storage
  participant B as server
  participant M as mod
  participant K as Claude Sonnet, Claude Haiku
  U->>P: turns on Translate on a file or a diff [S4]
  alt a rendered HTML file [S4]
    P->>H: asks for the text that the frame draws [S4]
    H-->>P: each text outside code blocks, SVG, math, form fields, and the like, its scripts' among them [S4]
  else a rendered Markdown file or diff [S4]
    Note over P: takes each paragraph, each heading, and each table cell that holds prose as a block [S4]
  else any other view of a file or a diff [S4]
    Note over P: joins the lines of each wrapped passage of prose in the source, in a diff each side's file, into one, cuts the source into runs of whole lines, and takes each run that holds a letter as a block [S4]
  end
  alt a rendered file whose prose is mostly in the page's language already [P6.1]
    Note over P: shows the file as written [P6.1]
  else
    P->>T: reads each block's translation by the picked model, and the file's names (Translation, Names) [P6.1, P7.4]
    Note over P: puts the blocks that the browser keeps no such translation of into passages in their order down the file or the diff, the first one short, and shows on Translate that translations are on their way until the last one comes [P6.1, S4]
    par where a passage is to go and the browser keeps no names of the file [S4]
      P->>B: asks for the names, with the whole file and the page's language (Command, File) [S4]
      M->>B: pulls it (Command) [S4]
      M->>K: asks Claude Sonnet for them, whichever model is picked (Command, File) [P5.3, S4]
      K-->>M: the names, or why not (Names) [S4]
      M->>B: answers with it (Names) [S4]
      B-->>P: streams the answer (Event, Names) [S4]
      opt the names came [S4]
        P->>T: keeps them (Names) [P6.1]
      end
    and each passage, the first at once or ahead of all that wait, and the others side by side once the first one's first translation came, or it ended, and the names came or failed [S4]
      P->>B: sends the passage, with the whole file, the names that the browser keeps, the page's language, and the picked model (Command, File, Names) [S4]
      M->>B: pulls it (Command) [S4]
      M->>K: asks the picked model for one completion, with no tools, its reply in a set shape, given what came with the passage, each block, or each line of a run, with its number (Command, File, Names) [P5.3, P7.4]
      loop each block, each line of one with hard line breaks, or of a run each piece of its prose, as the model writes it [S4]
        K-->>M: the block's or the line's number and its translation, or the piece's line's number, the prose as written, and its translation (Translation) [S4]
        M->>B: hands it on once it's whole (Translation) [S4]
        B-->>P: streams it (Event, Translation) [S4]
      end
      K-->>M: the reply's end, or why it broke off [S4]
      M->>B: answers with it, or with what in an ended reply is out of the set shape [S4]
      B-->>P: streams the answer (Event) [S4]
      P->>T: keeps the translation of each block that the reply didn't leave short, a run's only where nothing in the reply was out of the set shape, as the model's that wrote it (Translation) [P6.1]
      opt a reply that ended in its set shape, but left out a part of what it was asked for [S4]
        P->>B: sends the blocks left short alone, with what went with the passage, and asks that the model plan first (Command, File, Names) [P6.1, S4]
        Note over P, K: go on with them as with a passage, but ask for nothing a third time [P6.1, S4]
      end
      opt a block that still lacks a part of its translation [S4]
        Note over P: leaves that part as written, and says why [S4]
      end
    and each translation, a kept one at once, and a new one as it comes [S4]
      alt a rendered HTML file [S4]
        P->>H: hands the translation, with the text that it replaces (Translation) [S4]
        Note over H: puts the translation in its text's place [S4]
        opt a translation that leaves out, adds, or renames an element of its text, even with a heading's own tag around it taken off and its marks of Markdown read as the tags that they stand for [P1.2]
          Note over H: leaves that text as written [P1.2]
        end
      else
        Note over P: puts each translation of a run in its prose's place in the line [S4]
        opt a piece whose prose isn't in the line that it numbers, but in one other line alone of the passage [S4]
          Note over P: puts its translation in that other line [S4]
        end
        opt a piece whose prose is in neither, or stands in its line more often than the model translated it, or whose translation is blank for a sentence, holds a line break, lacks a value that the code fills in, or changes more of a strict JSON file's line than the text of its string values [P1.2]
          Note over P: leaves that line as written [P1.2]
        end
        Note over P: lays each joined line's translation over the lines that it was joined from [P1.2]
        Note over P: draws the translation in the kind's own view, each line of a diff from its side's translation [S4]
      end
    end
  end
  U->>P: picks a translated part, or selects its words (Pick) [P1.2]
  Note over P: the comment names the same lines, and a JSON part's path, as on the file as written, and goes on as in S1 [P1.2]
  opt the user wants the other model's translation [P7.4]
    U->>P: picks Claude Sonnet or Claude Haiku beside Translate [P7.4]
    P->>B: keeps the pick (Preferences) [P7.4]
    Note over P: while Translate is on, goes on from the picked model's translations that the browser keeps, as above [P6.1]
  end
```

Strategies:

- The user picks Claude Sonnet or Claude Haiku for the translation beside Translate, wherever a
  file or a diff offers it. The pick shows before they turn Translate on, holds for every file as a
  preference of its own, and is Sonnet until they pick. [P7.4]\
  Intent: the user weighs how a translation reads against what it costs, for what they're reading,
  and knows which model they're about to spend on.\
  Over: every translation by Sonnet, as on the page on 2026-12-24 the whole of this document cost
  about $0.49 by it, and about $0.08 by Haiku, with Sonnet's list of the names in it.\
  Over: every translation by Haiku, as its sentences make sense but read stiffly.\
  Over: the pick of the workers' model for both, as a user who takes Haiku for a cheap translation
  would then have it make their fixes too.
- The mod asks the model for each passage, and for a file's names, in one completion with no tools,
  on Claude Code's own credentials, as soon as it takes the command. [P5.3, S4]\
  Intent: the translation comes soon, even while a turn runs, and stays out of the session's
  conversation.\
  Over: a subagent, as it starts later, costs more, and shows in the conversation.\
  Over: the browser's own translator, as the user found that it read poorly.
- The mod reads the reply as the model writes it, and hands on each block, or each piece of a run's
  prose, once it's whole, as a part of the answer to the page's command. The answer itself then says
  only that the reply ended, what in an ended one is out of the set shape, or why it broke off. The
  page shows each part as it comes. [S4]\
  Intent: the user reads the top of the file while the model still writes the rest, and what came
  before a reply broke off stays.\
  Over: each passage once its reply is whole, as the first translation of a slide deck of 27 lines
  then came after 17 seconds by Sonnet and 45 by Haiku.\
  Over: the reply's text handed on as it comes, as the page would then have to know the shape that
  the mod asked the model for.
- Both models answer at low effort. [P7.4, S4]\
  Intent: the user understands either model's translation at the first read, for the least wait and
  cost that gives it.\
  Over: the default effort for Sonnet, as on this document's opening it then took 40 seconds in
  place of 19, and cost more than twice as much, where low effort already read naturally.\
  Over: medium effort for Haiku, as on spot's README on 2026-12-24 it took 33 seconds in place of
  19, and left out a block.\
  Over: a second pass by Haiku over its own draft, as the user would wait longer for a text that
  read hardly better in the trial.
- The mod asks the model to write a passage's reply straight away, with no planning first. It lets
  the model plan where the page asks once more for what a reply left out, and for the names. [S4]\
  Intent: the user starts to read sooner, what the first reply left out comes while they read the
  rest, and the names stay ones that a reader knows.\
  Over: a model that plans each passage first, as Haiku's first translation of spot's README then
  came after about 12 seconds in place of about 3 on 2026-12-25. It left 12 of the 227 lines of
  prose in English in place of 48, but asking once more reaches such lines without that wait.\
  Over: no planning where the page asks once more, as Haiku then left 27 of 145 lines of prose in
  English in place of 9 that day.\
  Over: the names asked for with no planning too, as they then came out worse, with a loanword for
  "work" among them.
- Where a reply ended in its set shape but left some blocks short, the page by itself sends those
  blocks alone once more, with the names that went with them before. Where a reply gave no
  translation of some blocks, it left those short, and the last one that it gave too. It left a run
  short where a piece fits no line, or where a line that reads as prose of the other language has no
  piece. Such prose given back unchanged, whole or in part, is no translation, and leaves only its
  own block or run short. The page shows and keeps at once all that came whole. What the second
  reply leaves out too stays as written, and the page says why. Prose that it gives back unchanged
  too, or gives nothing for where the first gave it back or it only read like prose, is kept as
  written. [P6.1, S4]\
  Intent: the user reads down the file without meeting parts left in the other language, waits for
  nothing that already came, and pays again only for what may be missing. Haiku at times ends its
  reply inside a block, so the last one may be a part that reads as the whole.\
  Over: the parts left as written until the user opens the page anew, as the user then met lines of
  English in the middle of Haiku's translation.\
  Over: a third time, as the page would ask without end for a line that only reads like prose.
- While a translation that the page asked for is on its way, Translate shows it. [S4]\
  Intent: the user knows that more is to come while they read the top, as in the trials of
  2026-12-24 the last block of this document came about half a minute after the first.
- The blocks to translate go in passages, in their order down the file, and after an edit blocks
  already translated may lie between those of one passage. Each passage goes with the whole file, on
  a diff its side's. [S4]\
  Intent: each sentence follows from the ones before it and says who does what, as the whole file
  shows, and the top of the file reads first.\
  Over: each block alone, as nothing then tells what a word such as "it" stands for, and a block's
  sentences follow from nothing (issue #314).\
  Over: all the blocks in one request, as the replies for this document took Sonnet over two minutes
  of writing in all in a trial of 2026-12-24, and 42 seconds side by side.\
  Over: a part of the file alone with each passage, as Haiku then left sentences hard to make sense
  of.
- The first passage is short and goes at once. The others go side by side, once the first one's first
  translation came, or it ended, and the names came or failed. Sixteen requests at most go at a
  time, and where more wait, each file's first passage and its names go ahead of the rest. [S4]\
  Intent: the top of a file just opened doesn't wait for a long one, and the others find the whole
  file in the API's cache, where reading it costs a fraction of sending it anew.\
  Over: every passage at once, as each then paid for the whole file anew: in a trial of 2026-12-24,
  spot's README cost about twice as much by Sonnet.
- The mod takes together only commands of 3 MiB at most. [S4]\
  Intent: the passages of a long file, each with the whole file, all reach the mod, as Claude Code
  hands it no answer over 4 MiB.
- Haiku's passages are all as short as the first, and Sonnet's others are longer. [S4]\
  Intent: short passages side by side end sooner, but each reads the whole file from the cache
  again, which costs little by Haiku and more by Sonnet.\
  Over: short ones for Sonnet too, as in the trials of 2026-12-24 the whole of this document then
  cost over half as much again, and came only 6 seconds sooner.
- One thing keeps one name, and one label one wording, by the file's names. Where the browser keeps
  none, the page asks Sonnet for them beside the first passage, whichever model translates, and
  every later passage goes with them, or with none where Sonnet gave none. Names once kept stay,
  unless the file holds fewer than half of the things that they name: the page then asks for new
  ones, as pages of several repositories share one storage of the browser, and the kept ones may be
  of another repository's file at the same path. [S4]\
  Intent: the passages translated side by side, those translated again after a change, and those of
  either model call each thing what the user has read it called.\
  Over: the names given by the first passage's reply, as the first block would then wait for them.\
  Over: the names from Haiku for its own translations, as in the trials of 2026-12-24 they came
  after 19 seconds, where Sonnet's came after 10.\
  Over: the passages with no names, as Sonnet then worded this document's label `Over:` in two ways
  on 2026-12-24, and called a pick by three names the day before.\
  Over: each passage after the one before it, with all translated so far, as the user would wait
  for all that comes before the part that they want to read, and a changed paragraph would take the
  whole translation with it.
- A change of the file sends again only the blocks whose text changed, to the picked model, with
  the names that the browser keeps and the whole file as it now stands. A block that stays as it was
  keeps its translation, even where the text around it changed. [P6.1]\
  Intent: a fix that Claude Code makes while the user reads has only what it changed translated,
  and the rest of the page reads as they read it before.
- A file opens as written, and its prose goes to the model only once the user turns on Translate.
  [P6.1]\
  Intent: a file that the user never translates costs nothing, and they can always read it as
  written.\
  Over: translating each file in the other language as it opens, as the user then couldn't read it
  as written.
- A rendered Markdown file or diff sends only its prose to the model, each paragraph, heading, and
  table cell a block of its own, which the reply gives by its number. Each line of a block that a
  hard line break ends goes as a piece of its own, and the page puts the break back. The page shows
  each such line as it comes, the others as written till then, and the browser keeps the block once
  all its lines came. A cell that holds no prose, such as a number, a mark, or code alone, stays as
  written. [P1.2, P6.1, S4]\
  Intent: code, diagrams, formulas, raw HTML, and the shape of a table stay exactly as the file
  holds them, a cell with nothing to translate costs nothing, and a comment on a block names the
  lines that it comes from.
- A rendered HTML file translates the text that its frame draws, except in code blocks, SVG, math,
  form fields, and the like, which stay as written. The picker hands the page the texts, a heading
  with its level, and a `<br>` parts a text in two. The page translates them together in passages, as
  the blocks of a Markdown file, and the picker puts each translation in its text's place, where a
  pick on it names its lines through the mark of its element. The picker takes off a tag of the
  heading's own level around a heading's whole translation, as Haiku at times adds one. Where a
  translation still leaves out, adds, or renames an element of its text, the picker reads it again
  with its marks of Markdown taken as the tags that they stand for, and the text stays as written
  only where it doesn't fit then either. [P1.2, P5.2, S4]\
  Intent: the frame still loads the file from the server in its sandbox, the text that the file's
  scripts draw reads in the page's language too, and a pick names the same lines as on the file as
  written. The file's own elements stay, as they hold what its script put on them and the lines
  that a pick names.\
  Over: the translated source loaded in the frame, as the frame reads the file from the server
  alone, and a file that the page handed it would break the sandbox that keeps the file's scripts
  from the page.
- Every other view of a file, such as its lines, a text file, or a JSON file's document, and every
  unified diff, except one too large to come with both sides whole, which offers no Translate,
  sends its source to the model in runs of whole lines, each run a block. The model translates only
  the prose in them, such as comments and prose values, and keeps as written the code, keys,
  identifiers, tags, and every other value beside it. The page draws the translated source in the
  kind's own view. [P1.2, S4]\
  Intent: the user reads the prose of a file of any kind where it shows, the model telling prose
  from the rest as it already does in a Markdown block, and a comment on a translation names the
  same lines and JSON path as on the file as written.
- A view that translates by source sends each run that holds a letter, whatever its language, and
  the model keeps the prose that is in the page's language already. [P6.1, S4]\
  Intent: the prose of a file reads in the page's language wherever it isn't, and a run goes to
  the model once in each language where the browser keeps its translation.\
  Over: the file shown as written where its letters are mostly in the page's language, as in source
  the words of code and keys outnumber the prose, so an English code file with Japanese comments
  counted as English, and on an English page its comments never translated.
- The lines that hold one wrapped passage of prose go to the model as one line: in Markdown and plain
  text those of a paragraph or a list item, in code the comment lines in a row with one indent and
  one mark, and in Python also those of a paragraph in a string of three quotes. A line that may not
  go on with the one before, such as a tag, a directive, what reads as code, or any line after one
  that ends a sentence, stays apart, and so does each line of a JSON file. In a diff, so does each
  line of a passage that the diff marks only in part. The page lays the translation over the same
  lines, each with its own indent and mark and about as wide a share as it had, and cuts it only at a
  space, after 。 or 、, or where kanji, katakana, or an opening bracket follows hiragana, as a
  Japanese phrase mostly opens there. Where the translation has too few such places, the last lines
  hold their mark alone.
  [P1.2, S4]\
  Intent: a sentence takes another order in the other language, and each line of the file keeps its
  number, so a comment on a translated line still names the file's lines. A text with a sentence on
  each line keeps it so, and a change in a diff shows on the line that the diff marks, where a cut by
  width could put it on another.\
  Over: the sentence asked for line by line, as Haiku then said the same on two or more lines in
  about ten places of spot's README in each run on 2026-12-25, and left up to 5 lines in English. With
  each paragraph as one line, three runs repeated nothing, left none, and showed the whole file after
  15 to 19 seconds in place of 27 to 35.
- A run of lines ends at a blank line, and the page cuts a long run before its least indented line.
  [P6.1]\
  Intent: where a run ends rests on its own lines, not on where it lies in the file, so an edit
  sends again only the runs that it touches.
- The mod hands the model each line of a run with its number, and the model replies, as structured
  output, with only the prose it translated, each piece as its line's number, the prose as the line
  holds it, and its translation, so a run with nothing to translate has an empty reply. The page
  puts each translation in its prose's place in the line. What came with the prose at its ends, such
  as a string's key and quotes or the mark of a comment, stays where the translation lacks it. Where
  the line of that number doesn't hold the prose, and one line alone of the passage does, the
  translation goes in that one. A piece whose prose is in neither, or stands in its line more often
  than the model translated it, or whose translation is blank, holds a line break, or lacks a value
  that the code fills in, such as `${count}`, leaves only that line, joined or not, as written. A blank for what
  doesn't read as prose of the other language, or a part of the prose given back that doesn't, leaves
  the line as written too, but nothing out. A reply that breaks the shape leaves as written only what
  it gave no translation of. [P1.2, S4]\
  Intent: the keys, quotes, commas, comment marks, and code of a line never pass through the
  model's reply, where a slip in copying them could break the line, so they stay the file's own,
  and a pick on a translated line names that line. The model at times copies the prose exactly and
  slips on the number alone, and prose in several lines stays as written, as a guess between them
  could change code or a key unseen.\
  Over: an array of all the run's lines, translated or not, as a model slips while it copies the
  lines that hold no prose: in Haiku's answers for one JSON schema on 2026-12-22, 4 of the 8 runs
  that hold prose came back with a line more or less or with a broken line, so 12 of the file's 28
  descriptions stayed in English.\
  Over: each translated line whole, with its number, as a model slips on what stands beside the
  prose too: in three of Haiku's translations of one JSON file on 2026-12-22, 7 of 99 runs came
  back with lines that lacked the comma at their end, and stayed in English.
- A unified diff translates the file on each of its sides in runs, the file where the branch left
  its base branch and the working tree's, takes its changes from the files as written, and draws
  each line from its side's translation at the same line number. [P1.1, S4]\
  Intent: a removed line and an added line each name their own line in their own side's file, as on
  the diff as written.
- In a file that parses as strict JSON, a translation that changes more of its line than the text of
  the line's string values, such as its key, a quote, or its comma, doesn't fit the line either.
  [P1.2, S4]\
  Intent: a comment on a translated part names the part that the user meant, which a translated
  key would move to another path, and one rule finds each slip that would break the JSON, as Haiku
  slips in a new form each time.\
  Over: a check of each run once its reply ended, as it left up to 11 lines as written for one,
  and the page never asked for them again.
- The browser keeps the translation of each block that its reply didn't leave short, and each file's
  names, and the page clears them when its storage is full. Of a reply that breaks off, it keeps
  each block that came, and each run before the one that the last piece lies in. Of one that ended
  with an item out of the set shape, it keeps each block that came, and no run. After neither does
  the page ask once more by itself. [P6.1]\
  Intent: a translation rests on the file and the language, not on the review, so it needs no route
  of the server, and nothing tells whether the run where a reply broke off had more prose to come,
  or which run an item out of shape belongs to. What the browser doesn't keep, such as a block that
  the second reply left out too, goes to the model again once the user opens the page anew. A text
  of an HTML file whose translation came but doesn't fit the file's elements stays as written then
  too, as the browser keeps that translation.

#### S5: the review stopped and picked up later

```mermaid
sequenceDiagram
  actor U as user
  participant D as /spot:up, /spot:dn
  participant M as mod
  participant B as server
  participant P as page
  participant L as main loop
  U->>D: /spot:dn [S5]
  D->>M: stops the server [S5]
  M->>B: stops it [S5]
  U->>D: /spot:up, in this session or a later one [S5]
  D->>M: starts the server [S5]
  alt the session was resumed [P3.4]
    M->>B: starts it on the same address, with the same token (Message) [P3.4]
  else
    M->>B: starts it with a new token, and what it kept of the works (Message) [P3.4]
  end
  opt the conversation started while no server ran [P9.1]
    M->>B: asks for the review as it stands (Review) [P9.1]
    B-->>M: the review (Review) [P9.1]
    M->>L: adds it, with no turn (Review) [P9.1]
  end
  M-->>D: the page's address [S5]
  D-->>U: the page's address [S5]
  U->>P: opens it, or keeps the page left open [S5]
  P->>B: follows the server's events [S5]
  B-->>P: what the page starts from (Event, Thread, View, Preferences, Session status) [P3.4]
  opt a link again after the page lost it [P8.2]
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
  Note over P: opens at most the comment form, or, while Translate is on, translates the text that it hands [P5.2]
```

#### S7: each piece of feedback followed in later answers

```mermaid
sequenceDiagram
  actor U as user
  participant P as page
  participant B as server
  participant M as mod
  participant W as worker
  U->>P: gives feedback in a thread's comment or reply, as in S1 (Comment, Reply) [S7]
  P->>B: sends it (Command) [S7]
  U->>P: resolves the thread [S1]
  P->>B: resolves it (Thread) [S1]
  U->>P: writes a comment on other lines (Pick, Comment) [S7]
  P->>B: sends it (Command) [P1.1]
  M->>B: pulls it (Command) [P2.1]
  opt a work on the same file still runs [P2.2]
    Note over M: holds the comment until that work ends, as in S1 [P2.2]
    U->>P: gives more feedback meanwhile, in any thread (Comment, Reply) [S7]
    P->>B: sends it (Command) [S7]
  end
  M->>B: asks for the review as it stands (Review) [P9.2]
  B-->>M: the review, each thread with its file and lines (Review) [P9.2]
  M->>W: starts a worker with the comment and the review alone (Comment, Review) [P9.2]
  Note over W: follows the feedback in the review, and goes on as in S1 [S7]
  opt the user replies in a thread whose worker took its comment earlier [P9.2]
    P->>B: sends the reply (Command) [S7]
    M->>B: pulls it (Command) [P2.1]
    Note over M: holds the reply until its file's turn, as in S1 [P2.2]
    M->>B: asks what was said in other threads since its worker last heard (Review) [P9.2]
    B-->>M: that talk (Review) [P9.2]
    M->>W: resumes the thread's worker with the reply and that talk (Reply, Review) [P9.2]
  end
```

```mermaid
sequenceDiagram
  actor U as user
  participant C as Claude Code
  participant M as mod
  participant B as server
  participant L as main loop
  U->>C: clears, resumes, or compacts the conversation, or starts a new session [P9.3]
  C->>M: says that a conversation starts, and how [P9.1]
  alt a compaction [P9.1]
    Note over L: holds Claude Code's summary of what the mod added [P9.1]
  else no server runs [P9.1]
    Note over M: adds the review as /spot:up starts the server, as in S5 [P9.1]
  else a cleared conversation, a new session, or a resumed one [P9.1]
    M->>B: asks for the review as it stands (Review) [P9.1]
    B-->>M: the review (Review) [P9.1]
    M->>L: adds it, with no turn (Review) [P9.1]
  end
```

Strategies:

- The review goes whole with each comment: each thread with its file and lines, and its talk in
  the order said, the threads in the order they opened. [P9.2]\
  Intent: a worker reads each piece of feedback with the talk that led to it, and the talk of one
  review is small enough to send whole.\
  Over: a summary of the feedback, as it spends a model's call on each comment and may drop the
  very feedback that the comment needs.\
  Over: a worker that reads the earlier threads itself, as it then chooses what to read and misses
  feedback that it didn't look for.
- A reply brings its worker only what was said in other threads since that worker last heard from
  the page. [P9.2]\
  Intent: feedback given in another thread while a worker's talk goes on reaches it too, and
  nothing reaches a worker twice.
- A compaction leaves the main loop Claude Code's summary of what the mod added, and the mod adds
  nothing again, while the server still gives each worker the review whole. [P9.1, P9.2]\
  Intent: the workers, which follow the feedback, read it word for word, and the main loop's
  conversation, which a long review fills, starts after a compaction with room for the user's talk.\
  Over: the review added again whole after each compaction, as the talk that filled the
  conversation would then fill it again at once.

#### S8: what was said on the page known in the terminal

```mermaid
sequenceDiagram
  actor U as user
  participant P as page
  participant B as server
  participant M as mod
  participant W as worker
  participant L as main loop
  U->>P: sends a comment or a reply, as in S1 (Comment, Reply) [S8]
  P->>B: sends it (Command) [S8]
  M->>B: pulls it (Command) [P2.1]
  M->>L: adds it, with its file and lines, with no turn (Comment, Reply) [P9.1]
  M->>W: starts or resumes the worker, as in S1 (Comment, Reply, Review) [P2.1]
  W->>M: writes in its thread (Message) [P4.1]
  M->>L: adds it, with its thread's file and lines, with no turn (Message) [P9.1]
  W->>M: ends, with its handover note (Handover note) [P2.5]
  M->>L: adds the note, with no turn (Handover note) [P2.5]
  U->>L: asks in the terminal about what was said on the page [S8]
  L-->>U: answers from what the mod added, or Claude Code's summary of it after a compaction, and from the files and the Git log [S8, P9.1]
```

Strategies:

- A card reaches the main loop with its questions and options, and the user's pick comes as the
  reply that it is. [P9.1]\
  Intent: the main loop knows what the user chose on the page, as it knows each other thing said
  there.

#### S9: a JSON file read as a document

```mermaid
sequenceDiagram
  actor U as user
  participant P as page
  participant B as server
  participant M as mod
  participant S as scripts
  U->>P: opens a JSON file [S9]
  P->>B: asks for the file (Command) [S9]
  M->>S: runs the command (Command) [S9]
  S-->>M: the file as it stands (File) [S9]
  M->>B: answers with it (File) [S9]
  B-->>P: streams the answer (Event) [S9]
  Note over P: draws the file as a document, each part with its path in the JSON and its lines [S9]
  U->>P: picks a part [S9]
  Note over P: opens the comment form on the part's lines and path, as in S1 [P1.2]
```

Strategies:

- Each name whose value is an object, an array, or a long string shows as a heading over its value.
  An object's other names show as name–value pairs. An array of objects of one shape shows as a
  table where none of its values is an object or an array, any other array as a list, and a long
  string as a paragraph. [S9]\
  Intent: the user reads what the file says, whatever its shape. A table cell can't hold an object
  or an array readably.\
  Over: a tree of keys that folds open, as it still shows the file's structure, not what it says.
- A top-level name's heading is one level below the pane's heading that names the file, and each
  deeper name's heading one level below its parent's, down to HTML's sixth level. Past the sixth
  level, a name is a bold label, not a heading. [S9]\
  Intent: the page's outline keeps one top heading and skips no level.\
  Over: heading levels past the sixth set through ARIA, as ARIA 1.3's draft notes that they can
  trouble users, and the JAWS screen reader can't handle them.\
  Over: every deeper level as a sixth-level heading, as it hides the hierarchy.
- At every level, a name's content sits indented behind a line at its left. The headings from the
  fourth level down, and the labels past the sixth, take one size between the text's and the
  third level's, in the text's color. [S9]\
  Intent: the user sees at a glance which name is at which level in a file of any depth. A heading
  smaller or fainter than a bold name, or a label more prominent than its parent's heading, would
  hide the levels.\
  Over: a size for each level, as six sizes leave too little between the deepest and the text.
- Within an object, the name–value pairs show first, then the headings, each group in the file's
  order. [S9]\
  Intent: each pair reads as its own object's. A heading's section runs until the next heading of
  the same or a higher level, so a parent's pair after a nested heading would read as the nested
  object's, on the page and in the headings' outline.\
  Over: the file's order with each nested section indented, as an indent leaves the headings'
  outline wrong for a screen reader.
- A `.json` file that doesn't parse as strict JSON, such as a `tsconfig.json` with comments, shows
  as code. [S9]\
  Intent: no file shows worse than it did before spot drew JSON files as documents.\
  Over: a looser parse that draws it as a document too, as it takes more than the JSON that the
  user asked for.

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
- The server keeps the review, with its threads, and the view in `.spot/` at the working tree's
  top, which ignores itself in git, and the preferences in spot's data folder. [P3.4, P9.3]\
  Intent: the review and the view belong to one working tree, the review outlives a stop of spot,
  a cleared conversation, and the session's end, the preferences hold alike in every repository,
  and the user's own `.gitignore` stays untouched.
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
│   │   ├── sheet/           what the views and the kinds share
│   │   ├── file/            a file
│   │   ├── diff/            a diff of the pull request
│   │   ├── kinds/           each file kind's code, in a folder of its own
│   │   │   ├── json/        a JSON file drawn as a document
│   │   │   └── registry.ts  the kinds that the views reach
│   │   ├── feedback/        the threads and the comment form
│   │   ├── tree/
│   │   ├── session/
│   │   └── about/
│   ├── elements/
│   ├── state/               each piece of the page's state in its holder, but the language
│   │   └── session.ts       the table from each event to its holder
│   ├── api/                 the page's requests to the server
│   └── i18n/                the page's words, and the language that it shows
├── tests/                   the unit and E2E tests
└── images/                  this document's figures
```

Strategies:

- The page's folders of what it draws import only from those below them, in the order `layouts/`,
  `routes/`, `features/`, `elements/`, and `state/` and `api/` import none of them. [P8.2, P8.4]\
  Intent: a change to a part reaches only the folders that come before its own in that order, and
  what the page holds and asks of the server stays in one place, apart from each part that draws it.
- `features/file/` and `features/diff/` import neither the other. Each file kind's code lies in
  `features/kinds/<kind>/`, which imports no other kind and no view, and the views reach a kind only
  through `features/kinds/registry.ts`. What the views and the kinds share lies in
  `features/sheet/`. Oxlint refuses each import that crosses a kind's bounds. [P8.4]\
  Intent: a developer changes how a file shows, or how its diff shows, without reading the other,
  and a contributor adds or changes a kind with its folder and its line in the registry alone.\
  Over: `features/diff/` importing `features/file/`, as a change of a file's view then reached the
  diff unseen.\
  Over: what both show in `elements/`, as it shows the threads of `features/feedback/`, and
  `elements/` imports no feature.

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
| Scenario testing | Product | Quality | During the work, as each case replays a recorded run of the workers in minutes; and at stages, the user's E2E run in each work that changes a prompt, as only that run shows the prompts at work in the whole product | Every case passes, and the user's E2E run of a real review reaches its result with no stop that a fault caused: a later comment's worker follows the feedback of an earlier thread, the terminal's session answers what was said on the page, and the user understands a file translated by each model at the first read. |
| Installation testing | Product | Quality | At stages | The README's commands install spot on a fresh system, and `/spot:up` opens the page. |
| Configuration testing | Product | Quality | During the work, as each setting is a case that runs in seconds | Every case passes inside a Docker Sandbox, outside one, and at an address that the user sets. |
| Conformance and compliance testing | Product | Quality | During the work | Claude Code's strict check of the plugin passes. |
