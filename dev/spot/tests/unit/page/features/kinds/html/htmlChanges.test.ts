import { expect, test } from "bun:test";
import {
  changesStyles,
  htmlChanges,
  placeOfMark,
} from "../../../../../../src/features/kinds/html/htmlChanges";

const page = (...body: string[]) =>
  ["<!DOCTYPE html>", "<html>", "<body>", ...body, "</body>", "</html>", ""].join("\n");

const headed = (...head: string[]) =>
  ["<html>", "<head>", ...head, "</head>", "<body><p>a</p></body>", "</html>"].join("\n");

const changes = (old: string, now: string) => htmlChanges({ old, new: now });

test("Given a file with no sides, as one that the pull request adds, when its changes are read, then there are none", () => {
  expect(htmlChanges(null)).toEqual({ marks: [], unshown: 0 });
});

test("Given two sides that are the same, when the changes are read, then there are none", () => {
  const text = page("<p>One</p>");
  expect(changes(text, text)).toEqual({ marks: [], unshown: 0 });
});

test("Given one word changed in a slide's paragraph, when the changes are read, then the paragraph alone is marked", () => {
  const old = page("<section>", "  <h1>Deck</h1>", "  <p>One cat</p>", "</section>");
  const now = page("<section>", "  <h1>Deck</h1>", "  <p>One dog</p>", "</section>");
  expect(changes(old, now)).toEqual({ marks: ["6:3"], unshown: 0 });
});

test("Given an attribute changed on a slide, when the changes are read, then the slide alone is marked", () => {
  const old = page('<section class="a">', "<p>One</p>", "</section>");
  const now = page('<section class="b">', "<p>One</p>", "</section>");
  expect(changes(old, now)).toEqual({ marks: ["4:1"], unshown: 0 });
});

test("Given an element's attributes written in another order, when the changes are read, then there are none", () => {
  const old = page('<p id="a" class="b">One</p>');
  const now = page('<p class="b" id="a">One</p>');
  expect(changes(old, now)).toEqual({ marks: [], unshown: 0 });
});

test("Given a file only indented anew, when the changes are read, then there are none", () => {
  const old = page("<ul><li>One two</li><li>Three</li></ul>");
  const now = page("<ul>", "  <li>One", "      two</li>", "  <li>Three</li>", "</ul>");
  expect(changes(old, now)).toEqual({ marks: [], unshown: 0 });
});

test("Given the spaces changed in preformatted code, when the changes are read, then the code is marked", () => {
  const old = page("<pre><code>a = 1</code></pre>");
  const now = page("<pre><code>a  =  1</code></pre>");
  expect(changes(old, now)).toEqual({ marks: ["4:6"], unshown: 0 });
});

test("Given a no-break space put for a space, when the changes are read, then the paragraph is marked", () => {
  expect(changes(page("<p>a b</p>"), page("<p>a\u00a0b</p>"))).toEqual({
    marks: ["4:1"],
    unshown: 0,
  });
});

test("Given one item changed on a line of many, when the changes are read, then that item alone is marked", () => {
  const old = page("<ul><li>One</li><li>Two</li><li>Three</li></ul>");
  const now = page("<ul><li>One</li><li>2</li><li>Three</li></ul>");
  expect(changes(old, now)).toEqual({ marks: ["4:17"], unshown: 0 });
});

test("Given a new slide with much in it, when the changes are read, then the slide alone is marked", () => {
  const old = page("<section><h2>Cats</h2></section>");
  const now = page(
    "<section><h2>Cats</h2></section>",
    "<section><h2>Dogs</h2><ul><li>Bark</li></ul></section>",
  );
  expect(changes(old, now)).toEqual({ marks: ["5:1"], unshown: 0 });
});

test("Given a slide added before an edited one, when the changes are read, then the new slide and the edited paragraph are marked", () => {
  const old = page("<section><p>Cats sleep all day</p></section>");
  const now = page(
    "<section><p>Fish swim</p></section>",
    "<section><p>Cats sleep all night</p></section>",
  );
  expect(changes(old, now)).toEqual({ marks: ["4:1", "5:10"], unshown: 0 });
});

test("Given a slide added before an edited one in Japanese, when the changes are read, then the new slide and the edited paragraph are marked", () => {
  const old = page("<section><p>猫は一日中寝ています</p></section>");
  const now = page(
    "<section><p>魚が泳ぐ</p></section>",
    "<section><p>猫は一晩中寝ています</p></section>",
  );
  expect(changes(old, now)).toEqual({ marks: ["4:1", "5:10"], unshown: 0 });
});

