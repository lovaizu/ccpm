import { expect, test } from "bun:test";
import { type Post, Untold } from "../../../../../../plugins/spot/hooks/domain/untold";

const SAID: Post = {
  told: { to: "/messages", id: "c1", said: { text: "Got it." } },
  thread: "c1",
  where: "README.md",
};

const DONE: Post = {
  told: { to: "/states", id: "c1", state: "done" },
  thread: "c1",
  where: "README.md",
};

const ELSEWHERE: Post = { told: { to: "/states", id: "c4", state: "doing" }, thread: "c4" };

async function tried(untold: Untold, post?: Post, unanswered: Post[] = []): Promise<Post[]> {
  const posts: Post[] = [];
  await untold.tell(post, async (each) => {
    posts.push(each);
    return !unanswered.includes(each);
  });
  return posts;
}

test("Given a work whose end didn't get through, when the next server is to start, then it's under way beside the others, until that server hears its end", async () => {
  const untold = new Untold();
  await tried(untold, DONE, [DONE]);
  const kept = untold.working(["c2", "c1"]);
  await tried(untold);
  expect([kept, untold.working(["c2"])]).toEqual([["c2", "c1"], ["c2"]]);
});

test("Given a message that didn't get through, when its thread's end comes and then all get through, then the end waits, and they go in the order said and no more", async () => {
  const untold = new Untold();
  await tried(untold, SAID, [SAID]);
  expect([await tried(untold, DONE, [SAID]), await tried(untold), await tried(untold)]).toEqual([
    [SAID],
    [SAID, DONE],
    [],
  ]);
});

test("Given a message that didn't get through, when another thread's state comes, then it goes", async () => {
  const untold = new Untold();
  await tried(untold, SAID, [SAID]);
  expect(await tried(untold, ELSEWHERE, [SAID])).toEqual([SAID, ELSEWHERE]);
});

test("Given a message whose answer is due, when its thread's end comes, then it goes after the message's answer", async () => {
  const untold = new Untold();
  const answer = Promise.withResolvers<boolean>();
  const posts: Post[] = [];
  const first = untold.tell(SAID, (each) => {
    posts.push(each);
    return answer.promise;
  });
  const second = tried(untold, DONE);
  await Promise.resolve();
  const whileDue = [...posts];
  answer.resolve(true);
  await first;
  expect([whileDue, await second]).toEqual([[SAID], [DONE]]);
});
