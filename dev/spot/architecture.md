# spot architecture

## User stories

- S1: the user wants their feedback to reach Claude Code on the exact lines, blocks, or elements
  of a file or of their branch's pull request that it's about, and to see the fix in that place
  the moment Claude Code makes it.
- S2: the user wants every word in a thread from the one Claude Code they talk with, at once, short
  and plain, without waiting on another comment.
- S3: the user wants each choice and each permission that the work needs, and each failure, to
  reach them in the thread they talk in, and to answer it or send the comment again there.
- S4: the user wants to open the page wherever they run Claude Code, with nothing to set up at
  install, and with no one else able to reach their code through it.
- S5: the user wants to stop and come back later, in the same session or a resumed one, to where
  they left off.
- S6: the user wants to work on the page as with their own Claude Code: by its keys, in their
  language and scheme, with the session's state in sight.

## Solution strategy

### Principles

spot carries the user's review of what Claude Code made from the very place they point at to the
session they work with and back, so that they talk it through beside that place with the session
as one person who does the work through others.

- P1: the exact place
  - P1.1: each comment tells Claude Code the file, the lines, and, on a pull request's diff, the
    side that the user picked, so that the user writes only what's wrong there.
  - P1.2: each word of Claude Code shows in the thread of the comment that it answers, and in no
    other.
  - P1.3: the page shows each file, and the pull request's diff, as it stands on the user's
    machine now, so that each change shows the moment Claude Code makes it.
  - P1.4: a file shows as the user reads it, a Markdown file as GitHub renders it and an HTML file
    as their browser shows it and working as there, and a comment on what they see names its
    source lines.
  - P1.5: a comment on the pull request's diff reaches the pull request as a pushed fix, with no
    word from the user beyond the talk.
- P2: one contact, at once
  - P2.1: every word in a thread comes from the session that the user talks with, written after it
    read what the work found.
  - P2.2: the session hands the work of each comment to subagents in the background and answers
    each comment at once, so that no comment waits on another.
  - P2.3: the subagents answer questions side by side and make changes one at a time, in the
    order that the changes came, so that two changes never undo each other.
  - P2.4: an answer gives its conclusion and one reason in one to three plain sentences in the
    user's language, naming paths and code only where the user asks for them.
  - P2.5: a reply goes on with its thread, so that a short reply such as "yes" answers what the
    thread last asked.
  - P2.6: a change shows by its result: the session says what now reads differently, and the page
    shows the file anew.
- P3: nothing waits unseen
  - P3.1: spot asks each choice and each permission that the work needs in the thread of its
    comment while the terminal can still answer it, and the first answer ends it in both.
  - P3.2: the thread says where each comment stands, from received to answered, with a quick word
    while Claude Code is busy.
  - P3.3: an interruption or a failure shows in its thread, and the user sends the comment again
    from there.
- P4: the user's session and repository as they are
  - P4.1: each comment and reply enters the session that opened the page as the user's next
    prompt, so that Claude Code knows all that the user talked through.
  - P4.2: spot writes nothing into the user's repository that git would see, and only Claude Code
    changes the repository, as the user asks.
  - P4.3: each thing that the user does at the terminal works as it did before spot.
- P5: only the user reaches their code
  - P5.1: only the page at the address that the user was given reaches spot, and the page's secret
    goes in no request's address.
  - P5.2: a file shown on the page runs apart from the page and reaches only its own folder of the
    repository, while it loads what it names from other sites as a browser would.
  - P5.3: what drives the session stays off the network.
- P6: nothing lost on a stop
  - P6.1: each thread not resolved, with its answers, and where the user stood stay across a
    reload, a stop, and a resumed session, in each repository apart.
  - P6.2: a page left open links again to its session once the session resumes.
- P7: as the user's own tools work
  - P7.1: the page sends by the keys of the user's Claude Code, follows their system's light or
    dark scheme, and speaks English or Japanese.
  - P7.2: spot asks nothing at install and opens wherever Claude Code runs, on the user's machine
    or in a Docker Sandbox, saying what to do where the page can't open as it stands.
  - P7.3: the page shows the session's branch, pull request, and context in use, and compacts or
    clears the session on a press.