test("Given a paragraph rewritten with no word kept, when the changes are read, then it is marked and nothing is told as removed", () => {
  expect(changes(page("<p>Old</p>"), page("<p>New</p>"))).toEqual({ marks: ["4:1"], unshown: 0 });
});

test("Given a slide replaced by one of another id, when the changes are read, then the new one is marked and the old told as removed", () => {
  const old = page('<section id="cats"><p>Purr</p></section>');
  const now = page('<section id="dogs"><p>Bark</p></section>');
  expect(changes(old, now)).toEqual({ marks: ["4:1"], unshown: 1 });
});

test("Given a slide's id renamed, when the changes are read, then the slide is marked and nothing is told as removed", () => {
  const old = page('<section id="cats"><p>Purr</p></section>');
  const now = page('<section id="felines"><p>Purr</p></section>');
  expect(changes(old, now)).toEqual({ marks: ["4:1"], unshown: 0 });
});

test("Given a slide with an id edited beside a new one of the same words, when the changes are read, then the id keeps the pair", () => {
  const old = page('<section id="a"><p>Cats sleep</p></section>');
  const now = page(
    "<section><p>Cats sleep</p></section>",
    '<section id="a"><p>Dogs run</p></section>',
  );
  expect(changes(old, now)).toEqual({ marks: ["4:1", "5:17"], unshown: 0 });
});

test("Given a heading's level changed, when the changes are read, then the heading is marked and nothing is told as removed", () => {
  expect(changes(page("<h2>Cats</h2>"), page("<h3>Cats</h3>"))).toEqual({
    marks: ["4:1"],
    unshown: 0,
  });
});

test("Given a paragraph removed, when the changes are read, then one change is told that the page can't show", () => {
  const old = page("<p>One</p>", "<p>Two</p>");
  expect(changes(old, page("<p>One</p>"))).toEqual({ marks: [], unshown: 1 });
});

test("Given a slide removed with all in it, when the changes are read, then it is told once", () => {
  const old = page("<section><p>One</p></section>", "<section><p>Two</p><p>2</p></section>");
  const now = page("<section><p>One</p></section>");
  expect(changes(old, now)).toEqual({ marks: [], unshown: 1 });
});

test("Given two slides swapped, when the changes are read, then the one that moved down is marked and none is told as removed", () => {
  const old = page("<section>Cats</section>", "<section>Dogs</section>");
  const now = page("<section>Dogs</section>", "<section>Cats</section>");
  expect(changes(old, now)).toEqual({ marks: ["5:1"], unshown: 0 });
});

test("Given a paragraph wrapped in a new box, when the changes are read, then the box is marked and nothing is told as removed", () => {
  expect(changes(page("<p>One</p>"), page("<div><p>One</p></div>"))).toEqual({
    marks: ["4:1"],
    unshown: 0,
  });
});

test("Given a line break removed while a new slide holds another, when the changes are read, then the removal is still told", () => {
  const old = page("<p>ab<br></p>");
  const now = page("<p>ab</p>", "<section><br></section>");
  expect(changes(old, now)).toEqual({ marks: ["5:1"], unshown: 1 });
});

test("Given a line break added to a sentence, when the changes are read, then its paragraph is marked, as a break has no box to mark", () => {
  const old = page("<p>One", "two</p>");
  const now = page("<p>One<br>", "two</p>");
  expect(changes(old, now)).toEqual({ marks: ["4:1"], unshown: 0 });
});

test.each([
  ["a video's source", '<video><source src="a.mp4"></video>'],
  ["a video's track", '<video><track src="a.vtt"></video>'],
  ["a list's option", '<select><option value="a">One</option></select>'],
  ["a list's group", '<select><optgroup label="a"></optgroup></select>'],
  ["a place to break a word", '<p>one<wbr class="a">two</p>'],
])(
  "Given %s changed, when the changes are read, then its holder is marked, as it has no box to mark",
  (_, body) => {
    expect(changes(page(body), page(body.replace('"a', '"b')))).toEqual({
      marks: ["4:1"],
      unshown: 0,
    });
  },
);

test.each([
  ["an image map's area", '<map name="m"><area href="a"></map>'],
  ["a suggestion of a field", '<datalist><option value="a"></datalist>'],
])(
  "Given %s changed, when the changes are read, then it is told as one that doesn't show",
  (_, body) => {
    expect(changes(page(body), page(body.replace('"a', '"b')))).toEqual({ marks: [], unshown: 1 });
  },
);

test("Given words put in bold, when the changes are read, then the bold alone is marked", () => {
  expect(changes(page("<p>one two</p>"), page("<p>one <b>two</b></p>"))).toEqual({
    marks: ["4:8"],
    unshown: 0,
  });
});

