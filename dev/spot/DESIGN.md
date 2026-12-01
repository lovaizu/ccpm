# The design of spot's page

spot's page is where a developer reviews their own repository's files beside Claude Code: they
read a file, point at a spot in it, and talk about what should change there. This plan, made with
Anthropic's
[frontend-design](https://github.com/anthropics/claude-plugins-official/tree/main/plugins/frontend-design)
skill, says why the page looks as it does. The values are in the tokens of
[src/App.css](src/App.css), and each part of the page is an Element of
[src/elements/](src/elements/) built from them.

## Principles

- **The page plays like a comic.** The talk on the page is a dialog about a place, as a comic's
  balloons are, so the page takes its look from pop comics: flat print colors, ink outlines, and
  hard, flat shadows. It stays a tool to read code in, so the look shows on what the developer
  points at and talks with, and the code keeps its plain sheet.
- **The file is the page.** The developer came to read their own code, so the file takes the
  room, on a sheet lighter than the chrome around it, and the header and the file tree stay quiet.
- **One pink spot marks what the developer points at.** The page's name is a spot, and one hot
  pink, the color `spot`, marks the selected lines, the open file, the action that sends a comment,
  and a new answer, and nothing else, so the eye goes straight to the place the feedback is about. The pink dot beside the page's name in the header is its
  logo.
- **The developer points at an element, whatever the file.** The element under the mouse cursor, a
  line of a text file, shows a faint glow of the pink on its frame, so that the developer knows
  which element a press picks. Each thread is a card in a lane at the right of the file, beside
  its element, as Google Docs keeps its comments beside the text, so the talk stays at its place.
  The lane lies beside the file, not over it, so a long talk never hides the element it's about,
  which stays marked while its thread is open.
- **The code reads as it does in the developer's editor.** The page sets the code in the
  system's monospace face, at the size and line height of a terminal, with no colors of its own.
- **The page starts in the system's light or dark.** The terminal beside it does, so the page
  matches it with no setting. A switch in the header turns the page to Light or Dark, and the page
  keeps that choice across reloads, for a developer who wants another than the system's.
- **Each surface shows its depth.** The file's sheet lies flat on the page. The comment form's card,
  the open thread's card, and the notifications float, as a comic's panels: they have an ink
  outline, a hard shadow, and rounder corners than the controls inside them. The comment form and
  the threads' cards also take a background of their own, so the talk doesn't blend into the file
  beside them. Their contents keep 4 of the spacing scale from a card's left and right edges, as the
  file's path keeps from the sides of its header, so the talk reads as roomy as the rest of
  the page.
- **A thread reads as a chat.** The developer's own messages lie in comic balloons at the right,
  each with its tail toward the developer's side, as in a chat app such as LINE, and Claude Code's
  answers lie at the left across the thread's width, with no balloon, as they run long, with their
  Markdown rendered in the chrome's type. Neither carries a name, as the side shows who wrote it.
  Another AI's quick answer, which says at once what Claude Code is busy with while a comment
  waits, is a third voice that the side can't tell apart, so it lies at the left in muted text,
  inside a dashed edge, under a label that says it isn't Claude Code's answer.
  Only the thread the developer reads is open, the others folded to a row each, so the talk at
  hand reads without the rest.
- **Motion answers the developer, with two exceptions.** A button gives a little as it's pressed,
  and the switch's outline slides to the new choice. The only motions that come unasked are the dot
  of a new answer, which pops in once, and the ring under a comment that turns while Claude Code
  works on it, as both tell the developer of the answer they wait for. Claude Code hands each
  question to a subagent in the background, so several rings may turn at once, one in each thread
  whose answer is on its way, and each stops as its own answer comes, in any order. None of it moves where the
  system asks for reduced motion.

## Color

Each color takes the name of its role and has two values: one for light and one for dark. The
colors are the inks of comic print: a pale cyan chrome, a pale yellow for the talk, a hot pink spot,
and a deep violet ink in place of black. The darker cyan of `focus` is the one other strong color,
kept apart from the pink so that focus never reads as a mark.

| Role               | What it colors                                                                                  |
| ------------------ | ----------------------------------------------------------------------------------------------- |
| `canvas`           | The chrome: the header, the file tree, and the lane of threads                                  |
| `sheet`            | The file that the developer reviews                                                             |
| `raised`           | The notifications, every field and button, a thread's among them, and the switch's choice      |
| `float`            | The comment form's card and the threads' cards                                                  |
| `bubble`           | The developer's own messages in a thread                                                        |
| `ink`, `ink-muted` | Text, the outlines and tails of the comic's panels and balloons, and the text that only helps: line numbers, hints, and another AI's quick answer |
| `rule`             | The lines between the regions of the page, the borders dragged between the panes, the edges of folded cards, and the dashed edge of another AI's quick answer |
| `input`            | The edges of controls                                                                           |
| `hover`            | What a pointer rests on, and the track of the switch                                            |
| `spot`, `on-spot`  | What the developer points at, the logo, and a new answer among them, and the text on them      |
| `mark`             | The selected lines, the element of the open thread, and the open file in the tree               |
| `focus`            | The keyboard focus                                                                              |
| `warn`             | The context used past 85%, with its word to compact                                             |
| `danger`           | What failed                                                                                     |

Text has a contrast ratio of at least 4.5:1 against its background. The edges of controls, the
pink of a new answer, and focus rings have at least 3:1 against what lies beside them. Both hold in light and
in dark. The `rule`s and the pale `mark` need no such contrast, as they only group what something
else shows: the selected lines' numbers carry the selection, the pink name carries the open
file, and its label carries another AI's quick answer.

The glow on the element under the cursor, the shadow `glow`, is the pink, faint, so it shows where
a press lands without taking the eye from the selected lines. It needs no contrast, as the press
itself shows what it picked.

A field for text has a thin edge in `input`, which turns `spot` while it has focus, in place of a
thick ring, so that the talk in a thread draws the eye before the field to reply in.

A focus ring lies outside its control, except in the file's margin. There the lines' numbers touch
each other, so a ring outside one would lie under its neighbors. The ring lies inside the number
instead, in `focus`, or in `on-spot` on a selected number, since `focus` would barely show on the
pink.

## Type

- **System sans-serif** sets the chrome and the comments. The developer writes comments in their
  own language, often Japanese, and the system's face holds its kana and kanji. The page loads no
  face of its own, as it loads nothing from other sites.
- **System monospace** sets the code and its path, as the developer's editor does.

The scale has three sizes: `body` for the chrome and the comments, `code` for the file, with the
taller line height of a terminal, and `title` for the name of the page, in the heaviest weight and
set tight, as a comic's logo. Buttons, a thread's place on its row, and a new answer take a
semibold weight.

## Layout

The page is a frame of the header, the file tree at the left, the file in the middle, and the lane
of threads at the right. The lane keeps the same width with a card open or with every card
folded. The developer drags the border between each two to share the width, which turns pink
under the pointer. The file and the lane scroll as one, so each card stays beside its element. All text
starts at the left edge, and the code keeps its own indentation. The header holds the page's name
at the left, with the branch and its pull request, and at the right the context used, Compact and
Clear, the session's state, and the switch between Light and Dark. The
file's own header holds its path and the button that comments on the whole file, and the threads
on the whole file lie at the top of the lane, beside the path.

```text
+---------------------------------------------------------------------------------+
| (o) spot main PR #12 Context used: 42% (Compact)(Clear) Connected ((Light)Dark) |
+---------------+-------------------------------------+---------------------------+
| > dev         | plugins/spot/README.md (Comment...) | (the file  Overall...   >)|
| v plugins     |-------------------------------------|                           |
|   v spot      |  1  # spot                          |                           |
|     README.md |  2                                  |                           |
|               |##3##spot lets you give feedback...  |                           |
|               |##4##at the very place it's          |+lines 3-4 Say which...  v+|
|               |  5                                  ||         (Your comment)  ||
|               |  6                                  || Claude Code's answer,   ||
|               |  7                                  || Reply on lines 3-4      ||
|               |  8                                  || (Close)(Resolve)(Reply) ||
|               |  9                                  |+-------------------------+|
|               | 10                                  |(line 4  Why... (o) New  >)|
|               | 11  More text                       |(line 11 And here...     >)|
+---------------+-------------------------------------+---------------------------+
```

The selected lines' numbers turn into one solid pink stroke down the margin, and the lines beside
them take the pale `mark`. The comment form opens as a card in the lane beside the last selected
line, before the threads already there, or at the lane's top for the whole file, whose header then
takes the `mark`, so the comment sits where it's about. Once sent, its thread opens as a card in its
place, and the file marks its lines in the same way while it's open.
The open card pushes the cards after it down the lane, and the cards before it move up where they
have room, so that the open card stays beside its element. The open thread of an element comes
first among its threads, with the others folded under it. A folded card is one row, with the
start of its comment, and a dot and **New answer** while its thread holds an answer that the
developer hasn't read. A press on a row opens its thread. A thread's Close and Resolve sit at its
bottom left, apart from Reply at the right, so the action that sends stays where the comment form
keeps it. Buttons and the switch are pills, as round as a spot.

## Review against the brief

The first plan kept the page's former look: neutral greys, a near-black primary button, and a
highlighter yellow on the selected lines. That's the look any code tool gets by default, and
nothing in it came from reviewing a manuscript. The second plan took an editor's blue pencil as
its one accent and spent it only on what the developer points at.

The first plan also marked the selected lines with a stripe down their left edge. A stripe is the
default mark of a selected row, and a faint stripe alone doesn't stand out enough to read as a
state. The plan fills the selected lines' numbers solid, so that the selection reads as one stroke
in the margin.

The developer then asked for a page that's fun and pop. The blue pencil on cool slate greys read
as a careful office tool, so the plan now takes its look from pop comics, as the talk on the page
is a dialog in balloons. A first pass at it put a halftone of dots behind the header, as comic
print has. That decorated the chrome without telling the developer anything, and it took the eye
from the file, so the plan drops it, and the pink spot beside the name carries the page's identity
alone. The ink outlines and hard shadows go only on what floats and on the balloons, so the sheet
of code stays as plain as an editor's.

The threads first opened in a conversation pane across the right of the page, marked beside their
elements by round stickers of a speech bubble, as Medium marks the responses beside a paragraph.
The developer pictured instead a lane of cards beside the file, as Google Docs keeps its comments,
with the one they read open beside its element, so the plan drops the pane and the stickers, and
the cards themselves stand beside what they're about. A lane as wide as the cards then stood mostly
empty while the developer kept every card closed, and the developer missed the stickers, so the lane
narrowed to the stickers while nothing was open, and widened to the cards once the developer
pressed one. The developer, though, comments on one place after another and reads each answer as
it comes, and a sticker hides both behind a press. The lane now keeps its width, and each closed
thread's row shows the start of its comment and a new answer at a glance, so the plan drops the
stickers again.
The comment form, which first lay over the lines below the selection, now opens in the lane too, so
every comment lies where the threads do.
