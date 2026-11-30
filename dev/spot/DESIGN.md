# The design of spot's page

spot's page is where a developer reviews their own repository's files beside Claude Code: they
read a file, point at its lines, and write what should change there, as an editor marks a
manuscript in its margin. This plan, made with Anthropic's
[frontend-design](https://github.com/anthropics/claude-plugins-official/tree/main/plugins/frontend-design)
skill, says why the page looks as it does. The values are in the tokens of
[src/App.css](src/App.css), and each part of the page is an Element of
[src/elements/](src/elements/) built from them.

## Principles

- **The file is the page.** The developer came to read their own code, so the file takes the
  room, on a sheet lighter than the chrome around it, and the header and the file tree stay quiet.
- **Blue pencil marks only what the developer points at.** An editor's blue pencil marks a
  manuscript, and no reader takes its marks for the text. On the page, the blue marks the selected
  lines, the open file, the action that sends a comment, the marks of the threads, and focus, and
  nothing else, so the eye goes straight to the place the feedback is about.
- **The developer points at an element, whatever the file.** The element under the mouse cursor, a
  line of a text file, shows a faint glow of the pencil's blue on its frame, so that the developer
  knows which element a press picks. Each element that has threads keeps one mark in the lane at
  the right of the element, a speech bubble with the count of its threads, as Medium shows the
  responses beside a paragraph, so the talk stays at its place. The threads open in a conversation
  pane at the right of the file, not over it, so a long talk never hides the element it's about,
  which stays marked while they're open.
- **The code reads as it does in the developer's editor.** The page sets the code in the
  system's monospace face, at the size and line height of a terminal, with no colors of its own.
- **The page follows the system's light or dark.** The terminal beside it does, so the page
  matches it with no setting.
- **Each surface shows its depth.** The file's sheet lies flat on the page. The comment form and
  the notifications float over the sheet, so they cast a shadow and have rounder corners than the
  controls inside them. The comment form and the conversation pane also take a background of their
  own, so the talk doesn't blend into the file beside or beneath it.
- **A thread reads as a chat.** The developer's own messages lie in bubbles at the right, as in a
  chat app such as LINE, and Claude Code's answers lie at the left across the thread's width, with
  no bubble, as they run long, with their Markdown rendered in the chrome's type. Neither carries a
  name, as the side shows who wrote it. Of an element's threads, only the one the developer reads is
  open, the others folded to a row each, so the talk at hand reads without the rest.

## Color

Each color takes the name of its role and has two values: one for light and one for dark. The
greys lean toward a cool slate, so the blue pencil stands out against them, and the page needs no
second accent.

| Role                 | What it colors                                                    |
| -------------------- | ----------------------------------------------------------------- |
| `canvas`             | The chrome: the header and the file tree                          |
| `sheet`              | The file that the developer reviews                               |
| `raised`             | The notifications, and every field and button, a thread's among them |
| `float`              | The comment form, which floats over the sheet, and the conversation pane |
| `bubble`             | The developer's own messages in a thread                          |
| `ink`, `ink-muted`   | Text, and the text that only helps: line numbers and hints        |
| `rule`               | The lines between the regions of the page, and the borders dragged between the panes |
| `input`              | The edges of controls                                             |
| `hover`              | What a pointer rests on                                           |
| `pencil`, `on-pencil` | The marks of the blue pencil, the threads' marks and the dot of an answer not yet read among them, and the text on them |
| `mark`               | The selected lines, the element of the open thread, and the open file in the tree |
| `focus`              | The keyboard focus                                                |
| `danger`             | What failed                                                       |

Text has a contrast ratio of at least 4.5:1 against its background. The edges of controls, the
blue pencil's marks, and focus rings have at least 3:1 against what lies beside them. Both hold in
light and in dark. The `rule`s and the pale `mark` need no such contrast, as they only group what
something else shows: the selected lines' numbers carry the selection, and the pencil-blue name
carries the open file.

The glow on the element under the cursor, the shadow `glow`, is the pencil's blue, faint, so it
shows where a press lands without taking the eye from the selected lines. It needs no contrast, as
the press itself shows what it picked.

A field for text has a thin edge in `input`, which turns `pencil` while it has focus, in place of
a thick ring, so that the talk in a thread draws the eye before the field to reply in.

A focus ring lies outside its control, except in the file's margin. There the lines' numbers touch
each other, so a ring outside one would lie under its neighbors. The ring lies inside the number
instead, in `focus`, or in `on-pencil` on a selected number, since `focus` would barely show on the
pencil.

## Type

- **System sans-serif** sets the chrome and the comments. The developer writes comments in their
  own language, often Japanese, and the system's face holds its kana and kanji.
- **System monospace** sets the code and its path, as the developer's editor does.

The scale has three sizes: `body` for the chrome and the comments, `code` for the file, with the
taller line height of a terminal, and `title` for the name of the page.

## Layout

The page is a frame of the header, the file tree at the left, the file in the middle, and the
conversation pane at the right while threads are open. The developer drags the border between
each two to share the width, which turns the pencil's blue under the pointer. All text starts at
the left edge, and the code keeps its own indentation. The file's own header holds its path, the
button that comments on the whole file, and the mark of the threads on the whole file. A lane at
the right of the file holds the mark of each line that has threads.

```text
+---------------------------------------------------------------------------------+
| spot                                                                  Connected |
+---------------+-------------------------------------+---------------------------+
| > dev         | plugins/spot/README.md [Comment...] | Threads on line 4         |
| v plugins     |-------------------------------------|---------------------------|
|   v spot      |  1  # spot                          | lines 3-4 Why... (o) New >|
|     README.md |  2                                  |---------------------------|
|               |##3##spot lets you give feedback...  | lines 3-4 Say which...  v |
|               |##4##at the very place it's   [=]2   |           (Your comment)  |
|               |  5                                  | Claude Code's answer,     |
|               |  6                                  | across the thread's width.|
|               |  7                                  | Reply on lines 3-4        |
|               |  8                                  | [Close][Resolve]  [Reply] |
+---------------+-------------------------------------+---------------------------+
```

The selected lines' numbers turn into one solid blue stroke down the margin, as a pencil marks the
lines of a manuscript, and the lines beside them take the pale `mark`. The comment form lies
over the lines below the last selected line, aligned with the code, so the comment sits where it's
about. Once sent, its thread opens in the conversation pane, and the file marks its lines in the
same way while it's open. The line's speech bubble in the lane at the right counts its threads,
opens them again once closed, and carries a dot while one holds an answer that the developer
hasn't read, as the thread's row says **New answer**. A thread's Close and Resolve sit at its
bottom left, apart from Reply at the right, so the action that sends stays where the comment form
keeps it.

## Review against the brief

The first plan kept the page's former look: neutral greys, a near-black primary button, and a
highlighter yellow on the selected lines. That's the look any code tool gets by default, and
nothing in it came from reviewing a manuscript. The plan now takes the editor's blue pencil as its
one accent and spends it only on what the developer points at.

The first plan also marked the selected lines with a stripe down their left edge. A stripe is the
default mark of a selected row, and a faint stripe alone doesn't stand out enough to read as a
state. The plan now fills the selected lines' numbers solid, so that the selection reads as one
stroke in the margin.
