// The cases of hooks/reserved.ts, run by `claude plugin test`. Each body is empty and fails
// until the first task of development fills it from its title.
import { test } from "claude-code/testing";

test('Given a Bash call that runs "python3 <root>/domain/scripts/sessions notice wait", when deniedWhy reads it, then it gives a reason that names pairbell', () => {
  throw new Error("empty case 1 of reserved: the first task of development fills it");
});

test('Given a Bash call whose command quotes the path of "sessions notice wait" or of "ci pulls watch", when deniedWhy reads it, then it gives a reason that names pairbell', () => {
  throw new Error("empty case 2 of reserved: the first task of development fills it");
});

test('Given a Bash call that runs "sessions session say", "sessions notice list", or "ci pulls" with another verb, when deniedWhy reads it, then it gives undefined', () => {
  throw new Error("empty case 3 of reserved: the first task of development fills it");
});

test('Given a call of a tool other than Bash whose input holds "sessions notice wait", when deniedWhy reads it, then it gives undefined', () => {
  throw new Error("empty case 4 of reserved: the first task of development fills it");
});
