// The cases of hooks/handover.ts, run by `claude plugin test`. Each body is empty and fails
// until the first task of development fills it from its title.
import { test } from "claude-code/testing";

test('Given no agent running, when give takes a notice, then $.agent.spawn is called once with subagentType "pair:notice-agent", no name, and the notice\'s line in its task, give resolves { isGiven: true }, and isBusy is true', () => {
  throw new Error("empty case 1 of handover: the first task of development fills it");
});

test("Given a spawn whose answer is late, and two more notices given meanwhile, when the clock advances past the answer, then no second spawn happens, and once the answer's agentId is there $.session.send is called for each held notice with { to: { agentId }, text }, in the order they came", () => {
  throw new Error("empty case 2 of handover: the first task of development fills it");
});

test("Given an agent running, when give takes a notice, then no spawn happens and $.session.send is called once with the notice's line", () => {
  throw new Error("empty case 3 of handover: the first task of development fills it");
});

test("Given a send that takes long, and a second notice given, when the first send resolves, then the second send starts only then", () => {
  throw new Error("empty case 4 of handover: the first task of development fills it");
});

test("Given three notices given to one agent, when sentIds is asked, then it gives the three ids in the order they were sent", () => {
  throw new Error("empty case 5 of handover: the first task of development fills it");
});

test("Given an agent that ended, when ended is called and a notice is given, then a new agent is spawned, and sentIds holds that notice's id alone", () => {
  throw new Error("empty case 6 of handover: the first task of development fills it");
});

test("Given a spawn that answers { deny } with two notices held, when give resolves, then it gives { isGiven: false } with a why and leftIds of the notice given and each held one, and a later notice starts a new spawn", () => {
  throw new Error("empty case 7 of handover: the first task of development fills it");
});

test("Given a send that rejects after one notice was sent, when give resolves, then it gives { isGiven: false } with leftIds of the notice sent before and the one given", () => {
  throw new Error("empty case 8 of handover: the first task of development fills it");
});

test("Given two notices that an agent left open after they were sent, when retry takes them, then a new agent is spawned once with both lines in its task, retriedIds holds both ids, and retriedIds still holds them after ended", () => {
  throw new Error("empty case 9 of handover: the first task of development fills it");
});
