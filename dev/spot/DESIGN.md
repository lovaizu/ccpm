# The design of spot's page

spot's page is where a developer looks at what Claude Code made in their repository: they point at
what catches their eye, say in a few words what to fix, and go on to the next place, as [spot's
product vision](../../plugins/spot/PRODUCT.md) says. This plan, made with Anthropic's
[frontend-design](https://github.com/anthropics/claude-plugins-official/tree/main/plugins/frontend-design)
skill, says why the page looks as it does. The values are in the tokens of
[src/App.css](src/App.css), and each part of the page takes its look from them, in the folder of its
layer that the [architecture strategy](../../plugins/spot/ARCHITECTURE.md#directory-structure)
names.

## Principles

- **Quiet pink.** The developer keeps the page open beside their editor for hours, so it stays
  calm: one family of rose-tinted grays, a plum ink, 1px lines, and small corners. One pink, the
  color `spot`, marks only what the developer acts on: the lines that they picked, the button that
  sends or agrees, and a new answer. With nothing else in pink, the eye goes straight to the place
  that the feedback is about and to the answer that waits.
- **The file is the page.** The developer came to look at what Claude Code made, so the file takes
  the room, on a sheet lighter than the chrome, and the header and the file tree stay quiet.
- **Lines draw the structure, not shadows.** A 1px line and a background of its own set apart each
  region and card, so nothing but the pink stands out.
- **The developer points at an element, whatever the file.** A line, or in rendered Markdown a
  block, a line of a code block, or a table's cell, glows faintly under the cursor, so the developer
  knows what a press picks. A press picks the unit that says one thing, such as a cell of a table,
  and the comment still names its source lines, so Claude Code finds the place. When the page copies
  a selection, a short word says so briefly over the point where the drag ended, where the
  developer's eyes are. Each thread is a card in a lane beside its element, as Google Docs keeps its
  comments, and the lane lies beside the file, not over it, so a long talk never hides what it's
  about. An HTML file keeps its clicks, so its links and a deck's slides work as in a browser, and
  **Point** in the file's header makes the next click a pick, as a browser's element picker does.
  While it's on, the element under the pointer lights in the pink, as it marks what a press picks.
  The threads of an HTML file lie beside the file's header, as the page can't see where the frame
  lays out each element.
- **The code reads as it does in the developer's editor.** The code takes the system's monospace
  face and Catppuccin's colors, Latte on a light page and Mocha on a dark one, as an editor colors
  it. The page carries only the languages common in repositories, so every copy of spot stays small.
- **A document reads as it renders.** A Markdown file opens rendered, as GitHub shows it, since a
  developer reviews a document by how it reads first. Whatever GitHub renders, the page renders
  too, and what it can't shows its source with a line that says so, as a block that silently
  differs from GitHub would mislead the review. Mermaid draws in the page's colors, and the
  repository's images show as images, so an SVG runs none of its script. An image of another site
  loads over `https:` with no referrer, as GitHub and VS Code show one, and an `http:` one shows
  its alt text, as it would travel unguarded.
- **A rendered file looks like a document, not like its source.** It lies on a sheet of its own
  with a 1px edge, on the chrome's gray, with GitHub's heading scale and a line under the first two
  levels, so the two views differ at a glance. Its line numbers stay in the margin left of the
  sheet, as they number the source, not the document. Claude Code's answers keep the chrome's
  compact type, as a card in the lane has no room for a document's. An HTML file takes neither the
  sheet nor the line numbers: it fills the pane in a frame, on the browser's own light canvas
  unless it asks for a dark one, as its own styles say how it looks.
- **A link in a document takes an underline, not the pink,** as a page full of links would spend
  the pink that marks what the developer acts on.
- **The page starts in the system's light or dark,** as the terminal beside it does. The dark page
  is a dimmed one, about as light as GitHub's dark dimmed, as a lifted dark reads easier over hours
  than a near-black.
- **The page speaks the developer's language.** Its own words come in English or Japanese, starting
  in the browser's language. **Translate** in a file's header shows the file's prose in the page's
  language. Each paragraph, heading, and line shows its translation in its own place once it comes,
  and its words as written until then, so the file reads at once and keeps its layout. Claude Code's
  answers stay in the language of the developer's conversation, as the page only shows them.
- **An icon button shows the state in use, and its name on hover the state that a press turns to,**
  as the scheme's icon and the language's EN or JP do. The button that opens and folds all the
  folders shows in its icon what a press does instead, as the folders have no one state to show
  while only some are open. An icon button takes GitHub's size, so it lines up with a button with
  words. The icons are Lucide's, a common open set drawn in the same 24-grid lines at a 2px stroke,
  so each new icon matches the others without a hand drawing of its own.
- **The page carries no text that says what its UI already shows,** such as a tooltip on a button
  whose word names it, a line on what an item of a menu or a confirmation does, or guidance in an
  empty pane, as the UI already shows the developer what such text would say, and the text only
  repeats it. The rule holds for the whole page. An icon button's name on hover stays, as an icon
  has no word to name it, and so does the hint of a field's keys, as the field shows no button to
  send.
- **The pull request's icon takes the color of its state, as GitHub's does,** green while open,
  purple once merged, and red once closed, so the state reads at a glance without a word beside
  it.
- **spot's version and licenses lie in About, opened from its name, not in a footer,** as
  developer tools keep them, and the file needs the page's height.
- **A thread reads as a chat.** The developer's messages lie in bubbles at the right, and Claude
  Code's answers across the thread at the left with no bubble, as they run long. The side shows who
  wrote each, so neither carries a name. Only the thread the developer reads is open, the others
  folded to a row each.
- **Motion answers the developer, with two exceptions:** the dot of a new answer and the ring of an
  answer or a translation on its way, as each tells of what the developer waits for. None of it
  moves where the system asks for reduced motion.

## Color

Each color takes the name of its role and has a value for light and one for dark. All but `spot`,
`mark`, `warn`, `danger`, and the alerts' hues are steps of the one gray family, so the grays and
the pink read as one palette.

| Role               | What it colors                                                                           |
| ------------------ | ---------------------------------------------------------------------------------------- |
| `canvas`           | The chrome: the header, the file tree, and the lane                                      |
| `sheet`            | The file                                                                                 |
| `raised`           | The notifications, menus, dialogs, fields, and the lane's arrows                         |
| `float`            | The cards of the lane                                                                    |
| `bubble`           | The developer's own messages                                                             |
| `ink`, `ink-muted` | Text, and the text that only helps: line numbers and hints                               |
| `rule`             | The 1px lines, and the edges of the cards                                                |
| `input`            | The edges of fields, the border that the developer drags, and a rewritten block's bar    |
| `hover`            | What the pointer rests on, the open file in the tree, and quiet buttons                  |
| `hover-deep`       | A quiet button under the pointer, and a file's count of threads                          |
| `spot`, `on-spot`  | The selected numbers, the button that sends or agrees, a new answer, and the tab's icon  |
| `mark`             | The selected lines, blocks, and cells, and the open thread's element                     |
| `focus`            | The keyboard focus                                                                       |
| `warn`             | The context used once it runs low                                                        |
| `danger`           | What failed, a caution, a closed pull request's icon, a removed block, and removed words |
| `note`             | The alert of a note                                                                      |
| `tip`              | The alert of a tip, an open pull request's icon, an added block, and added words' ground |
| `important`        | The alert of what's important, and a merged pull request's icon                          |

The alerts take GitHub's hues, blue, green, and purple, dulled toward the grays, as a reader knows
an alert's kind by its color at a glance, and the warning and the caution take `warn` and
`danger`.

The code takes no role of the palette. Its colors are Catppuccin's, as the palette's few hues gave
the kinds of token colors too close to tell apart, and Catppuccin's pinks sit near the page's. The
code lies on the page's own grounds, so the selection still shows.

Text has a contrast ratio of at least 4.5:1 against its background, and the edges of fields, the
pink of a new answer, the fill of the context used, and focus rings at least 3:1. Both hold on the
light page and on the dark one. The code keeps Catppuccin's own colors, about 2:1 on the light page as on Latte's own ground.
The `rule`s, the pale `mark`, and the glow under the cursor need no contrast, as they only group or
hint at what something else shows.

A button with a word rests on a light gray with no edge, as its word marks it as a button, so only
the pink one stands out. A field's edge turns `focus` with focus, in place of a thick ring, so the
talk draws the eye before the field. `focus` is the darkest gray, as pink would read as a mark.

## Type

- **System sans-serif** sets the chrome, the comments, and rendered Markdown, as the system's face
  holds the kana and kanji that a developer often writes in. The page loads no face of its own for
  text.
- **System monospace** sets the code, its path, and the branch, as the developer's editor does.

The scale has few sizes, and the weight alone sets a label apart from the text. A rendered document
adds sizes for its text and its headings, near GitHub's. Kana and kanji read better with more room
between lines, so its lines lie a little farther apart than GitHub's. KaTeX's own fonts set the
math, carried with the page, as it loads no font from other sites.

## Layout

The page is a frame of the header, the file tree at the left, the file in the middle, and the lane
of threads at the right. The lane shows from the start and keeps its width, so the page keeps one
layout, and only the developer hides the file tree. The file and the lane scroll as one, so each
card stays beside its element.

```text
+---------------------------------------------------------------------------------+
| spot  main  PR #12                     [=====-----  420K / 1M]  [m]  [g]  [s]  |
+---------------+-------------------------------------+---------------------------+
| [f]       [o] | plugins/spot/README.md          [x] | [+]      [Clear comments] |
|---------------|-------------------------------------|---------------------------|
| > dev         |  1  # spot                          |                           |
| v plugins     |  2                                  |                           |
|   v spot      |##3##spot lets you give feedback...  |                           |
|     README.md |##4##at the very place it's          |+lines 3-4 Say which...  ^+|
|               |  5                                  ||         (Your comment)  ||
|               |  6                                  || Claude Code's answer,   ||
|               |  7                                  ||               [Resolve] ||
|               |  8                                  |+-------------------------+|
|               |  9                                  |(line 11 And here...     >)|
+---------------+-------------------------------------+---------------------------+
```

`[f]` hides and shows the file tree, `[o]` opens or folds all its folders, `[m]` is the workers'
model, `[g]` the language with its code, `[s]` the scheme in use, `[x]` closes the file, and `^`
folds the open card.

- **The button that hides the file tree lies on top of it, at its left end,** as GitHub has it, so
  the developer finds it at what it hides. With the tree hidden, it stays at the same spot, before
  the file's path, so a second press there brings the tree back. The file's pane keeps an empty
  header where it has no path to show, so the button covers no text. The tree stays hidden over a
  reload and in every repository, and comes back at the width it had.
- **Only that button hides the file tree, not a drag or a double-click of its border,** as a tree
  that a slip of the mouse hides reads as lost.
- **One button at the right end of the same row opens and folds all the folders,** so the developer
  finds a file at a glance and gets the short tree back. It folds them only once every one is open,
  as a developer with some folders open more likely looks for a file in the others. The row is as
  tall as the file's and the lane's headers, so the three read as one strip, and it stays in place
  as the tree scrolls.
- **The file tree counts the threads** in grays, not pink, as a thread is a place to come back to,
  not something to act on at once.
- **A new answer shows in the file tree too,** as the lane's pink dot, after its file's count and
  on each folder that holds it, in place of the gray mark, so the developer notices an answer on a
  file they closed, its folder folded, and follows the dots to it.
- **The selected lines' numbers turn into one solid pink stroke** down the margin, as a faint
  stripe alone doesn't read as a state.
- **The comment form opens in the lane** beside what it's on, so every comment lies where the
  threads do.
- **The comment form and its thread start with the selected words as a quote,** the thread's quote
  on the developer's side, as a quote shows in Claude Code's answers, so a developer who reads the
  thread again finds which words they asked about. The form's label and the thread's header still
  name the lines alone, as a long selection would only repeat the quote there.
- **With no file open, the lane holds the questions asked on no file,** and its plus asks Claude
  Code a new one, so the developer asks at once, before they pick a file. A question is about no
  element of a file, so it lies in no file's lane, and closing the file brings the questions back.
- **Resolve lies at the card's bottom right as its word alone,** as GitHub's Resolve conversation
  does, and the fold mark at the other end, so the two aren't taken for each other.
- **No field has a button to send,** as the hint of its keys names the key that sends. A button
  shows only where no key sends.
- **The hint of a field's keys lies at the right of the row of its buttons, before any such as
  Resolve,** in the place of the button to send where no key sends. The way to send thus lies at
  the bottom right of every field. The developer chose it on the page over the layouts of Slack and
  GitHub.
- **The lane's arrows point to threads out of view,** with their count, as a file opens at its top
  where nothing says that threads lie below. Google Docs and Word step between comments the same
  way. An arrow carries the pink dot after its count where a thread that way holds a new answer,
  as the file tree does, so the developer reading elsewhere in the file sees which way the answer
  lies.
- **Compact and Clear lie in the menu of the context used,** named as actions on Claude Code's
  conversation, as beside Resolve they read as taking a thread away.
- **Clear comments, not Resolve all,** as it deletes the threads, and the word names the comments so
  it isn't taken for Clear conversation.

The corners keep a hierarchy: a card's are a step rounder than its controls', and a bubble's a step
rounder than a card's.

## Components

Each look and each act of the page lives in one place in the code, so one change to it reaches
every part that shows it.

- **A route only picks what the address names,** so a view changes without a change to the
  addresses.
- **A look that two parts share is one Element,** as two copies drift apart once one changes.
- **What a component works out without drawing lies in a `.ts` module beside it,** so each reads as
  one rule and a test checks it without a page.
- **An error that stops what the developer asked for shows through `showError()`** of
  [src/elements/notices/notices.ts](src/elements/notices/notices.ts), so each failure reads alike.
- **A name says what the part is,** such as `Card` and `ThreadChat`, never a part of UI SDK or HTML,
  such as Panel, as those stand for other things.
- **Each kind of callback takes one verb:** `onClick` a press of a button, `onChoose` an option,
  `onPick` a file or an element that the developer picks, `onSelect` text that the developer selects
  with the mouse, and `onOpen` a card that opens or folds, so a caller knows from the verb what the
  developer did.

## Options that lost

- **Neutral grays with a yellow highlighter,** the look any code tool gets by default.
- **A pop-comics look** of print colors, ink outlines, and hard shadows, which the developer found
  loud for a tool kept open all day.
- **Grays so faintly pink that they read neutral,** with a near-black text and dark page, which read
  plain and heavy.
- **Four code colors mixed from the palette,** which the developer couldn't tell apart. Rosé Pine
  has pinks near the page's too, but developers use Catppuccin about four times as much.
- **A conversation pane marked by stickers beside the lines,** as Medium does, which hides each
  answer behind a press while the developer comments on one place after another.
- **Icons for Compact and Clear,** which the developer pressed by mistake.
- **A scheme icon showing the scheme that a press turns to,** which read as the state in use.
- **A button in the page's header that hides the file tree,** which lies away from what it hides.
- **Two buttons to open and to fold all the folders,** one of which does nothing while all of them
  are open or folded.
- **A counter such as < 2/3 > on the open card,** which shows only once a thread is open.
