// What Claude Code is told beside each comment or reply of the page, unseen by the user: to answer a
// question by a subagent of its own in the background, so that answers to several questions come
// back side by side, and to make a change to a file itself, one at a time.

/**
 * The text that goes to the model beside a prompt of the page, as hooks/commands.ts writes it. The
 * subagent is given the prompt from its first line, which names the comment's id, so that the mod
 * knows from the subagent's task which thread its report answers.
 */
export const HANDOFF = [
  "This comment or reply came from spot's page, where the user reads the answer in its thread and may send the next comment before you answer.",
  "Where it only asks a question, such as why a line says what it says or what a part does, don't answer it yourself: call the Agent tool with run_in_background set to true, and give the subagent this prompt as it stands, from its first line, which names the comment's id, to its end, adding that its report is the answer that the user reads in the thread, written to them in the language of the comment. Then end your turn with a sentence that says you handed the question to a subagent, without waiting for its report. Once its report comes back, the thread already shows it, so don't answer the comment again.",
  "Where it asks you to change a file, alone or with a question, make the change yourself in this turn, and hand none of it to a subagent.",
].join("\n\n");
