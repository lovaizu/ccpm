# Product vision of rn

## Roles

- user\
  One who asks rn for a deliverable, such as a report, code, or a plugin, for the people it's for.

## Objectives and key results

- O1: the user gets each deliverable they mean, one that its people can use for what they're after.
  - KR1.1: the share of the deliverables rn hands over that the people they're for couldn't use
    for what they're after. Lower is better.
  - KR1.2: the time from the user's request to the deliverable, including the user's own time
    answering rn. Shorter is better.
  - US1. As a user, I want the deliverable that I mean, so that the people it's for can use it for
    what they're after.
  - US2. As a user, I want a working version tried early, so that what doesn't serve shows before
    the rest is built.
  - US3. As a user, I want to decide only what costs much to change later, and leave the rest of the
    work to rn, so that I spend no time answering what my purpose already says.
  - US4. As a user, I want my work to reach its purpose the soonest that it can, so that I don't
    wait for parts that could have gone on at the same time.
  - US5. As a user, I want my work to go another way by itself once something new shows a better
    one, so that I don't have to watch it and point that out.
  - US6. As a user, I want long work to go on while I'm away, so that it doesn't stand still for
    hours until I'm back.
  - US7. As a user, I want each need that I named met unless I say otherwise, so that no one but me
    decides what's dropped.
  - US8. As a user, I want to agree to the way my work goes before it's far along, so that my own
    thoughts on it count while changing it costs little.
  - US9. As a user, I want to choose the AI model that each part of my work runs on, so that the
    judging keeps its quality while the rest spends less of my usage.
  - US10. As a user, I want rn to talk in my language and write in my repository's, so that I can
    follow what rn says, and those who read the work can read it.
  - US11. As a user, I want to see at a glance where my work is, what goes on and what for, and what
    I do now, so that I act at once and notice where the work skips a part of the development.
  - US12. As a user, I want to stop the work and go on with it later, losing nothing, so that I can
    work when it suits me.
  - US13. As a user, I want to call the work off, keeping what I choose of it, so that nothing that
    I no longer need is left for me to clear up.
  - US14. As a user, I want everything that's made or changed designed from all its purposes, old
    and new, so that what I get isn't inconsistent, duplicated, or patched for one case.
  - US15. As a user, I want what was made fast to end up as well designed as the rest, so that a
    person can read, understand, and change it easily.
  - US16. As a user, I want my repository to change only as I agreed, so that my own work there
    stays as I left it.

The first key result of each objective comes first. Keep a change that brings a user story about or
improves a key result only if no first key result gets worse.
Key results have no targets, as a measure made a target stops being a
good measure, by Goodhart's law. They show whether a change brought its objective closer.
Each user story stands under the objective that it serves. Its number names it, such as in a
test's case, so no other story ever gets that number.

## Concept

rn builds each deliverable up from only what its people need to reach their aim soonest, and cuts
everything else thoroughly.

- The goal reached earliest, for O1\
  rn divides each piece of work so that its parts go on at the same time, and early on tries the
  least that runs, as a [walking skeleton](https://wiki.c2.com/?WalkingSkeleton), so that what
  doesn't serve shows before rn builds it.
- The whole designed before its parts, for O1\
  rn joins what's new to all that the product is already for, and designs the whole from it, so that
  no one has to make again what was patched on.
- The user asked only what costs much to change later, for O1\
  The user agrees to the purpose and the way, makes the technical choices that much is built on, and
  tries what has a user interface. rn judges all the rest from the purpose.
- One glance for the user, for O1\
  Each message shows, in one form, where the work is, what the user does now, and what goes on and
  what for, so that the work never waits on a request that they missed.
- Best practices in full, for O1\
  Each deliverable holds all that the best practices of its kind say its people need.
