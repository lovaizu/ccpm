// The words that spot's page shows in English, each under the part of the page that shows it, and
// the form that the words of every other language take.

/**
 * The words of the page in English. A word that names something, such as a count or a place, is a
 * function of it.
 */
const en = {
  files: {
    label: "Files",
    loading: "Loading files",
    resize: "Resize file list",
    threads: (count: number) =>
      count === 1 ? "1 unresolved thread" : `${count} unresolved threads`,
    holdsThreads: "Has unresolved threads",
    newAnswer: "New answer",
    holdsNewAnswer: "Has a new answer",
    noChanges: "Your pull request changes no file yet.",
  },
  header: {
    branch: "Current branch",
    pullRequest: (number: number) => `PR #${number}`,
    pullRequestIn: (number: number, state: string) => `PR #${number}, ${state}`,
    open: "open",
    closed: "closed",
    merged: "merged",
    connecting: "Connecting",
    disconnected: "Disconnected",
    system: "System",
    light: "Light",
    dark: "Dark",
    scheme: (inUse: string, next: string) => `Scheme: ${inUse} (click for ${next})`,
    language: (inUse: string, next: string) => `Language: ${inUse} (click for ${next})`,
    languageCode: "EN",
    mode: "Files shown",
    local: "Local",
    pr: "PR",
  },
  about: {
    open: "About spot",
    version: (version: string) => `version ${version}`,
    copyright: "© lovaizu",
    license: "MIT License",
    thirdParty: "Third-party licenses",
  },
  context: {
    unknown: "Context not yet known",
    used: "Context used",
    said: (tokens: string, percent: number, isFull: boolean) =>
      `${tokens} tokens, ${percent}% of the context window${isFull ? ", time to compact" : ""}`,
    hint: (said: string) => `Context used: ${said}`,
    menu: "Context used, compact or clear conversation",
    compact: "Compact conversation",
    compactDoes: "Summarizes the conversation so far to free up context.",
    compactWaits: "Compacts once Claude Code is idle",
    compacting: "Compacting",
    clear: "Clear conversation",
    clearDoes: "Starts a new conversation. Threads on this page stay.",
    clearWaits: "Clears once Claude Code is idle",
    clearing: "Clearing",
  },
  file: {
    pick: "Select a file, then click a line to comment, Shift+click for a range, or + for the whole file. Markdown opens rendered: click a block or a table cell to comment, or switch to Source. An HTML file opens as it looks: turn on Point in its header, then click an element to comment.",
    loading: "Loading file",
    empty: "This file is empty.",
    view: "File view",
    close: "Close file",
    source: "Source",
    rendered: "Rendered",
    point: "Point",
    pointDoes: "Click a part of the page to comment on its source lines. Esc stops.",
    translate: "Translate",
    translateDoes:
      "Shows the file's prose in English. Code, diagrams, and formulas stay as written, and so does a file already in English.",
    pickedChanged:
      "spot: this file changed after the page showed it, so the part you picked may be on other lines now. Pick again once the page shows the file as it is now.",
    pickedOutside:
      "spot: the part you picked lies in no element that the file's source writes, so it has no lines to comment on. Pick a part inside one, or press + for the whole file.",
    resizeThreads: "Resize threads",
    line: (line: number) => `Line ${line}`,
    lines: (start: number, end: number) => `Lines ${start}-${end}`,
    diagramFailed: "Can't draw this Mermaid diagram:",
  },
  diff: {
    pick: "Select a changed file, then click a line of its diff to comment, Shift+click for a range on the same side, or + for the whole file.",
    loading: "Loading diff",
    same: "This file has no change in the pull request.",
  },
  markdown: {
    diagram: "Mermaid diagram",
    formulaFailed: (why: string) => `Can't render this formula: ${why}`,
    unrendered: (name: string) => `${name} isn't rendered here, so its source shows.`,
    footnotes: "Footnotes",
    backToReference: (reference: number, again: number) =>
      `Back to reference ${reference}${again > 0 ? `-${again}` : ""}`,
    note: "Note",
    tip: "Tip",
    important: "Important",
    warning: "Warning",
    caution: "Caution",
  },
  image: {
    unshown: (why: string) => `Image not shown: ${why}`,
    missing: "no such file in the repository",
    outside: "the file is outside the repository",
    notImage: "not an SVG, PNG, JPEG, GIF, or WebP file",
    unreadable: "the file isn't a readable image",
    unreachable: "can't reach spot's server",
    refused: "the server rejected this page's token",
    answered: (status: number) => `the server returned ${status}`,
    insecure: "an http: address, which this page doesn't load",
    notLoaded: "the site returned no image",
    unsafe: "no address that GitHub would load",
    nowhere: "no file to read it from",
  },
  place: {
    file: "the file",
    question: "your question",
    line: (line: number) => `line ${line}`,
    lines: (start: number, end: number) => `lines ${start}-${end}`,
    cell: (line: number, header: string) => `line ${line}, column "${header}"`,
    column: (line: number, column: number) => `line ${line}, column ${column}`,
    side: (place: string, side: string) => `${place} of the ${side} side`,
    old: "old",
    new: "new",
  },
  lane: {
    threads: "Threads",
    commentOnFile: "Comment on the file",
    ask: "Ask Claude Code",
    clear: "Clear comments",
    clearing: "Clearing comments",
    empty: "Comments you send show here as threads, next to what they're about.",
    noQuestion:
      "Press + to ask Claude Code anything, with no file open. Its answer shows here in a thread.",
    newAnswer: "New answer",
    fold: "Collapse thread",
    above: (count: number) => `Previous thread (${count} above)`,
    below: (count: number) => `Next thread (${count} below)`,
    askTitle: (count: number) => `Delete ${count === 1 ? "1 thread" : `${count} threads`}?`,
    askDoes: (path: string) => `Deletes every thread on ${path}. Threads on other files stay.`,
    askDoesQuestions: "Deletes every question asked with no file open. Threads on files stay.",
    cancel: "Cancel",
  },
  message: {
    commentOn: (place: string) => `Comment on ${place}`,
    replyOn: (place: string) => `Reply on ${place}`,
    send: "Send to Claude Code",
    reply: "Reply",
    sending: "Sending",
    sent: (place: string) => `Comment on ${place} sent to Claude Code`,
    asked: "Question sent to Claude Code",
    cancel: "Cancel",
    or: " or ",
    toSend: "to send",
    toBreak: "for a new line",
  },
  thread: {
    on: (place: string) => `Thread on ${place}`,
    interrupted: "You interrupted Claude Code.",
    working: "Claude Code is working on it",
    waiting: "Claude Code is busy. It takes this when it's done.",
    taken: "Received. Claude Code takes it next.",
    resolve: "Resolve",
    resolving: "Resolving",
    resolveDoes: "Removes the thread from the page",
  },
  choice: {
    card: "Claude Code's question",
    recommended: "Recommended",
    write: "Write another answer",
    unknown: "I don't know",
    send: "Send answer",
    sending: "Sending answer",
    closed: "The question closed without an answer.",
  },
  notice: {
    region: "Notifications",
    close: "Close",
    notFound: "Page not found",
    noPage: "spot has no page at this URL.",
    reopen: "Run /spot:up in Claude Code, then open the URL it shows.",
    noToken: (reopen: string) => `spot: this URL has no token. ${reopen}`,
    refused: (reopen: string) => `spot: the server rejected this page's token. ${reopen}`,
    answered: (status: number, answer: string) => `spot: the server returned ${status}: ${answer}`,
    lost: (reopen: string) =>
      `spot: disconnected from Claude Code. The page reconnects once spot's server runs again, as after claude --resume. To reconnect now: ${reopen}`,
    keysUnread: (why: string) =>
      `spot: can't read Claude Code's keybindings. Until you fix them and reload, send with the button under the field: ${why}`,
    stay: (failed: number, all: number, why: string) =>
      `spot: couldn't delete ${failed} of ${all} threads: ${why}`,
    badThread: "spot: the server sent a thread that the page can't read",
    noThreads: "spot: the server sent no thread list",
    badView: "spot: the server sent a view state that the page can't read",
    badPreferences: "spot: the server sent preferences that the page can't read",
    badSession: (why: string) => `spot: the server sent a session that the page can't read: ${why}`,
    noField: (event: string, field: string) => `spot: the event ${event} has no "${field}"`,
    noKeys: (field: string) => `spot: the keys result has no "${field}" list of keystrokes`,
    noStrings: (command: string, field: string) =>
      `spot: the ${command} result has no "${field}" list of strings`,
    noText: (command: string, field: string) =>
      `spot: the ${command} result has no "${field}" text`,
    noSides: 'spot: the diff result has no "sides" of null or of "old" and "new" text',
  },
};

/**
 * The words of the page in one language: every word that the English holds, under the same key,
 * each a string, or a function of what the English one takes, so that a word left out, or one more,
 * fails the type check.
 */
export type Messages = typeof en;

export default en;
