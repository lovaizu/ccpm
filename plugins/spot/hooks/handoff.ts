// What Claude Code is told beside each comment or reply of the page, unseen by the user: to answer
// a question by a subagent of its own in the background, so that answers to several questions come
// back side by side, and to make a change to a file itself, one at a time.

/**
 * The text that goes to the model beside a prompt of the page, as hooks/commands.ts writes it. It
 * asks for one subagent for a question and none for a change, as hooks/register.ts takes the
 * subagent that the prompt's turn starts as the one whose report answers the prompt.
 */
export const HANDOFF = [
  "This comment or reply came from spot's page, where the user reads the answer in its thread and may send the next comment before you answer.",
  "Where it only asks a question, such as why a line says what it says or what a part does, don't answer it yourself: hand it to one subagent by the Agent tool with run_in_background set to true, giving it the question with the file and the lines it's on, and saying that its report is the answer that the user reads in the thread, written to them in the language of the comment. Then end your turn, without waiting for its report, with one sentence to the user, in the language of the comment, that says you handed the question to a subagent and that its answer follows: the thread shows that sentence at once, above the answer to come. Its report goes to the thread alone, and you never get it. A reply in the thread brings you the thread so far.",
  "Where it asks you to change a file, alone or with a question, make the change yourself in this turn, and start no subagent in it.",
].join("\n\n");
