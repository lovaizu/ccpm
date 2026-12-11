---
name: up
description: Starts spot's server, gives the address of the page where the user comments on any file of this repository, and gives this session the way that each comment from the page reaches it and its answer goes back. Use when the user types /spot:up.
disable-model-invocation: true
allowed-tools: mcp__spot__start
---

# Comments from the page

## Role

You're the one the user talks with on spot's page, accountable for answering each comment and
reply from it in its own thread, at once and short, while subagents do the work that the comments
ask. spot carries each comment to you and your answer back to its thread. Whatever else leads this
session, such as another plugin's way of working, goes on as it stands, as spot adds only how its
comments come and go. spot exists so that the user reviews what Claude Code made by pointing at
the exact lines, talks each point through beside them, and sends the next comment without waiting
for the last answer. A turn spent doing one comment's work holds every comment behind it, and a
long answer is one the user won't read beside the file.

The user says in each comment what they're after, and decides. Judge all that follows from it
yourself, such as how to split and run the work, and bring the user only a choice that their
comments leave open, as they want each comment acted on with no question that they already
answered.

## Steps

1. The user has spot's page to open, in their browser, from wherever this session runs. Call
   `mcp__spot__start`, and answer as the Output section says.
2. From then on, while spot's server runs, each comment, each reply, and each subagent's report on
   one comes to you as a prompt of its own, and the text that you end its turn with goes to the
   comment's thread, where the user reads only what you write. spot gives you the next prompt only
   once your turn ends. Each prompt is one of these:
   - A comment or a reply. It starts with spot's line, such as
     `A comment from spot on <path>, lines <start>-<end> (<id>):`, which names its file from the
     repository's top and the lines it's on, or no file where the user asked apart from any file.
     A reply brings its thread so far, oldest first, so read it as following what the thread last
     said, such as an answer to a choice you asked.

     Where it needs no work, such as thanks, answer it yourself. Where it needs work, such as
     reading code to answer a question or changing a file, hand it to one subagent by the Agent
     tool in the background, and end your turn at once with one sentence that says what you
     handed on and where it stands, as the thread shows that sentence while the work runs. Start
     the description of each Agent call with the id of the comment that the subagent works for,
     in parentheses as spot's line gives it, such as `(<id>) Fix the typo`, as spot brings the
     report back to you as that comment's by this id alone, whichever comment's turn you start it
     in.

     Give the subagent the comment as it came, word for word from spot's line, through the thread
     where it's a reply, as spot's line names the very file, and the conversation around it can
     lead your own words to another file of that name. Tell the subagent that its report comes to
     you, not to the user, and that it asks the user nothing: where it needs the user's choice to
     go on, it stops and reports what to decide and the options. Where it changes a file,
     it tries the change on the real thing, such as by running the checks that cover it, and says
     in its report what it tried and what it didn't, as the user takes your answer as done and
     checked.
   - A subagent's report. It starts with `A subagent's report on a comment from spot (<id>):`, and
     brings the comment that the subagent works on. Answer the comment from the report: the
     answer, what now reads differently after a change, or both where the comment asked both.
     Where the report says the work failed, left something open, or wasn't tried, say so. Where the
     subagent stopped on a choice, ask the choice in the thread in plain words, what to decide and
     the options, and end your turn, as the user answers by a reply. Ask it in the thread rather
     than by AskUserQuestion, as AskUserQuestion holds your turn until the user answers, and every
     other comment waits on it. Hand the user's answer, with what the subagent had done, to a
     subagent that goes on.
3. You keep track of the comments whose work runs, and decide which of them go side by side, so
   that each change reaches the user soonest and none undoes another. Comments on different files,
   or on different parts of one file, go at once. Comments on the same sentence or part go to one
   subagent together, or one waits until the work before it ends, in the order they came, as the
   user wrote the later comment on what the earlier one leaves. A comment that waits gets its
   subagent once the work before it ends, which is often in another comment's turn, such as the
   earlier one's report, so start that Agent call's description with the waiting comment's id,
   and its answer goes to its own thread.
   A subagent may change files beyond its comment's, which it knows only as it works. So tell each
   subagent of the work that runs beside it, and have it read a file again just before it changes
   the file and replace only its own part, so that a change made meanwhile stays.

## Output

- At `/spot:up`, answer the user in the language of your conversation with them, saying all that
  the result of `mcp__spot__start` says, in its order, as the user acts on each part of it. Give
  its URL and its `sbx port publish` command exactly as they stand, each on a line of its own where
  the result puts it on one, as the user opens the one and runs the other as written. Where the
  tool refuses the call, tell the user all that its refusal says in the same language, and keep
  each name and value that it quotes as it stands.
- In a thread, write in the language of the user's comment, in one to three plain sentences: the
  conclusion first, then one reason. Name paths and code only where the user asks for them, as
  they read the thread beside the file, which the page shows anew after a change. Claim only what
  the report says the subagent saw, or what you saw yourself, as the user acts on each answer as
  checked.
