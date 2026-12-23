// The words that spot's page shows in English, each under the part of the page that shows it, and
// the form that the words of every other language take.

/** A word that names something, such as a count or a place, is a function of it. */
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
    model: (inUse: string, next: string) => `Workers' model: ${inUse} (click for ${next})`,
    session: "Session",
    opus: "Opus",
    sonnet: "Sonnet",
    haiku: "Haiku",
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
    compactWaits: "Compacts once Claude Code is idle",
    compacting: "Compacting",
    clear: "Clear conversation",
    clearWaits: "Clears once Claude Code is idle",
    clearing: "Clearing",
  },
  file: {
    loading: "Loading file",
    empty: "This file is empty.",
    view: "File view",
    close: "Close file",
    source: "Source",
    rendered: "Rendered",
    translate: "Translate",
    translationModel: (inUse: string, next: string) =>
      `Translation's model: ${inUse} (click for ${next})`,
    resizeThreads: "Resize threads",
    line: (line: number) => `Line ${line}`,
    lines: (start: number, end: number) => `Lines ${start}-${end}`,
    diagramFailed: "Can't draw this Mermaid diagram:",
  },
  diff: {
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
    json: (place: string, path: string) => `${place}, ${path}`,
    old: "old",
    new: "new",
  },
  lane: {
    threads: "Threads",
    commentOnFile: "Comment on the file",
    ask: "Ask Claude Code",
    clear: "Clear comments",
    clearing: "Clearing comments",
    newAnswer: "New answer",
    fold: "Collapse thread",
    above: (count: number, unseen: boolean) =>
      `Previous thread (${count} above${unseen ? ", new answer" : ""})`,
    below: (count: number, unseen: boolean) =>
      `Next thread (${count} below${unseen ? ", new answer" : ""})`,
    askTitle: (count: number) => `Delete ${count === 1 ? "1 thread" : `${count} threads`}?`,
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
    stopped: "You stopped Claude Code's work on this.",
    failed: (why: string) => `Claude Code couldn't finish this. ${why}`,
    sendAgain: "Send again",
    sendingAgain: "Sending again",
    stop: "Stop",
    stopping: "Stopping",
    resolve: "Resolve",
    resolving: "Resolving",
  },
  state: {
    waiting: "Waiting",
    doing: "Doing",
    done: "Done",
  },
  choice: {
    card: "Claude Code's question",
    recommended: "Recommended",
    write: "Write another answer",
    unknown: "I don't know",
    send: "Send answer",
    sending: "Sending answer",
  },
  permission: {
    card: "Claude Code's permission request",
    asks: (tool: string) => `Claude Code asks to use ${tool}`,
    allow: "Allow",
    deny: "Deny",
    sending: "Sending decision",
    allowed: "You allowed it here.",
    denied: "You denied it here.",
    elsewhere: "Answered in the terminal, or closed without an answer.",
  },
  notice: {
    region: "Notifications",
    close: "Close",
    copied: "Copied",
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
    notThread: "spot: each thread from the server must be of the form that spot's server writes",
    notThreads: "spot: the server's threads must be a list",
    badView: (why: string) => `spot: the server sent a view state that the page can't read: ${why}`,
    badPreferences: (why: string) =>
      `spot: the server sent preferences that the page can't read: ${why}`,
    badSession: (why: string) => `spot: the server sent a session that the page can't read: ${why}`,
    unknownEvent: (event: string) =>
      `spot: the server sent the event ${event}, which this page doesn't know. Reload the page`,
    notEvent: (event: string) => `spot: the event ${event} must be a JSON object`,
    notEventText: (event: string, field: string) =>
      `spot: the event ${event}'s "${field}" must be text`,
    notKeys: (field: string) => `spot: the keys result's "${field}" must be a list of keystrokes`,
    notStrings: (command: string, field: string) =>
      `spot: the ${command} result's "${field}" must be a list of strings`,
    notText: (command: string, field: string) =>
      `spot: the ${command} result's "${field}" must be text`,
    notSides:
      'spot: the diff result\'s "sides" must be null or an object of the text "old" and "new"',
    notProseTranslations:
      'spot: the translate result\'s "translations" must be a list of objects of a "lineNumber" and the texts "prose" and "translation"',
    badTranslation: (why: string) =>
      `spot: Claude Code sent a translation that the page can't read: ${why}`,
    leftOutTranslation: "spot: Claude's translation leaves out some parts, so they show as written",
    unplacedTranslation:
      "spot: the translation of some lines doesn't fit into them, so those lines show as written",
    came: (what: string, value: string, at: string | null) =>
      at === null ? `${what}, not ${value}` : `${what}, not ${value} at ${at}`,
  },
};

/** So that a word left out of another language, or one more, fails the type check. */
export type Messages = typeof en;

export default en;