test("Given bold taken off words, when the changes are read, then their paragraph is marked and nothing is told as removed", () => {
  expect(changes(page("<p>one <b>two</b></p>"), page("<p>one two</p>"))).toEqual({
    marks: ["4:1"],
    unshown: 0,
  });
});

test("Given a new word put in bold within a sentence, when the changes are read, then the bold alone is marked", () => {
  expect(changes(page("<p>a cat</p>"), page("<p>a <b>big</b> cat</p>"))).toEqual({
    marks: ["4:6"],
    unshown: 0,
  });
});

test("Given words moved past an element of their sentence, when the changes are read, then the sentence is marked", () => {
  const old = page("<p>Hello <b>big</b> world</p>");
  const now = page("<p><b>big</b> Hello world</p>");
  expect(changes(old, now)).toEqual({ marks: ["4:1"], unshown: 0 });
});

test("Given a style changed in the head, when the changes are read, then one change is told that the page can't show", () => {
  const old = headed("<style>p { color: red }</style>");
  const now = headed("<style>p { color: blue }</style>");
  expect(changes(old, now)).toEqual({ marks: [], unshown: 1 });
});

test("Given the title changed and a stylesheet added in the head, when the changes are read, then each is told", () => {
  const old = headed("<title>Cats</title>");
  const now = headed("<title>Dogs</title>", '<link rel="stylesheet" href="a.css">');
  expect(changes(old, now)).toEqual({ marks: [], unshown: 2 });
});

test("Given the head's own tag changed, when the changes are read, then it is told", () => {
  const now = headed().replace("<head>", '<head data-a="1">');
  expect(changes(headed(), now)).toEqual({ marks: [], unshown: 1 });
});

for (const name of ["style", "script", "template", "noscript"]) {
  test(`Given a ${name} changed in the body, when the changes are read, then one change is told that the page can't show`, () => {
    const old = page(`<div><${name}>a</${name}></div>`);
    const now = page(`<div><${name}>b</${name}></div>`);
    expect(changes(old, now)).toEqual({ marks: [], unshown: 1 });
  });
}

test("Given a script added to the body, when the changes are read, then one change is told that the page can't show", () => {
  expect(changes(page("<p>a</p>"), page("<p>a</p>", "<script>go()</script>"))).toEqual({
    marks: [],
    unshown: 1,
  });
});

test("Given a comment changed, when the changes are read, then one change is told that the page can't show", () => {
  const old = page("<div><!-- say hello --><p>a</p></div>");
  const now = page("<div><!-- say goodbye --><p>a</p></div>");
  expect(changes(old, now)).toEqual({ marks: [], unshown: 1 });
});

test("Given a comment added before the file's html, when the changes are read, then one change is told that the page can't show", () => {
  const now = page().replace("<html>", "<!-- draft -->\n<html>");
  expect(changes(page(), now)).toEqual({ marks: [], unshown: 1 });
});

test("Given two comments removed, when the changes are read, then each is told", () => {
  const old = page("<!-- a --><!-- b --><p>x</p>");
  expect(changes(old, page("<p>x</p>"))).toEqual({ marks: [], unshown: 2 });
});

test("Given the doctype changed, when the changes are read, then one change is told that the page can't show", () => {
  const now = page("<p>a</p>").replace(
    "<!DOCTYPE html>",
    '<!DOCTYPE html SYSTEM "about:legacy-compat">',
  );
  expect(changes(page("<p>a</p>"), now)).toEqual({ marks: [], unshown: 1 });
});

test("Given text changed in a body that the file writes no tag for, when the changes are read, then it is told", () => {
  expect(changes("Cats", "Dogs")).toEqual({ marks: [], unshown: 1 });
});

test("Given text added to a file that writes no body tag and no element, when the changes are read, then it is told", () => {
  expect(changes("<title>a</title>", "<title>a</title>Dogs")).toEqual({ marks: [], unshown: 1 });
});

test("Given rows added to a table that had none, when the changes are read, then each new row is marked, as the source writes no tag for their body", () => {
  const old = page("<table></table>");
  const now = page("<table><tr><td>1</td></tr></table>");
  expect(changes(old, now)).toEqual({ marks: ["4:8"], unshown: 0 });
});

test("Given a new formatting element that the browser splits in two, when the changes are read, then its mark is given once, for the element that holds both halves", () => {
  const old = page("<div></div>");
  const now = page("<div></div>", "<b><p>one</p>");
  expect(changes(old, now)).toEqual({ marks: ["5:1"], unshown: 0 });
});

