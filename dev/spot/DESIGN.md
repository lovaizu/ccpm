# The design of spot's page

spot's page is where a developer reviews their own repository's files beside Claude Code: they
read a file, point at a spot in it, and talk about what should change there. This plan, made with
Anthropic's
[frontend-design](https://github.com/anthropics/claude-plugins-official/tree/main/plugins/frontend-design)
skill, says why the page looks as it does. The values are in the tokens of
[src/App.css](src/App.css), and each part of the page is an Element of
[src/elements/](src/elements/) built from them.

## Principles

- **Quiet pink.** The page is a tool that the developer keeps open beside their editor for hours,
  so it stays calm: one family of grays, 1px lines, and small corners. The grays are a rose ash,
  tinted toward the pink enough to read as a hue of their own, with a plum ink for the text in place
  of a near-black, so the page reads as one palette that someone chose. One pink, a peony, the color
  `spot`, is its only accent, and it marks only what the developer acts on: the lines that they
  picked, the button that sends a comment or a reply or agrees to what a question asks, and a new
  answer. With nothing else in the peony, the eye goes straight to the place that the feedback is
  about and to the answer that waits.
- **The file is the page.** The developer came to read their own code, so the file takes the
  room, on a sheet lighter than the chrome around it, and the header and the file tree stay quiet.
- **Lines draw the structure, not shadows.** A 1px line in the grays and a background of its own
  set apart each region and each card, never an outline in ink or a shadow, so that nothing but the
  pink stands out of the page.
- **The developer points at an element, whatever the file.** The element under the mouse cursor, a
  line of a text file, or a block, a line of a code block, or a cell of a table of a rendered
  Markdown file, shows a faint gray glow on its frame, and the element that holds it none, so that
  the developer knows which element a press picks. A block of rendered Markdown carries the number
  of its first source line in the margin, where a line carries its own, so the developer picks a
  paragraph as they pick a line, and the comment still names the source lines. A code block, such
  as a directory tree, says one thing on each line, so each of its lines carries its own number,
  and the developer picks its lines as they pick the source's, a range by Shift. A table says one
  thing in each cell, so a press on a cell picks the cell alone, while the table's number still
  picks the whole table. A cell carries no number, as it's a part of its row's line, and its
  comment names that line and the cell by its column's header and its text, so that Claude Code
  finds the very cell. Each thread is a card in a lane at the right of the file, beside its
  element, as Google Docs keeps its comments beside the text, so the talk stays at its place. The
  lane lies beside the file, not over it, so a long talk never hides the element it's about, which
  stays marked while its thread is open.
- **The code reads as it does in the developer's editor.** The page sets the code in the
  system's monospace face, at the size and line height of a terminal, and colors its keywords,
  strings, constants, functions, and comments by the file's language, as an editor does. The colors
  are those of Catppuccin, Latte on a light page and Mocha on a dark one, which give each kind of
  token a hue of its own, so the kinds read apart at a glance, as [Color](#color) says. The code
  takes the faces of its tokens too, as [Type](#type) says. A file in a
  language that the page doesn't carry stays in the ink alone, as the page carries only the
  languages common in repositories, so that every copy of spot stays small.
- **A document reads as it renders, and its diagrams as drawings.** A Markdown file opens in its
  rendered view, its source lines a switch away, as GitHub shows a document, since a developer
  reviews a document by how it reads first and its source by what it says. The rendered view sets
  its text in the chrome's type, as Claude Code's answers take it, so that a document and the talk
  about it read alike. Mermaid draws each diagram in the page's own colors, so a diagram reads as
  part of the page. A diagram that Mermaid can't draw shows its source under the reason in `danger`,
  as a failure says what failed. An image of the repository shows as GitHub shows it, at most as
  wide as the file, since a document's figures are part of how it reads, and it follows each change
  to its file as the file's text does. It comes from spot's server with the page's token, as the
  file's text does, from inside the repository alone, and shows as an image, so an SVG runs none of
  the script that it may hold. An image of another site shows its alt text alone, as the page loads
  nothing from other sites. An image that the page can't show shows its alt text with the reason
  after it, small and in `danger`, so the developer learns which figure is missing and what to fix.
- **The page starts in the system's light or dark.** The terminal beside it does, so the page
  matches it with no setting. A button in the header turns the page through System, Light, and
  Dark, and shows the one in use: a screen for System, a sun for Light, and a moon for Dark. The
  page keeps that choice across reloads, for a developer who wants another than the system's. The
  dark page is a dimmed one, about as light as GitHub's dark dimmed, as a page kept open for hours
  reads easier on a lifted dark than on a near-black.
- **The page speaks the developer's language.** The page's own words, its buttons, labels, names on
  hover, questions, and notifications, come in English or in Japanese, from one message file for
  each in [src/i18n/](src/i18n/), and the page starts in the browser's language, in English where
  that's neither. A globe in the header, beside the scheme's button, turns the page to the other,
  and the page keeps that choice where it keeps the scheme. Beside the globe stands the code of the
  language in use, EN or JP, as Japanese sites name Japanese, so that the button shows the state the
  page is in, as the scheme's icon does. Its name on hover gives each language in its own words,
  English and 日本語, so a developer who can't read the page's language still finds theirs. The
  context used counts its tokens in English in either language, as Claude Code counts them.
  Claude Code's answers stay in the language of the developer's conversation with it, as the page
  only shows them.
- **The header shows the session at a glance and acts in few words.** The context used is a button
  that opens a menu under it of Compact conversation and Clear conversation, each with a line on
  what it does to Claude Code's conversation, as a word alone, such as Clear, reads like the
  threads' Resolve. The buttons of the language and of the scheme are icons, the language's with its
  code, each showing the state in use and named, when the pointer rests on it or focus reaches it,
  by the state that a press turns to, as a press on either costs nothing. An icon button is 32px
  square with a 16px icon, as GitHub's are, so it lines up with a button with words. The header keeps the rest of its room for
  the branch, the pull request, and the context used. The context used is a thin bar against the
  model's window, with the tokens beside it, so its share reads at once and its figure on a second
  look.
- **A thread reads as a chat.** The developer's own messages lie in bubbles at the right, as in a
  chat app such as LINE, their corner at the bottom right squared as the bubble's tail, and Claude
  Code's answers lie at the left across the thread's width, with no bubble, as they run long, with
  their Markdown rendered in the chrome's type. Neither carries a name, as the side shows who wrote
  it. Claude Code's quick word, in which it says at once what it's busy with while a comment
  waits, and the sentence with which it hands a question to a subagent are its own, so they lie at
  the left with no label, in muted text, as they only say that the answer follows. Only the thread
  the developer reads is open, the others folded to a row each, so the talk at hand reads without
  the rest.
- **Motion answers the developer, with two exceptions.** A button gives a little as it's pressed.
  The only motions that come unasked are the dot of a new answer, which pops in once, and the ring
  under a comment that turns while Claude Code works on it, as both tell the developer of the
  answer they wait for. Claude Code hands each question to a subagent in the background, so several
  rings may turn at once, one in each thread whose answer is on its way, and each stops as its own
  answer comes, in any order. None of it moves where the system asks for reduced motion.

## Color

Each color takes the name of its role and has two values: one for light and one for dark. All but
`spot`, `mark`, `warn`, and `danger` are steps of one gray family, the rose ash, so that the grays
and the pink read as one palette. On a dark page the steps run the other way, from a chrome about
as dark as GitHub's dark dimmed puts beneath its page, through the file at about its page's gray,
to the cards a step lighter still.

| Role               | What it colors                                                                                  |
| ------------------ | ----------------------------------------------------------------------------------------------- |
| `canvas`           | The chrome: the header, the file tree, and the lane of threads                                  |
| `sheet`            | The file that the developer reviews                                                             |
| `raised`           | The notifications, the menus, the dialogs, every field, and the arrows at the lane's edges      |
| `float`            | The comment form's card and the threads' cards                                                  |
| `bubble`           | The developer's own messages in a thread                                                        |
| `ink`, `ink-muted` | Text, and the text that only helps: line numbers, hints, the context used, Claude Code's quick word, the sentence with which Claude Code hands a question on, and the dot of a folder that holds threads |
| `rule`             | The 1px lines between the regions of the page, the borders dragged between the panes, and the edges of the cards and of the lane's arrows |
| `input`            | The edges of fields, and the border under the pointer as the developer drags it                |
| `hover`            | What a pointer rests on, the file open in the tree, the track of the context used, and the ground of a quiet button |
| `hover-deep`       | A quiet button that the pointer rests on, and the badge of a file's count of threads            |
| `spot`, `on-spot`  | The selected lines' and blocks' numbers, the button that sends or agrees, and a new answer, and the text on them |
| `mark`             | The selected lines, blocks, and cells, the element of the open thread, the file's header while a comment on the file itself is open, and a diagram's notes |
| `focus`            | The keyboard focus                                                                              |
| `warn`             | The bar of the context used past 85%, and its tokens                                            |
| `danger`           | What failed, a diagram that Mermaid can't draw and the reason an image doesn't show among it    |

The code takes no role of the palette. Its colors and faces are those of Catppuccin's themes that
Shiki bundles, Latte on a light page and Mocha on a dark one, as the palette's few hues gave the
kinds of token colors too close to tell apart, and Catppuccin gives each kind a hue of its own,
with pinks near the page's peony. The code lies on the page's own grounds, `sheet` for a file,
`hover` for a code block of a rendered Markdown file, and `mark` for the selected lines, so the
selection still shows where Catppuccin's ground would hide it. A file in a language that the page
doesn't carry stays in `ink`.

Text has a contrast ratio of at least 4.5:1 against its background, except the code, whose colors
stay Catppuccin's own. On the dark page, Mocha's colors keep at least 4:1 on every ground. On the
light page, Latte's pastels fall to about 2:1 against the grays, as they do on Latte's own ground.
The edges of fields, the pink of a new answer, the fill of the context used against its track, and
focus rings have at least 3:1 against what lies beside them. This holds in light and in dark. The
`rule`s and the pale `mark` need no such contrast, as they only group what something else shows: the selected lines'
numbers carry the selection.

The glow on the element under the cursor, the shadow `glow`, is the gray of `ink-muted`, faint, so
it shows where a press lands without taking the eye from the selected lines. It needs no contrast,
as the press itself shows what it picked.

A diagram takes the roles that the page gives what it draws: its shapes take `raised` within an
edge of `input`, its lines `ink-muted` with their labels on `sheet`, its text `ink`, and its notes
`mark`, with no shadow, as nothing on the page casts one. The page draws it again in the other scheme's values as the scheme
changes.

A button with a word is quiet, but for the one that sends or agrees: it has no edge, and rests on
`hover`, a light gray, that turns `hover-deep` while the pointer rests on it, so that the buttons
step back from the talk and only the pink one stands out. The word on it marks it as a button, so
it needs no edge.

A field for text has a 1px edge in `input`, which turns `focus` while it has focus, in place of a
thick ring, so that the talk in a thread draws the eye before the field to reply in.

`focus` is the darkest gray, as the pink would read as a mark. A focus ring is 2px wide and lies
outside its control, except in the file's margin. There the lines' numbers touch each other, so a
ring outside one would lie under its neighbors. The ring lies inside the number instead, in
`focus`, or in `on-spot` on a selected number, since `focus` would barely show on the pink.

## Type

- **System sans-serif** sets the chrome, the comments, and a rendered Markdown file. The developer writes comments in their
  own language, often Japanese, and the system's face holds its kana and kanji. The page names its
  language on `<html>`, so the browser sets the page's Japanese words in the system's Japanese face. The page loads no
  face of its own, as it loads nothing from other sites.
- **System monospace** sets the code, its path, and the branch, as the developer's editor and
  terminal do. The code takes the faces that Catppuccin gives its tokens, as an editor does, such
  as a Markdown file's strong text in bold and its emphasis in italic, so that a Markdown file
  shows its structure in its source lines as well.

The scale has four sizes: `body` for the chrome and the comments, `small` for the context used, the
line under each action of a menu, the word of a button in the lane's header, the reason an image
doesn't show, and the names that show on hover, `code` for the file, with the taller line height of
a terminal, and `title` for the name of the page, in a semibold weight. Buttons take a medium
weight, and a thread's place on its row and a new answer a semibold one, so the weight alone sets a
label apart from the text.

## Layout

The page is a frame of the header, the file tree at the left, the file in the middle, and the lane
of threads at the right. The lane shows from the start, before the developer picks a file, so the
page keeps one layout. It keeps the same width with a card open or with every card folded. Its cards
keep 8 of the spacing scale from its right edge, the 4 kept from the page's edge and as much again
for a scrollbar that lies over the lane, as a Mac's does, so that the scrollbar never covers a
card's edge. The developer drags the border between each two to share the width. The file and the
lane scroll as one, so each card stays beside its element. All text starts at the left edge, and the
code keeps its own indentation.

The file tree shows where the threads lie, so the developer finds them again from another file. A
file with threads not yet resolved carries their count at the end of its row, in a small round
badge, and each folder that holds such a file, at any depth, carries a dot there, so a folded folder
still says to look inside. Both stay in the grays, the count in `ink` on `hover-deep`, which still
reads on the gray of the open file, and the dot in `ink-muted`: a thread is a place to come back
to, not something to act on at once, and the pink stays for a new answer. Each changes as the
developer comments and resolves.

The header holds the page's name at the left, with the branch and its pull request, and at the right
the context used, which opens the menu of the conversation, and the buttons of the language and of
the scheme. The file's own header holds its path, and, for a Markdown file, the switch of Source and
Rendered at its right, small, as it changes only how the file reads, then an x at its end, named
Close file, that closes the file as an editor's tab does, and the page shows as it does before the
developer picks one. The lane's header beside it, as tall, holds the plus that comments on the file
itself at its left and Clear comments at its right, so the two read as one strip across the page and
stick at its top as the file scrolls. Clear comments asks first, in a dialog over the dimmed page,
saying how many threads of the file it deletes. The threads on the file itself lie at the top of the
lane, under the plus.

```text
+---------------------------------------------------------------------------------+
| spot  main  PR #12                          [=====-----  420K / 1M]  [g]  [s]  |
+---------------+-------------------------------------+---------------------------+
| > dev         | plugins/spot/README.md          [x] | [+]      [Clear comments] |
| v plugins     |-------------------------------------|---------------------------|
|   v spot      |  1  # spot                          |                           |
|     README.md |  2                                  |                           |
|               |##3##spot lets you give feedback...  |                           |
|               |##4##at the very place it's          |+lines 3-4 Say which...  ^+|
|               |  5                                  ||         (Your comment)  ||
|               |  6                                  || Claude Code's answer,   ||
|               |  7                                  || Reply on lines 3-4      ||
|               |  8                                  ||               [Resolve] ||
|               |  9                                  |+-------------------------+|
|               | 10                                  |(line 4  Why... o New    >)|
|               | 11  More text                       |(line 11 And here...     >)|
+---------------+-------------------------------------+---------------------------+
```

In the header, `[g]` is the globe of the language with its code, EN or JP, and `[s]` is the scheme
in use: a screen for System, a sun for Light, or a moon for Dark. `[x]` closes the file. In the open
card, `^` is its fold mark.

The selected lines' numbers turn into one solid pink stroke down the margin, and the lines beside
them take the pale `mark`. The comment form opens as a card in the lane beside the lowest selected
line, before the threads already there, or at the lane's top for the whole file, whose header then
takes the `mark`, so the comment sits where it's about. In the rendered view, a selected block takes
the `mark` and its number the pink, as lines do, and its comment form and threads lie beside the
block's top. The selected lines of a code block do as lines do, so its form and threads lie beside
the lowest of them. A selected cell takes the `mark` alone, as it has no number, and its form and
threads lie beside its row's top. Once sent, its thread opens as a card in its place, and the file
marks its lines, or its cell, in the same way while it's open. The open card pushes the cards after it down the lane, and the cards
before it move up where they have room, so that the open card stays beside its element. The open
thread of an element comes first among its threads, with the others folded under it. A folded card
is one row, with the start of its comment, and a dot and **New answer** while its thread holds an
answer that the developer hasn't read. A press on a row opens its thread. In the open card, its fold
mark, a chevron pointing up at its top right, takes the place of the row's chevron, and folds the
card, keeping the thread, as a press on its row does. It's named Collapse thread as the pointer rests on it.
Resolve lies at the card's bottom right, its word alone, as GitHub's Resolve conversation, and says
as the pointer rests on it that it takes the thread off the page. Neither the comment form nor the
reply field has a button to send: the line under each names the key that sends, and a button to
send shows there only where no key sends.

A file opens at its top with no thread open, and its threads may lie far below, where nothing says
they are. So while threads lie out of view, by where their elements start, the lane's top edge,
under its header, or its bottom edge holds an arrow that points their way with their count, such
as ↓ 3. On hover the arrow names itself Previous thread or Next thread. A press opens the nearest of them and
scrolls the page as little as it takes to show it, folding the one open before, so the developer
reaches the first thread of a file just opened at once and steps through the rest. Google Docs and
Word step between comments the same way. The arrows replace a counter such as < 2/3 > on the open card, which
shows only once a thread is open. Each arrow is an icon button with its count, on `raised` within
an edge in `rule`, as it lies over the cards that scroll under it, and it shows only while a thread
lies its way.

The corners stay small and keep a hierarchy: a card's are a step rounder than those of the
controls inside it, and a bubble's a step rounder than a card's, as it's the softest shape on the
page. A card's contents keep 4 of the spacing scale from its edges, as the
file's path keeps from the sides of its header, so the talk reads as roomy as the rest of the page.

## Components

Each look and each act of the page lives in one place in the code, so that one change to it
reaches every part that shows it, and the page keeps one look as it grows.

- **A route only picks what the address names.** The file and its lane are a feature of the file,
  so the route hands the path to that feature and holds no view of its own. A view then changes
  without a change to the addresses, and a page can show it under another address.
- **A look that two parts share is one Element.** A card, the header strip of a pane, an icon, and
  a line or a block that the developer picks each have one Element, as two copies of a look drift
  apart once one of them changes.
- **What a component works out without drawing lies in a `.ts` module beside it.** The cards that
  a lane holds, the element that a thread lies beside, and the leaf blocks of Markdown are such
  rules. Kept apart from the drawing, each reads as one rule, and a test can check it without a
  page.
- **An error that stops what the developer asked for shows in one way.** Every part notifies them
  of its message through `showError()` of [src/state/notices.ts](src/state/notices.ts), so each
  failure reads alike.
- **A name says what the part is.** Each component takes its name from the thing it shows on the
  page, such as `Card` and `ThreadChat`, and never from a part of UI SDK or of HTML, such as Panel
  or Aside, as those names stand for other things.
- **Each kind of callback takes one verb.** `onClick` is a press of a button, `onChoose` an option
  chosen among a control's, `onPick` a file or an element of a file that the developer picks to
  show or to comment on, and `onOpen` a card that opens or folds. A caller then knows from the verb
  what the developer did.

## Review against the brief

The first plan kept the page's former look: neutral grays, a near-black primary button, and a
highlighter yellow on the selected lines. That's the look any code tool gets by default, and
nothing in it came from reviewing a manuscript. The second plan took an editor's blue pencil as
its one accent and spent it only on what the developer points at.

The first plan also marked the selected lines with a stripe down their left edge. A stripe is the
default mark of a selected row, and a faint stripe alone doesn't stand out enough to read as a
state. The plan fills the selected lines' numbers solid, so that the selection reads as one stroke
in the margin.

The developer then asked for a page that's fun and pop, and the page took its look from pop
comics: print colors, ink outlines, hard offset shadows, pills, and the talk in balloons. Once the
page held the threads and the header's upkeep, the developer found it loud for a tool kept open all
day, and asked for it modern, keeping the pink that they like. The plan now keeps only the pink,
spent on three things, and drops the rest: the cyan chrome and the yellow cards turn to the grays,
the ink outlines and the shadows to 1px lines, and the pills to small corners. The pink no longer
marks the open file, the logo, or a border under the pointer, as each of them spent the accent on
something the developer doesn't act on. A neutral gray with no tint would read as the default of
any code tool again, so the grays lean faintly to the pink.

The header once spelled out each of its parts in words: the state of the link, a switch that named
both schemes, the context used in a sentence, and a labeled button for each command. The developer
found the words crowding the header. The page already shows a standing link, as it loads, and a
lost one, by a notification, so the header now names the link only while the page connects or once
the link ends. The context used turns into a bar with its tokens.

The switch and the two buttons first turned into icons named on hover. On trying them, the
developer pressed an icon of Compact or Clear by mistake, so the two keep small buttons with their
words. The scheme's icon showed the scheme that a press would turn to, a moon on a light page,
which read as the state the page was in, so it now shows the scheme in use, and the button turns
through the system's too, which the switch had no way back to. The icons first sat in 28px
buttons, smaller than the buttons with words beside them, so they take GitHub's 32px with a 16px
icon.

The developer also found the first quiet pink plain. Its grays leaned so faintly to the pink that
they read as the neutral grays of any code tool, its text was a near-black, and its dark page was
near-black too, which reads heavy over hours and is the default dark of a generated page. The grays
now lean to the pink enough to read as a rose ash, the text takes a plum ink, the pink a peony a
little deeper than before, and the dark page lifts to about GitHub's dark dimmed. The page still
holds one gray family and one pink.
Comment on the file, a button in the file's header, turns into the plus in the lane's header, as
the comment that it opens lies in the lane.

The code first had no colors of its own, to keep the page quiet. The developer asked for code
colored as their editor colors it. Colors of an editor's theme would bring hues that the page
holds nowhere else, so the code first took four colors mixed from the palette. On trying them, the
developer couldn't tell the code's colors apart, as the four were close rose hues and the rest of
the code stayed in the ink. The code now takes Catppuccin's Latte and Mocha, whose hues set each
kind of token apart and whose pinks sit near the page's peony. Rosé Pine has pinks near it too, but
developers use Catppuccin about four times as much, so more of them already read code in it.

The threads first opened in a conversation pane across the right of the page, marked beside their
elements by round stickers of a speech bubble, as Medium marks the responses beside a paragraph.
The developer pictured instead a lane of cards beside the file, as Google Docs keeps its comments,
with the one they read open beside its element. The developer comments on one place after another
and reads each answer as it comes, which a sticker hides behind a press, so the lane keeps its
width, and each closed thread's row shows the start of its comment and a new answer at a glance.
The comment form, which first lay over the lines below the selection, now opens in the lane too, so
every comment lies where the threads do.

On trying the lane, the developer found Close and Resolve, two buttons side by side, hard to tell
apart, and the Reply button needless beside the line that names the key that sends. Close turns
into the fold mark, at the other end of the card, and Resolve takes a check mark and a tooltip. The
quieter buttons lost their edge too, as an edge on each drew the eye from the talk. Compact and
Clear, beside Resolve and Resolve all, all read as taking something away, so the two move into the
menu of the context used, named as actions on Claude Code's conversation, each with a line on what
it does.

Trying the lane again, the developer looked for Resolve at the right of the card, where Google Docs
puts its check, and found its check mark needless beside a word that says what it does, so Resolve
moves to the card's bottom right as its word alone. The comment form's send button went too, as the
line under the field names the key that sends, as the reply field already did. Resolve all read as
resolving each thread, though it deletes them, so it turned into Clear comments, naming the comments
so it isn't taken for Clear conversation. The globe stayed the same as the language switched, so it
now shows the language in use beside it, as the scheme's icon shows the scheme. The dot before the
page's name read as a light of the link's state, which the header shows by words only while the link
isn't up, so the name stands alone. A file once picked stayed open with no way to close it, even
across reloads, so its header takes an x, as an editor's tab has.