<!-- TODO(rn@ccpm): tasks 004 and 005 of the steering make P2.1, P2.3, P3.1, and P3.3 hold: the
session gets each subagent's report and its answer goes to the thread, changes go one at a time in
the order they came, a permission request shows in the thread, and a failure shows there with the
comment to send again. -->

### Concept model

![spot's concepts](images/concept-model.svg)

- Work\
  Holds what the user leaves off at in one repository, so that the next page there goes on from
  it.
- View\
  Says where the user stands: the file open, how it shows, the mode, and the answers seen.
- File\
  A file of the repository, or its diff in the branch's pull request, as the page shows it now.
- Place\
  Names what a thread is on: lines of one side of a file, a table's cell, or a block or element
  that stands for its source lines.
- Thread\
  Holds the talk on one place, or on no file, until the user resolves it.
- Comment\
  A comment or a reply, and how far it got: received, waiting, under way, answered, or failed.
- Card\
  A choice or a permission that the work of a comment needs from the user, open until one answer
  ends it.
- Job\
  The work of one comment, a question or a change, that one subagent does.
- Report\
  What a subagent gives back of its job: what it found or changed, what it tried, and what it left
  open.
- Answer\
  What the session writes to the thread of a comment, from what the reports said.
- Session\
  What the page shows of the Claude Code session: its branch, its pull request, and its context in
  use.
- Preferences\
  The user's scheme, language, and pane widths, the same in every repository.

Strategies:

- The work kept in a folder at the top of the repository that leaves itself out of git, and the
  preferences in spot's data folder. [P6.1, P4.2]\
  Intent: the next page in a repository opens where the user left off there, with the look they
  chose everywhere, and the user's repository shows nothing of it.\
  Over: a line in the user's `.gitignore`, which changes the user's repository.
- Each kept file written whole in place of the one before. [P6.1]\
  Intent: a stop in the middle of a write leaves the work as it was.
- The mode kept in the page's address and in the view, the view taking each mode that an address
  names, and a page opened by `/spot:up` taking the mode from the view. [P6.1]\
  Intent: a reload or a step back shows the same mode, and the next `/spot:up` opens where the
  user left off, the mode included.\
  Over: the address alone, which opens each `/spot:up` in Local, though the user asked that it
  open where they left off.
- A place on the diff lies on one side: removed lines counted in the file where the branch left
  its base branch, and the rest in the working tree. [P1.1]\
  Intent: one range of line numbers names the lines, and Claude Code counts them in the version
  that holds them.\
  Over: a selection across both sides, which no single range of line numbers names.
- A reply carries its thread so far, each comment and reply before it with its answer. [P2.5]\
  Intent: the session reads a short reply as the answer to what the thread last asked.\
  Over: the thread's identity alone, which leads the session to the comment but not to the
  answers given since.
- Each report goes to the session, and only the answer that the session writes from it goes to
  the thread. [P2.1]\
  Intent: the user reads only the one they talk with, who read what the work found and answers
  short.\
  Over: the report in the thread as the subagent wrote it, as spot 0.2.0 showed it, which put the
  words of one the user never talks with in the thread, at a length the user didn't ask for
  (issue #184).
- A card takes the identity of its comment. [P3.1]\
  Intent: Claude Code asks one question at a time, so a thread holds one open card at most, and an
  answer finds its card by its comment.\
  Over: an identity of each card's own, which guards against one case alone: an answer sent on the
  page to a card that the terminal had already answered, after a second card opened in the same
  thread.
- Each open card ended with no answer when spot's server starts. [P3.1]\
  Intent: the page takes no answer that reaches no one, as the question that a card asked ended with
  the Claude Code that asked it.

<!-- TODO(rn@ccpm): task 004 of the steering makes the report go to the session and the failed
state of a comment, and task 005 makes a permission request a card. -->

### Components

![spot's components](images/components.svg)

- skills (skill)\
  Let the user open and close the page for the session they work in.
- session's instructions (prompt)\
  Make the session the user's one contact on the page, who hands the work to subagents and writes
  every word of the thread itself.
- mod (Claude Code mod)\
  Joins the session and the page: each comment becomes the session's next prompt, and each turn,
  job, choice, permission, and failure lands in the thread that it belongs to.
- server (Bun process)\
  Keeps the work and passes what the page and the mod hand each other, letting in only the page
  that it opened.
- page (web app)\
  Shows the user each file, diff, thread, and card as they stand, and takes the user's comments
  and answers on the exact place.
- picker (script in a shown HTML file)\
  Tells the page what the user picked in an HTML file and where they were in it.
- scripts (script)\
  Read for the page what the repository holds: its files, a file's lines, the user's keys, and the
  pull request's files and diff.

Strategies:

- Every comment's work, whether a question or a change, handed by the session to a subagent in
  the background, while the session only talks with the user. [P2.1, P2.2]\
  Intent: the session is free to answer each comment at once, and its conversation holds the talk
  rather than the work.\
  Over: the session answering every comment itself, as spot 0.1.0 did, where each question waited
  behind each change. Over a change kept in the session, as spot 0.2.0 kept it, where each comment
  waited while the session made a change.
- Where a subagent needs the user's choice, it stops and reports what to decide, and the session
  asks it in the thread and hands the answer to a subagent that goes on. [P3.1]\
  Intent: the user answers each choice where they talk.\
  Over: the subagent asking the user itself, which Claude Code doesn't let a subagent do.
- Each subagent told to try its change and to say in its report what it didn't check. [P2.6]\
  Intent: the user takes the session's report of a change as done and checked, so the report says
  where it isn't.
- The order of the changes held by the mod, which starts each change's subagent once the one
  before has reported, while each question's subagent starts at once. [P2.3]\
  Intent: the order holds on every run, whatever the session does.\
  Over: the order asked of the session in its instructions alone, which a model may not follow.
- The mod submits the page's prompts to the session one at a time, each once the turn before it
  ends. [P1.2]\
  Intent: each comment gets a turn and an answer of its own.\
  Over: each prompt submitted as it comes, as Claude Code may take prompts queued together in one
  turn.
- Each prompt names its comment in its first line, from which the mod ties the turn, each job
  that the turn starts, and each card that it asks to that comment's thread. [P1.2]\
  Intent: everything that a turn brings about lands in the thread of the comment that started it.\
  Over: asking Claude Code to copy the comment into each subagent's prompt, as the mod holds the
  comment already and a model may not copy it.
- The mod takes each question to choose and each permission request of a page's turn or job at
  the call, and leaves the terminal's dialog open beside the card, taking whichever answer comes
  first. [P3.1, P4.3]\
  Intent: the user answers on the page or at the terminal as they please, and once in all.\
  Over: a tool that replaces the dialog or drives the terminal, as askq, tlive, ccgram, and
  cc-remote-approval each do, because the user then can't answer in the dialog.
- A permission request of a job taken to the page by Claude Code's permission event, whoever
  raises it. [P3.1]\
  Intent: a change handed to a subagent goes through, as a subagent in the background has no one
  to ask, and Claude Code denies its request where no hook answers it.\
  Over: an instruction to the session or its subagents, which can't answer a request that no
  dialog shows.
- The page's answer reaches Claude Code as the call's own result, in the form that the dialog
  gives. [P3.1]\
  Intent: Claude Code reads the answer as the user's, and goes on with the turn.\
  Over: the answer as a prompt, which would wait for the end of the turn that the question holds
  open.
- The mod alone decides which answer ends a card and tells the server, which takes one answer for
  each card and refuses any answer sent after the card ended. [P3.1]\
  Intent: only the mod holds the call, so the card and the terminal never disagree.
- A failed turn or job reported by the mod to the server, which keeps the comment failed in its
  thread and takes it again when the user sends it. [P3.3]\
  Intent: no comment waits for an answer that won't come.
- The quick word, while the session is busy with a turn, given by a fork of the session's own
  conversation with no tools, in the first person, at the session's own effort. [P3.2]\
  Intent: the fork knows what the turn is doing and changes nothing, and the session's cache
  stays as it is.\
  Over: a reply labeled as another AI's, which the user found needless, as the fork is the same
  conversation.
- The server is a process of its own, and the mod takes the page's commands, and the answers to
  cards among them, by pulling from it. [P4.1]\
  Intent: the mod's engine can reach out but listens to nothing, so the mod can't take a request,
  and one pull carries all that the page sends.\
  Over: a pull of its own for answers, which would double the mod's requests for what one pull
  carries.
- The page's secret is a random token beyond guessing, given after `#` in the page's address and
  sent by the page's own code in a header, and the server takes a request only to the exact
  address that `/spot:up` gave and from a page of it. [P5.1]\
  Intent: a browser sends nothing after `#`, so the token stays out of request lines and logs, and
  a header goes only with what the page itself asks.\
  Over: a query string, which goes with every request. Over a cookie too, as the browser sends a
  cookie with requests that other sites start.
- An HTML file shown in a frame that the server sandboxes with no origin of its own, its scripts,
  forms, dialogs, and pop-ups allowed, each file that it loads from the server sent the same way,
  and the frame framed by spot's page alone. [P5.2, P1.4]\
  Intent: the file looks and works as in a browser, while what it runs reads neither the page,
  which holds the token, nor spot's API, even opened in a tab of its own.\
  Over: the frame's sandbox attribute alone, as the file opened at its address in a tab of its own
  would then run with the page's origin.
- An HTML file reads from the repository only its own folder and the folders under it, at an
  address that holds a key of that folder made from the token, and reads from other sites what it
  names. [P5.2]\
  Intent: a script that the file loads from another site reaches only that folder, as a browser
  long kept a local HTML file to its folder, while a deck, a diagram, or a font from another site
  shows as it would.\
  Over: the whole repository, as such a script could then read any of its code. Over the token in
  the address too, as the file's scripts read their address and could hand it on.
- The server marks where each element of an HTML file starts in its source and puts the picker
  first in the file, and the page finds a pick's lines by reading that source as a browser parses
  it. [P1.4]\
  Intent: a pick names the source lines that the user saw, the nearest element that the source
  holds where a script drew the one picked, and the thread and the fix go as on lines of text.\
  Over: the marks read against the file's lines as they now stand, as a trial showed a pick in a
  frame older than the file opening the form on another element's line while Claude Code edited
  the file.
- A click in an HTML file works as in a browser, and picks only while Point is on, which a pick
  or Esc turns off. [P1.4]\
  Intent: the user turns a deck's slides and follows its links as usual, and picks as with a
  browser's element picker.\
  Over: a pick on each click, as the user could then neither turn a slide nor use a link.
- The page and the picker hear only each other's window and only messages of the forms they
  know, and a message from the picker opens at most the comment form. [P5.2]\
  Intent: the file's own scripts share the picker's window, so what they could send reaches
  nothing beyond what a pick does.
- The page shows an HTML file again in a new frame once it or any file that it loaded changes, at
  the same place after `#` and with each scrolled element back where it was. [P1.3]\
  Intent: the user sees each change to the file, its styles, or its scripts where they were, as on
  a deck's slide that its address keeps.\
  Over: code for each slide framework, as no general way brings back a slide that a deck keeps in
  its script alone.
- The pull request's diff read by git on the user's machine, from where the branch left its base
  branch to the working tree, files that git doesn't track yet included. [P1.3]\
  Intent: the diff starts where GitHub's Files changed starts, and a fix shows in it the moment
  Claude Code makes it, with no wait for a commit or a push.\
  Over: the diff that GitHub holds, which would show a fix only after its push.
- A diff drawn by `@pierre/diffs`, at a pinned version, and a Markdown file shown rendered with
  its diff on it, each removed block where it stood. [P1.4]\
  Intent: the user reads a change in its context, and a Markdown file as it reads, and comments on
  either as on a file.\
  Over: the unified diff alone for a Markdown file, which shows its source, not how it reads.
- A comment on the pull request's diff says so to Claude Code. [P1.5]\
  Intent: Claude Code commits and pushes its fix to the pull request.
- The page reads the pull request's files once at a time, the changes that come during a read
  sharing the next one. [P1.3]\
  Intent: a fix that writes many files at once asks GitHub once, not once for each file.
- The page marks the option that Claude Code recommends, apart from its label. [P3.1]\
  Intent: the user sees Claude Code's recommendation, which the question to choose holds only in
  the option's label.

<!-- TODO(rn@ccpm): task 004 of the steering makes the mod hold the order of the changes and
report a failed turn or job, and task 005 makes it take a permission request to the page. -->

### Sequences

#### S1: a comment on a place, to its fix

```mermaid
sequenceDiagram
  actor U as user
  participant P as page
  participant K as picker
  participant X as scripts
  participant B as server
  participant M as mod
  participant S as session
  participant A as subagent
  U->>P: opens a file, in Local or on the pull request's diff [S1]
  P->>B: asks for the file (File) [P1.3]
  M->>B: takes the read [P1.3]
  M->>X: runs the read [P1.3]
  X-->>P: the file as it stands, or its diff to the working tree, through the mod and the server (File) [P1.3]
  alt an HTML file [P1.4]
    P->>K: opens the file in its frame, with the picker first [P1.4]
    U->>K: picks an element with Point on [P1.4]
    K->>P: what was picked (Place) [P1.4]
    alt the file's lines are no longer the source shown, or the source holds no element there [P1.4]
      P->>U: says why, and opens no form [P1.4]
    end
  else any other file [P1.1]
    U->>P: selects lines, a block, or a cell [P1.1]
  end
  U->>P: writes the comment, and sends it [S1]
  P->>B: the comment on its place (Comment, Place) [P1.1]
  B->>B: opens its thread, received, and keeps it (Thread, Work) [P3.2]
  M->>B: takes the comment (Comment) [P4.1]
  M->>S: submits it as the next prompt, naming the comment, the file, the lines, and their side, with the session's instructions (Comment) [P1.1]
  S->>M: hands on the change, in the background (Job) [P2.2]
  M->>A: starts it, once no change before it is under way (Job) [P2.3]
  S-->>M: ends the turn with one sentence on what it handed on (Answer) [P2.2]
  M->>B: the sentence, for the comment's thread (Answer) [P1.2]
  A->>A: makes the change, and tries it [P2.6]
  B->>P: the file changed, as Claude Code writes it [P1.3]
  P->>B: asks for the file again (File) [P1.3]
  A-->>M: its report (Report) [P2.1]
  M->>S: gives the report, naming its comment (Report) [P2.1]
  S-->>M: ends the turn with what now reads differently, in one to three plain sentences (Answer) [P2.4]
  M->>B: the answer, for the comment's thread (Answer) [P1.2]
  B->>P: the thread, with the answer (Thread) [P1.2]
  opt the comment is on the pull request's diff [P1.5]
    A->>A: commits and pushes the fix [P1.5]
  end
  U->>P: replies in the thread, or resolves it [P2.5]
  %% TODO(rn@ccpm): task 004 of the steering makes the report go to the session and the answer
  %% that it ends that turn with go to the thread.
```

#### S2: several comments in a row

```mermaid
sequenceDiagram
  actor U as user
  participant P as page
  participant B as server
  participant M as mod
  participant F as fork
  participant S as session
  participant A as subagents
  U->>P: sends a comment, then another, without waiting [S2]
  P->>B: each comment (Comment) [P3.2]
  M->>B: takes each comment (Comment) [P4.1]
  alt the session is busy with a turn [P3.2]
    M->>F: asks what the session is busy with [P3.2]
    F-->>M: one or two sentences, in the first person [P3.2]
    M->>B: the quick word, and the comment waiting (Answer, Comment) [P3.2]
    M->>M: holds the comment until the turn ends [P1.2]
  end
  M->>S: submits the comment, with the thread so far where it's a reply (Comment, Thread) [P2.5]
  M->>B: the comment under way (Comment) [P3.2]
  alt it asks only a question [P2.3]
    S->>M: hands on the question (Job) [P2.3]
    M->>A: starts it at once, in the background (Job) [P2.3]
  else it asks for a change [P2.3]
    S->>M: hands on the change (Job) [P2.3]
    alt a change before it is still under way [P2.3]
      M->>M: holds it until the change before reports [P2.3]
    end
    M->>A: starts it (Job) [P2.3]
  else it needs no work, such as thanks [P2.1]
    S-->>M: ends the turn with its answer (Answer) [P2.1]
  end
  S-->>M: ends the turn at once, with what it handed on and where it stands (Answer) [P2.2]
  M->>B: that sentence, for the comment's thread (Answer) [P1.2]
  M->>S: submits the next comment [P1.2]
  A-->>M: each report, as it comes (Report) [P2.1]
  M->>S: gives each report, naming its comment (Report) [P2.1]
  S-->>M: ends each such turn with its answer, the conclusion and one reason (Answer) [P2.4]
  M->>B: each answer, for its comment's thread (Answer) [P1.2]
  B->>P: each thread, with its answer (Thread) [P1.2]
  %% TODO(rn@ccpm): task 004 of the steering makes the mod hold the order of the changes, give each
  %% report to the session, and post the answer that it ends that turn with.
```

#### S3: a choice, a permission, or a failure, in the thread

```mermaid
sequenceDiagram
  actor U as user
  participant P as page
  participant B as server
  participant M as mod
  participant D as terminal's dialog
  participant S as session
  participant A as subagent
  alt a subagent needs the user's choice [P3.1]
    A-->>M: stops, and reports what to decide and the options (Report) [P3.1]
    M->>S: gives the report (Report) [P2.1]
    S->>M: asks the choice (Card) [P3.1]
  else a turn or a job needs a permission [P3.1]
    A->>M: asks the permission (Card) [P3.1]
  end
  alt the turn or job is no comment's, or the server doesn't run [P4.3]
    M->>D: leaves it to the dialog alone [P4.3]
  else it's a comment's [P3.1]
    M->>B: the card, for the comment's thread (Card) [P3.1]
    B->>P: the thread, with the card (Thread, Card) [P3.1]
    M->>D: opens the dialog beside it [P4.3]
    alt the user answers on the page first [P3.1]
      U->>P: answers the card [P3.1]
      P->>B: the answer (Card) [P3.1]
      M->>B: takes the answer (Card) [P3.1]
      M->>D: closes the dialog [P3.1]
    else the user answers in the terminal first [P4.3]
      D-->>M: the terminal's answer [P4.3]
    else the dialog closes with no answer [P3.1]
      D-->>M: the refusal [P3.1]
    end
    M->>B: how the card ended, and its answer (Card) [P3.1]
    B->>P: the card ended, with its answer (Card) [P3.1]
    opt the page answers after the card ended [P3.1]
      B-->>P: refuses it, as the card ended [P3.1]
    end
  end
  alt a choice [P3.1]
    M-->>S: the answer, as the call's own result [P3.1]
    S->>M: hands on the answer, with what was done, to a subagent that goes on (Job) [P3.1]
    M->>A: starts it (Job) [P3.1]
  else a permission [P3.1]
    M-->>A: allowed or denied, as the call's own result [P3.1]
  end
  opt a turn or a job fails or is interrupted [P3.3]
    M->>B: the failure, for the comment's thread (Comment) [P3.3]
    B->>P: the comment failed, in its thread (Comment) [P3.3]
    U->>P: sends it again [P3.3]
    P->>B: the comment again (Comment) [P3.3]
    Note over P,S: the comment goes on as in S1 [P3.3]
  end
  %% TODO(rn@ccpm): task 005 of the steering makes a permission request a card, and task 004 makes
  %% the failed state and sending the comment again.
```

#### S4: the page opened, by the user alone

```mermaid
sequenceDiagram
  actor U as user
  participant K as skills
  participant M as mod
  participant B as server
  participant P as page
  U->>K: runs /spot:up [S4]
  K->>M: asks to start [S4]
  M->>M: picks the address, by SPOT_ADDRESS where the user set it, else by whether the session runs in a Docker Sandbox [P7.2]
  M->>B: starts it, with a new token, on port 7531 or a free port where another program uses it [P7.2]
  B-->>M: ready, with the page's address [S4]
  alt in a Docker Sandbox, on every address [P7.2]
    M->>B: asks, through the host, whether the port is published [P7.2]
    alt not published [P7.2]
      M-->>K: the address, and the command that publishes the port [P7.2]
    else published [P7.2]
      M-->>K: the address [P7.2]
    end
  else in a Docker Sandbox, on one address [P7.2]
    M-->>K: why the host's browser can't open the page, and how to set the address [P7.2]
  else outside a Docker Sandbox [P7.2]
    M-->>K: the address [P7.2]
  end
  K-->>U: all that the answer says, in the user's language [P7.2]
  U->>P: opens the address [S4]
  P->>B: asks with the token, from the address that it was given [P5.1]
  alt another address, another page, or no token [P5.1]
    B-->>P: refuses it [P5.1]
  else from that page, at that address, with the token [P5.1]
    B-->>P: the work, the view, and the preferences (Work, View, Preferences) [P6.1]
  end
```

#### S5: stopped, and taken up later

```mermaid
sequenceDiagram
  actor U as user
  participant K as skills
  participant M as mod
  participant B as server
  participant P as page
  alt the user runs /spot:dn [S5]
    U->>K: runs /spot:dn [S5]
    K->>M: asks to stop [S5]
    M->>B: stops it, which frees its port [S5]
  else the session ends [S5]
    M->>M: keeps the server's address, port, and token for the session [P6.2]
    M->>B: stops it with the session [S5]
  end
  alt claude --resume of that session [P6.2]
    M->>B: starts it again on the kept address, port, and token [P6.2]
    B->>B: ends each open card with no answer (Card) [P3.1]
    P->>B: the page left open links again [P6.2]
  else /spot:up later [P6.1]
    Note over U,B: the page opens as in S4 [P6.1]
  end
  B-->>P: the threads not resolved, with their answers, and where the user stood (Work, View) [P6.1]
```

#### S6: the page as the user's own Claude Code

```mermaid
sequenceDiagram
  actor U as user
  participant P as page
  participant B as server
  participant M as mod
  participant X as scripts
  participant S as session
  P->>B: asks for the keys of the user's Claude Code [P7.1]
  M->>B: takes the read [P7.1]
  M->>X: reads the keys, as the user's keybindings change Claude Code's own [P7.1]
  X-->>P: the keys that send and the keys that start a new line, through the mod and the server [P7.1]
  P->>P: sends each comment by those keys, and names them under its field [P7.1]
  U->>P: picks the scheme, the language, or a pane's width [P7.1]
  P->>B: the preferences (Preferences) [P7.1]
  S->>M: ends a turn [P7.3]
  M->>B: the branch, the pull request, and the context in use (Session) [P7.3]
  B->>P: what the page shows of the session (Session) [P7.3]
  opt the user presses to compact or clear [P7.3]
    U->>P: presses it [P7.3]
    P->>B: the command [P7.3]
    M->>B: takes it [P7.3]
    M->>S: runs it as Claude Code's own command [P7.3]
  end
```

### Deployment

![spot's deployment](images/deployment.svg)

The user installs spot as [its README](../../plugins/spot/README.md#installation) says, runs
`/spot:up` in Claude Code in their repository, and opens the address that it gives.

Strategies:

- The server listens on `127.0.0.1`, and on every address only in a Docker Sandbox, which the
  session's `SANDBOX_NAME` names. [P5.1, P7.2]\
  Intent: no one on another machine reaches the page, while the host of a sandbox reaches the
  port that the user publishes, which sbx forwards to the sandbox's network interface.
- The user sets another address as `SPOT_ADDRESS` in Claude Code's environment, and no port.
  [P7.2]\
  Intent: the install asks nothing, as the address has an answer without the user, and a user
  whose environment the judgment misreads sets it once.\
  Over: options in the plugin's manifest, which Claude Code asks for at each install, even one
  with a default.
- In a Docker Sandbox, `/spot:up` gives the command that publishes the port only where the server
  listens on every address, learning whether the port is published from a probe that the server
  answers with a digest of the token. [P7.2, P5.1]\
  Intent: the user runs only a command that opens the page, and the token itself goes nowhere.\
  Over: the command on every address, as spot 0.1.0 gave it, which the user ran to no end.
- The server listens on port 7531 first, and on a free port only where another program uses it.
  [P7.2, P6.2]\
  Intent: the user publishes a port to the host of a sandbox once, a page left open links to it
  again, and a second server, as of another repository, still starts.\
  Over: a port that the user sets, which asks the user what spot can pick. Over a free port on
  each start too, which needs the port published anew each time.
- `claude --resume` starts the server again on the same address, port, and token, which the mod
  keeps as the session ends. [P6.2]\
  Intent: a page left open links to the session again.\
  Over: a new token, which the open page would carry no longer.
- The mod reaches the server over a Unix socket that only the user who started the session can
  open. [P5.3]\
  Intent: what submits prompts to the session and stops the server stays off the network, even
  where the page listens on every address in a sandbox.\
  Over: the mod's requests on the page's port, which anyone who reaches that port could try.

### Directory structure

```text
plugins/spot/                 what Claude Code installs for the user
├── skills/                   /spot:up and /spot:dn
├── hooks/                    the mod
│   ├── register.ts           where the mod meets each event of the session
│   └── handoff.ts            the session's instructions
├── server/                   the server, and the forms that the mod and the page share with it
│   └── picker.ts             the picker
├── scripts/                  each read of the repository for the page
└── dist/                     the page, as built from dev/spot/src

dev/spot/                     what only spot's developers use
├── architecture.md           this document
├── DESIGN.md                 the page's look
├── images/                   this document's figures
├── src/                      the page's source
├── tests/
│   ├── unit/                 the unit tests, in the folder of the part that each checks
│   └── e2e/                  the E2E test, on spot's real server and page
└── video/                    the walkthrough's demo project and its recording

<repository>/.spot/           the work of one repository, which git leaves out
<spot's data folder>/         the preferences, and the socket between the mod and the server
```

Strategies:

- The page's source kept in `dev/` and its build committed in the plugin. [S4]\
  Intent: the user installs a page that runs as it stands, needing no build tools of their own,
  while the plugin carries nothing that only developers need.

## Test strategy

| Check | Test target | Kind | When | Exit criteria or measure |
|---|---|---|---|---|
| Lint | Parts | Quality | During the work | 0 findings of the coding rules or the format. |
| Static analysis | Parts | Quality | During the work | 0 findings of mismatched types, unused code, copied code, import cycles, or a layer of the page importing from a higher layer. |
| Complexity analysis | Parts | Quality | During the work | A cognitive complexity of 15 at most for each function. |
| Unit testing | Parts | Quality | During the work | Every case passes. |
| Code coverage | Parts | Quality | During the work | 100% statement (C0) and branch (C1) coverage of the mod, the server, the scripts, and the page's modules. |
| Data compatibility testing | Parts | Quality | During the work | The server reads, without loss, the work and the preferences that each earlier version of spot wrote. |
| Security testing | Architecture | Quality | During the work, by the unit tests, as each refusal is a part's answer to a request | Each request that this document says the server refuses is refused: one without the token, to another address or from another page, for a file outside the repository or outside a shown HTML file's folder, and on the socket by another user. |
| Contract testing | Architecture | Quality | Apart from the work, on each raise of the Claude Code that spot needs | For each recorded step, the Claude Code that spot's Requirements name gives the same result as the double. |
| Scenario testing | Product | Quality | During the work for the recorded cases, which replay a real run in minutes, and at stages for the user's try on the page | Each Then of each recorded case holds, and the user's try on the page, several questions and changes in a row as comments, reaches its result with no stop that a fault caused. |
| Installation testing | Product | Quality | Apart from the work | The README's commands install, update, and uninstall spot on a fresh system. |
| Configuration testing | Product | Quality | Apart from the work, as only a person's machines give each combination | Every case passes on each of macOS and Linux, run both in a Docker Sandbox and outside one. |
| Conformance and compliance testing | Product | Quality | During the work | Claude Code's strict check of the plugin passes. |

## Related documents

- [DESIGN.md](DESIGN.md): the page's look.
- [README.md](README.md): how to build the page.
- [spot's README](../../plugins/spot/README.md): how to install and use spot.
