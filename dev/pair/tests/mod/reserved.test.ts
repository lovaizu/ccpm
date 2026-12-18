// The cases of hooks/reserved.ts, run by `claude plugin test`. Each body is a return marked
// TODO(rn@ccpm) until the first task of development fills it from its title; the kit has no skip.
import { test } from "claude-code/testing";

test('Given a Bash call that runs "python3 <root>/domain/scripts/sessions notice wait", when deniedWhy reads it, then it gives a reason that names pairbell', () => {
  // TODO(rn@ccpm): the first task of development fills case 1 of reserved from its title.
  return;
});

test('Given a Bash call whose command quotes the path of "sessions notice wait" or of "ci pulls watch", when deniedWhy reads it, then it gives a reason that names pairbell', () => {
  // TODO(rn@ccpm): the first task of development fills case 2 of reserved from its title.
  return;
});

test('Given a Bash call that runs "sessions session say", "sessions notice list", or "ci pulls" with another verb, when deniedWhy reads it, then it gives undefined', () => {
  // TODO(rn@ccpm): the first task of development fills case 3 of reserved from its title.
  return;
});

test('Given a call of a tool other than Bash whose input holds "sessions notice wait", when deniedWhy reads it, then it gives undefined', () => {
  // TODO(rn@ccpm): the first task of development fills case 4 of reserved from its title.
  return;
});
