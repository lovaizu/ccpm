import { expect, test } from "bun:test";
import type { PreferencesChange } from "../../../../../../plugins/spot/contract/preferences";
import { makePaneChoices } from "../../../../src/page/panes";

function chosenFrom(kept: Parameters<typeof makePaneChoices>[0]) {
  const sent: PreferencesChange[] = [];
  return { choices: makePaneChoices(kept, (change) => sent.push(change)), sent };
}

test("Given no preference kept, when the panes are made, then each has no width and the file list shows", () => {
  const { choices } = chosenFrom({});
  expect([choices.files.widthPx(), choices.lane.widthPx(), choices.filesHidden()]).toEqual([
    undefined,
    undefined,
    false,
  ]);
});

test("Given widths kept and the file list hidden, when the panes are made, then each is as kept", () => {
  const { choices } = chosenFrom({ files: 240, lane: 320, filesHidden: true });
  expect([choices.files.widthPx(), choices.lane.widthPx(), choices.filesHidden()]).toEqual([
    240,
    320,
    true,
  ]);
});

test("Given a pane, when its width is set, then the preference of that pane alone is sent", () => {
  const { choices, sent } = chosenFrom({});
  choices.files.onWidthPx(200);
  choices.lane.onWidthPx(300);
  expect(sent).toEqual([{ files: 200 }, { lane: 300 }]);
});

test("Given the file list shown, when it's turned, then it's sent as hidden", () => {
  const { choices, sent } = chosenFrom({});
  choices.turnFilesHidden();
  expect(sent).toEqual([{ filesHidden: true }]);
});

test("Given no width chosen, when the choices are sent again, then no width is sent", () => {
  const { choices, sent } = chosenFrom({});
  choices.resend();
  expect(sent).toStrictEqual([{ filesHidden: false }]);
});

test("Given widths kept, when the choices are sent again, then each width is sent", () => {
  const { choices, sent } = chosenFrom({ files: 240, lane: 320 });
  choices.resend();
  expect(sent).toStrictEqual([{ files: 240, lane: 320, filesHidden: false }]);
});
