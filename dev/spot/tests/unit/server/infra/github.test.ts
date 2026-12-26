import { expect, test } from "bun:test";
import { writeFileSync } from "node:fs";
import { join } from "node:path";
import { githubIn } from "../../../../../../plugins/spot/server/infra/github";
import { newFolder } from "../../folders";
import { aStringMatching } from "../../matchers";
import { useEnv } from "../env";
import { type Gh, ghAnswering, ghHanging, pathWithoutGh } from "../gh";

function asked(gh: Gh, timeoutMs?: number) {
  useEnv({ PATH: gh.PATH });
  return githubIn(newFolder(), timeoutMs).pullRequest();
}

const failure = (message: string) => ({ code: "EGH", message });

const caught = (answer: Promise<unknown>) => answer.catch((error: unknown) => error);

test.each([
  ["an open pull request", "main", 329, "open"],
  ["a merged pull request", "main", 340, "merged"],
  ["a closed pull request", "278-spot-json-document", 309, "closed"],
] as const)(
  "Given %s, when the pull request is asked, then it gives its base branch, number, URL, and state",
  async (name, base, number, state) => {
    expect(await asked(ghAnswering(name))).toEqual({
      base,
      number,
      state,
      url: `https://github.com/lovaizu/ccpm/pull/${number}`,
    });
  },
);

test("Given a branch that no pull request comes from, when the pull request is asked, then it fails with gh's words", async () => {
  expect(await caught(asked(ghAnswering("a branch with no pull request")))).toMatchObject(
    failure(
      `gh can't name the pull request's base branch: no pull requests found for branch "no-pr-here"`,
    ),
  );
});

const NOT_NAMED =
  "gh named no pull request with its base branch, number, URL, and state, but wrote";

test("Given gh that writes no JSON, when the pull request is asked, then it fails, quoting what gh wrote", async () => {
  expect(
    await caught(asked(ghAnswering("an open pull request", { stdout: "main\n" }))),
  ).toMatchObject(failure(`${NOT_NAMED} "main"`));
});

test("Given gh that names an empty base branch, when the pull request is asked, then it fails, quoting what gh wrote", async () => {
  const stdout = '{"baseRefName":"","number":1,"url":"https://a","state":"OPEN"}\n';
  expect(await caught(asked(ghAnswering("an open pull request", { stdout })))).toMatchObject(
    failure(`${NOT_NAMED} ${JSON.stringify(stdout.trim())}`),
  );
});

test("Given no gh on the PATH, when the pull request is asked, then it fails, saying to install GitHub CLI", async () => {
  useEnv({ PATH: pathWithoutGh() });
  expect(await caught(githubIn(newFolder()).pullRequest())).toMatchObject(
    failure(
      "gh, which names the pull request's base branch, isn't on the PATH: install GitHub CLI, as https://cli.github.com says",
    ),
  );
});

test("Given a gh on the PATH that can't be started, when the pull request is asked, then it fails, saying why", async () => {
  const folder = newFolder();
  writeFileSync(join(folder, "gh"), "echo hi\n", { mode: 0o755 });
  useEnv({ PATH: folder });
  expect(await caught(githubIn(newFolder()).pullRequest())).toMatchObject({
    code: "EGH",
    message: aStringMatching(/^gh can't be started: .*ENOEXEC/),
  });
});

test("Given gh that answers nothing, when the time to wait for it passes, then it fails, saying gh didn't answer", async () => {
  expect(await caught(asked(ghHanging(), 500))).toMatchObject(
    failure("gh didn't name the pull request's base branch within 0.5 seconds"),
  );
});