test("Given changes at several places, when the changes are read, then the marks run in the file's order", () => {
  const old = page("<div><p>a</p></div>", "<p>b</p>");
  const now = page("<div><p>A</p></div>", "<p>B</p>");
  expect(changes(old, now)).toEqual({ marks: ["4:6", "5:1"], unshown: 0 });
});

test("Given a file whose lines end in CR LF, when the changes are read, then the marks count its lines and columns as the file has them", () => {
  const old = "<div>\r\n  <p>a</p>\r\n</div>\r\n";
  const now = "<div>\r\n  <p>b</p>\r\n</div>\r\n";
  expect(changes(old, now)).toEqual({ marks: ["2:3"], unshown: 0 });
});

test("Given a comment added beside one kept, when the changes are read, then the new one alone is told", () => {
  const old = page("<!-- a --><p>x</p>");
  const now = page("<!-- a --><!-- b --><p>x</p>");
  expect(changes(old, now)).toEqual({ marks: [], unshown: 1 });
});

const placeAt = (mark: string, ...body: string[]) => placeOfMark(page(...body), mark);

test("Given a slide that holds a heading, when the place of the slide is read, then it is that heading, not the one before", () => {
  expect(
    placeAt("5:1", "<section><h2>Cats</h2></section>", "<section><h2>Dogs</h2></section>"),
  ).toEqual({ heading: "Dogs" });
});

test("Given a heading changed, when its place is read, then it is its own words", () => {
  expect(placeAt("5:1", "<h2>Cats</h2>", "<h2>Dogs</h2>")).toEqual({ heading: "Dogs" });
});

test("Given a paragraph under the second of two headings, when its place is read, then it is that heading", () => {
  expect(placeAt("6:1", "<h2>Cats</h2>", "<h2>Dogs</h2>", "<p>Bark</p>")).toEqual({
    heading: "Dogs",
  });
});

test("Given a paragraph above the heading of its slide, when its place is read, then it is its slide's heading, not the slide before's", () => {
  const slides = ["<section><h2>Cats</h2></section>", "<section>", "<p>Bark</p>", "<h2>Dogs</h2>"];
  expect(placeAt("6:1", ...slides, "</section>")).toEqual({ heading: "Dogs" });
});

test("Given a slide with no heading, when the place of a paragraph in it is read, then it is the heading before it", () => {
  const slides = ["<section><h2>Cats</h2></section>", "<section><p>Bark</p></section>"];
  expect(placeAt("5:10", ...slides)).toEqual({ heading: "Cats" });
});

test("Given a heading of several elements over two lines, when a place under it is read, then its words are given on one line", () => {
  expect(placeAt("6:1", "<h2>Big<br><em>old</em><!-- x -->", "  dogs</h2>", "<p>Bark</p>")).toEqual(
    {
      heading: "Big old dogs",
    },
  );
});

test("Given a heading with no words and one in a template, when the place of a paragraph after them is read, then it is its line", () => {
  const body = ['<h1><img src="a.png"></h1>', "<template><h2>Cats</h2></template>", "<p>a</p>"];
  expect(placeAt("6:1", ...body)).toEqual({ line: 6 });
});

test("Given a file with no heading, when the place of an element is read, then it is the line of its start tag", () => {
  expect(placeAt("5:1", "<p>a</p>", "<p>b</p>")).toEqual({ line: 5 });
});

test("Given a mark that no element of the source has, when its place is read, then it is the mark's line", () => {
  expect(placeAt("9:1", "<h2>Cats</h2>")).toEqual({ line: 9 });
});

test.each<[string, string, string, boolean]>([
  ["a style's rule", "<style>p { color: red }</style>", "<style>p { color: blue }</style>", true],
  [
    "the style's indents alone",
    "<style>p { top: 0 }</style>",
    "<style>\n  p { top: 0 }\n</style>",
    false,
  ],
  ["a stylesheet added", "", '<link rel="stylesheet" href="a.css">', true],
  ["an icon added", "", '<link rel="icon" href="a.png">', false],
  ["a link with no rel added", "", '<link href="a.css">', false],
  ["the title alone", "<title>a</title>", "<title>b</title>", false],
])(
  "Given a pull request that changes %s, when its styles are compared, then they're told as changed only where the look may change",
  (_, old, now, told) => {
    expect(changesStyles({ old: headed(old), new: headed(now) })).toBe(told);
  },
);

test("Given a file with no sides, when its styles are compared, then they're not told as changed", () => {
  expect(changesStyles(null)).toBe(false);
});
