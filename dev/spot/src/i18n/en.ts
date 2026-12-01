// The words that spot's page shows in English, each under the part of the page that shows it, and
// the form that the words of every other language take.

/**
 * The words of the page in English. A word that names something, such as a count or a place, is a
 * function of it.
 */
const en = {
  files: {
    label: "Files",
    loading: "Loading the files",
    resize: "Resize the files",
    threads: (count: number) => `${count === 1 ? "1 thread" : `${count} threads`} not yet resolved`,
    holdsThreads: "Holds threads not yet resolved",
  },
  header: {
    branch: "The branch checked out",
    pullRequest: (number: number) => `PR #${number}`,
    closed: "closed",
    merged: "merged",
    connecting: "Connecting",
    disconnected: "Disconnected",
    system: "System",
    light: "Light",
    dark: "Dark",
    scheme: (inUse: string, next: string) => `Scheme: ${inUse}, press for ${next}`,
    language: (inUse: string, next: string) => `Language: ${inUse}, press for ${next}`,
    languageCode: "EN",
  },
  context: {
    unknown: "Context not yet known",
    used: "Context used",
    said: (tokens: string, percent: number, isFull: boolean) =>
      `${tokens} tokens, ${percent}% of the model's window${isFull ? ", time to compact" : ""}`,
    hint: (said: string) => `Context used: ${said}`,
    menu: "Context used, and Claude Code's conversation: compact or clear it",
    compact: "Compact conversation",
    compactDoes: "Summarizes Claude Code's conversation so far, to free its context.",
    compactWaits: "Compacts once Claude Code is idle",
    compacting: "Compacting",
    clear: "Clear conversation",
    clearDoes: "Starts Claude Code's conversation anew. The threads on this page stay.",
    clearWaits: "Clears once Claude Code is idle",
    clearing: "Clearing",
  },
  file: {
    pick: "Pick a file at the side, then press a line to comment on it. Hold Shift to take in the lines up to another. Or press the plus beside the file to comment on it as a whole. A Markdown file opens rendered, where you press a block to comment on the lines it comes from, and Source at its top shows its lines.",
    loading: "Loading the file",
    empty: "This file is empty.",
    view: "View of the file",
    close: "Close file",
    source: "Source",
    rendered: "Rendered",
    resizeThreads: "Resize the threads",
    line: (line: number) => `Line ${line}`,
    lines: (start: number, end: number) => `Lines ${start}-${end}`,
    diagram: (path: string) => `A Mermaid diagram of ${path}`,
    diagramFailed: "Mermaid can't draw this diagram:",
  },
  place: {
    file: "the file",
    line: (line: number) => `line ${line}`,
    lines: (start: number, end: number) => `lines ${start}-${end}`,
  },
  lane: {
    threads: "Threads",
    commentOnFile: "Comment on the file",
    clear: "Clear comments",
    clearing: "Clearing comments",
    empty: "Each comment that you send stays here as a thread, beside what it's about.",
    newAnswer: "New answer",
    fold: "Close, keeping the thread",
    askTitle: (count: number) => `Delete ${count === 1 ? "1 thread" : `${count} threads`}?`,
    askDoes: (path: string) =>
      `Clear comments deletes each thread on ${path}. The threads on other files stay.`,
    cancel: "Cancel",
  },
  message: {
    commentOn: (place: string) => `Comment on ${place}`,
    replyOn: (place: string) => `Reply on ${place}`,
    send: "Send to Claude Code",
    reply: "Reply",
    sending: "Sending",
    sent: (place: string) => `Sent your comment on ${place} to Claude Code`,
    cancel: "Cancel",
    or: " or ",
    toSend: "to send",
    toBreak: "to break a line",
  },
  thread: {
    on: (place: string) => `Thread on ${place}`,
    interrupted: "You interrupted Claude Code's turn.",
    working: "Claude Code is working on it",
    waiting: "Waiting while Claude Code is busy. It goes to Claude Code once it's done.",
    taken: "Taken. It goes to Claude Code next.",
    quickAnswer: "Another AI's quick answer, not Claude Code's",
    resolve: "Resolve",
    resolving: "Resolving",
    resolveDoes: "Takes the thread off the page",
  },
  notice: {
    region: "Notifications",
    close: "Close",
    notFound: "No such page",
    noPage: "spot has no page at this address.",
    reopen: "Run /spot:up in Claude Code and open the address it gives.",
    noToken: (reopen: string) => `spot: this address has no token. ${reopen}`,
    refused: (reopen: string) => `spot: the server refused this page's token. ${reopen}`,
    answered: (status: number, answer: string) => `spot: the server answered ${status}: ${answer}`,
    lost: (reopen: string) =>
      `spot: the link to Claude Code ended. The page links again by itself once spot's server runs again, as when you resume the session by claude --resume. To start it now: ${reopen}`,
    keysUnread: (why: string) =>
      `spot can't read Claude Code's keys. Send by the button under the field until you fix this and reload the page: ${why}`,
    stay: (failed: number, all: number, why: string) =>
      `spot: ${failed} of ${all} threads stay on the page: ${why}`,
    badThread: "spot: the server told of a thread that the page can't read",
    noThreads: "spot: the server told of no list of threads",
    badView: "spot: the server told of where you stand in a form that the page can't read",
    badPreferences: "spot: the server told of preferences in a form that the page can't read",
    badSession: (why: string) =>
      `spot: the server told of the session in a form that the page can't read: ${why}`,
    noField: (event: string, field: string) => `spot: the event ${event} holds no "${field}"`,
    noKeys: (field: string) => `spot: the result of keys holds no "${field}" of keystrokes`,
    noStrings: (command: string, field: string) =>
      `spot: the result of ${command} holds no "${field}" of strings`,
  },
};

/**
 * The words of the page in one language: every word that the English holds, under the same key,
 * each a string, or a function of what the English one takes, so that a word left out, or one more,
 * fails the type check.
 */
export type Messages = typeof en;

export default en;
