import { expect, test } from "bun:test";
import {
  htmlPartsOf,
  htmlPathOf,
  imagePathOf,
  THREAD_PATH,
  THREAD_STOP_PATH,
  threadPathOf,
  threadStopPathOf,
} from "../../../../../plugins/spot/contract/routes";

test("US4. Given an image's path with a space and a #, when imagePathOf makes its address, then it URL-encodes each part of the path", () => {
  expect(imagePathOf("my docs/a#1.png")).toBe("/api/images/my%20docs/a%231.png");
});

test("US3. Given a thread's id with a slash, when the paths to resolve and stop it are made and read, then each gives the id back", () => {
  expect([
    THREAD_PATH.exec(threadPathOf("a/b"))?.[1],
    THREAD_STOP_PATH.exec(threadStopPathOf("a/b"))?.[1],
    THREAD_PATH.exec(threadStopPathOf("a/b")),
  ]).toEqual(["a%2Fb", "a%2Fb", null]);
});

test("US4. Given a key and a path with a space and a #, when htmlPathOf makes the address, then it URL-encodes each part of the path", () => {
  expect(htmlPathOf("key", "my docs/a#1.html")).toBe("/html/key/my%20docs/a%231.html");
});

test("US4. Given an HTML file's address, when htmlPartsOf takes it apart, then it gives the key and the decoded path", () => {
  expect(htmlPartsOf("/html/key/my%20docs/a%231.html")).toEqual({
    key: "key",
    path: "my docs/a#1.html",
  });
});

test("US4. Given a path that isn't under the HTML path, when htmlPartsOf takes it apart, then it gives no key", () => {
  expect(htmlPartsOf("/api/tree")).toEqual({ key: "", path: "" });
});

test("US4. Given an address that isn't URL-encoded, when htmlPartsOf takes it apart, then it gives the key and no path", () => {
  expect(htmlPartsOf("/html/key/%zz")).toEqual({ key: "key", path: undefined });
});
