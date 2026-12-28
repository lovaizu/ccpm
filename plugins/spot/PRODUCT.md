# Product vision of spot

## Roles

- user\
  One who hands Claude Code a good chunk of work, such as a document, slides, or code, and reviews
  what it made.

## Objectives and key results

- O1: the user gets what Claude Code made into the state they want by looking at it later and
  saying only what catches their eye, without watching Claude Code work.
  - KR1.1: the share of the user's feedback, sent piece after piece with no wait for an answer,
    that Claude Code fixed as the user meant without the user saying it again. Higher is better.
  - KR1.2: the time that the user spends giving feedback on what Claude Code made, from opening it
    to having nothing more to say. Shorter is better.
  - US1. As a user, I want what catches my eye in Claude Code's work fixed as I meant it, by saying
    only what to fix, so that I don't spend time telling which place I mean.
  - US2. As a user, I want to give the next piece of feedback without waiting for the answer to the
    last, so that I'm done with my review sooner.
  - US3. As a user, I want to read each answer beside what it's about, when it suits me, and see
    which feedback is done, so that an answer doesn't take me away from what I'm reading.
  - US4. As a user, I want to judge what Claude Code made as its readers meet it, such as a document
    as it reads or a slide deck as it works, so that what to fix catches my eye.
  - US5. As a user, I want to review what my branch's pull request changes, with each fix as it's
    made, so that I can point at a changed line and talk it through there.
  - US6. As a user, I want each fix to reach my branch's pull request without asking for it, so that
    my review waits for no other person.
  - US7. As a user, I want to read what Claude Code made in English or Japanese, as if it had been
    written in that language, so that I understand it at the first read and can review by it.
  - US8. As a user, I want to give each piece of feedback once, and have it followed from then on,
    so that the same faults don't come back with later work.
  - US9. As a user, I want to talk in the terminal about my feedback without telling it again, so
    that I can go on from the page to the terminal in one talk.
  - US10. As a user, I want to stop reviewing and pick it up later where I left off, so that I
    review at the time that suits me.
  - US11. As a user, I want to review without leaving the way I already work in Claude Code, so that
    I can start at once, with nothing new to set up or learn.
  - US12. As a user, I want to pay for no more than I ask for, so that my usage is left for the work
    that I choose.
  - US13. As a user, I want my code to reach no one else, so that I can trust the page with what
    Claude Code made.
  - US14. As a developer of spot, I want to change one part of spot without breaking another, so
    that its users get each fix soon and lose no feedback.

The first key result of each objective comes first. Keep a change that brings a user story about or
improves a key result only if no first key result gets worse.
Key results have no targets, as a measure made a target stops being a good measure, by Goodhart's
law. They show whether a change brought its objective closer.
Each user story stands under the objective that it serves. Its number names it, such as in a
test's case, so no other story ever gets that number.

## Concept

spot lets the user point at what catches their eye, right where they see it, say in a few words what
to fix, and go on to the next place without waiting.

- What Claude Code made, as it looks, for O1\
  The user judges a document, a diagram, or a slide as its readers meet it.
- The place given by pointing, for O1\
  The user writes only what to fix, and Claude Code knows which place they mean.
- Each answer beside its place, for O1\
  The user reads the answers when it suits them, and can tell which feedback Claude Code has finished.
- Everything said once, for O1\
  What the user said on the page holds for their later feedback and in the terminal.
