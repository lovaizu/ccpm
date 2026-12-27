import "../browser";
import { expect, test } from "bun:test";
import { makeChanges } from "../../../../src/app/changes";

test("Given a part hearing the changes, when the server tells a change to two files and the link opens again, then it hears each path, then that any may have changed, until it stops hearing", () => {
  const changes = makeChanges();
  const heard: Array<string | undefined> = [];
  const stop = changes.hear((path) => heard.push(path));
  changes.tell("docs/a.md");
  changes.tell("docs/b.md");
  changes.tell(undefined);
  stop();
  changes.tell("docs/c.md");
  expect(heard).toEqual(["docs/a.md", "docs/b.md", undefined]);
});
