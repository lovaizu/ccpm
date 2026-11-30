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
  the marks of the threads, and the dot of a new answer, and nothing else, so the eye goes straight
  to the place the feedback is about. The pink dot beside the page's name in the header is its
  logo.
- **The developer points at an element, whatever the file.** The element under the mouse cursor, a
  line of a text file, shows a faint glow of the pink on its frame, so that the developer knows
  which element a press picks. Each element that has threads keeps one mark in the lane at the right
  of the element, a round sticker of a speech bubble with the count of its threads, as Medium shows
  the responses beside a paragraph, so the talk stays at its place. The threads open in a
  conversation pane at the right of the file, not over it, so a long talk never hides the element
  it's about, which stays marked while they're open.
- **The code reads as it does in the developer's editor.** The page sets the code in the
  system's monospace face, at the size and line height of a terminal, with no colors of its own.
- **The page starts in the system's light or dark.** The terminal beside it does, so the page
  matches it with no setting. A switch in the header turns the page to Light or Dark, and the page
  keeps that choice across reloads, for a developer who wants another than the system's.
- **Each surface shows its depth.** The file's sheet lies flat on the page. The comment form and
  the notifications float over the sheet, as a comic's panels: they have an ink outline, a hard
  shadow, and rounder corners than the controls inside them. The comment form and the conversation
  pane also take a background of their own, so the talk doesn't blend into the file beside or
  beneath it.
- **A thread reads as a chat.** The developer's own messages lie in comic balloons at the right,
  each with its tail toward the developer's side, as in a chat app such as LINE, and Claude Code's
  answers lie at the left across the thread's width, with no balloon, as they run long, with their
  Markdown rendered in the chrome's type. Neither carries a name, as the side shows who wrote it. Of
  an element's threads, only the one the developer reads is open, the others folded to a row each,
  so the talk at hand reads without the rest.
- **Motion answers the developer, with one exception.** A button gives a little as it's pressed,
  and the switch's outline slides to the new choice. The only motion that comes unasked is the dot
  of a new answer, which pops in once, as it's news the developer waits for. None of it moves
  where the system asks for reduced motion.

## Color

Each color takes the name of its role and has two values: one for light and one for dark. The
colors are the inks of comic print: a pale cyan chrome, a pale yellow for the talk, a hot pink spot,
and a deep violet ink in place of black. The darker cyan of `focus` is the one other strong color,
kept apart from the pink so that focus never reads as a mark.

| Role               | What it colors                                                                                  |
| ------------------ | ----------------------------------------------------------------------------------------------- |
| `canvas`           | The chrome: the header and the file tree                                                        |
| `sheet`            | The file that the developer reviews                                                             |
| `raised`           | The notifications, every field and button, a thread's among them, and the switch's choice      |
| `float`            | The comment form, which floats over the sheet, and the conversation pane                        |
| `bubble`           | The developer's own messages in a thread                                                        |
| `ink`, `ink-muted` | Text, the outlines and tails of the comic's panels and balloons, and the text that only helps: line numbers and hints |
| `rule`             | The lines between the regions of the page, and the borders dragged between the panes            |
| `input`            | The edges of controls                                                                           |
| `hover`            | What a pointer rests on, and the track of the switch                                            |
| `spot`, `on-spot`  | What the developer points at, the logo, the threads' marks, and the dot of a new answer among them, and the text on them |
| `mark`             | The selected lines, the element of the open thread, and the open file in the tree               |
| `focus`            | The keyboard focus                                                                              |
| `danger`           | What failed                                                                                     |

Text has a contrast ratio of at least 4.5:1 against its background. The edges of controls, the
pink marks, and focus rings have at least 3:1 against what lies beside them. Both hold in light and
in dark. The `rule`s and the pale `mark` need no such contrast, as they only group what something
else shows: the selected lines' numbers carry the selection, and the pink name carries the open
file.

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
set tight, as a comic's logo. The marks take a bold weight, as a comic's lettering does, and
buttons a semibold one.

## Layout

The page is a frame of the header, the file tree at the left, the file in the middle, and the
conversation pane at the right while threads are open. The developer drags the border between
each two to share the width, which turns pink under the pointer. All text starts at the left edge,
and the code keeps its own indentation. The header holds the page's name at the left, and the
session's state and the switch between Light and Dark at the right. The file's own header holds its
path, the button that comments on the whole file, and the mark of the threads on the whole file. A
lane at the right of the file holds the mark of each line that has threads.

```text
+---------------------------------------------------------------------------------+
| (o) spot                                             Connected  ((Light) Dark ) |
+---------------+-------------------------------------+---------------------------+
| > dev         | plugins/spot/README.md (Comment...) | Threads on line 4         |
| v plugins     |-------------------------------------|---------------------------|
|   v spot      |  1  # spot                          | lines 3-4 Why... (o) New >|
|     README.md |  2                                  |---------------------------|
|               |##3##spot lets you give feedback...  | lines 3-4 Say which...  v |
|               |##4##at the very place it's   ([=]2) |         (Your comment)    |
|               |  5                                  |                       \/  |
|               |  6                                  | Claude Code's answer,     |
|               |  7                                  | across the thread's width.|
|               |  8                                  | Reply on lines 3-4        |
|               |  9                                  | (Close)(Resolve)  (Reply) |
+---------------+-------------------------------------+---------------------------+
```

The selected lines' numbers turn into one solid pink stroke down the margin, and the lines beside
them take the pale `mark`. The comment form lies over the lines below the last selected line,
aligned with the code, so the comment sits where it's about. Once sent, its thread opens in the
conversation pane, and the file marks its lines in the same way while it's open. The line's sticker
in the lane at the right counts its threads, opens them again once closed, and carries a dot while
one holds an answer that the developer hasn't read, as the thread's row says **New answer**. A
thread's Close and Resolve sit at its bottom left, apart from Reply at the right, so the action
that sends stays where the comment form keeps it. Buttons, the switch, and the stickers are pills,
as round as a spot.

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
of code stays as plain as an editor's. The stickers take the pink outline of the spot instead.
