import { settle } from "../browser";
import { expect, test } from "bun:test";
import { flush } from "solid-js";
import { parse } from "yaml";
import { frontMatterTableOf, yamlReaderOf } from "../../../../src/elements/frontmatter";

test("Given text with no front matter, when the YAML reader is asked, then there is none, at no cost", () => {
  expect(yamlReaderOf("# Title\n")).toBeUndefined();
});

test("Given text that starts with front matter, when the YAML reader is asked, then none until it comes, then one that reads YAML", async () => {
  const before = yamlReaderOf("---\r\ntitle: a\n---\n");
  await settle();
  flush();
  const read = yamlReaderOf("---\ntitle: a\n---\n");
  expect([before, read?.("a: [1, 2]")]).toEqual([undefined, { a: [1, 2] }]);
});

const read = (source: string): unknown => parse(source);

// An element of hast with no properties, as the table's elements are.
const el = (tagName: string, ...children: unknown[]) => ({
  type: "element",
  tagName,
  properties: {},
  children,
});
const text = (value: string) => ({ type: "text", value });

test("Given front matter of keys, a list and a mapping, when its table is made, then the keys head the table, the values fill its row, and a list or mapping is a table of its own", () => {
  const table = frontMatterTableOf(
    "title: Spot\ntags: [a, b]\nauthor:\n  name: K\nempty: null\n",
    read,
  );
  expect(table as unknown).toEqual(
    el(
      "table",
      el(
        "thead",
        el(
          "tr",
          el("th", text("title")),
          el("th", text("tags")),
          el("th", text("author")),
          el("th", text("empty")),
        ),
      ),
      el(
        "tbody",
        el(
          "tr",
          el("td", text("Spot")),
          el("td", el("table", el("tbody", el("tr", el("td", text("a")), el("td", text("b")))))),
          el(
            "td",
            el(
              "table",
              el("thead", el("tr", el("th", text("name")))),
              el("tbody", el("tr", el("td", text("K")))),
            ),
          ),
          el("td", text("")),
        ),
      ),
    ),
  );
});

test("Given front matter that's a list, when its table is made, then there's none", () => {
  expect(frontMatterTableOf("- a\n- b\n", read)).toBeUndefined();
});

test("Given front matter of a lone value, when its table is made, then there's none", () => {
  expect(frontMatterTableOf("just text", read)).toBeUndefined();
});

test("Given front matter that isn't YAML the reader reads, when its table is made, then there's none", () => {
  expect(frontMatterTableOf("a: [", read)).toBeUndefined();
});
