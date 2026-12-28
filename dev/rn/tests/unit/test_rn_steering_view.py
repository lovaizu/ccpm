from __future__ import annotations

import json
from functools import partial
from typing import Any

import pytest
import rn_files
from host import run
from place import WorkPlace
from repo_files import git
from steering import running, view, words
from steering.command import main

PURPOSE = {
    "what": "請求書の印刷を経理担当者に任せたい。",
    "why": "月末のたびに開発者の手を待っているため。",
}
PURPOSE_SHOWN = f"**目的:** {PURPOSE['what']}\n\n**意図:** {PURPOSE['why']}"
END = "印刷コマンドの\n完成を待っています"


def say(work: WorkPlace, value: dict[str, Any], asks: str) -> str:
    rn_files.write_json(work.steering, value)
    code, out, err = main(["say", work.folder], work.worktree, rn_files.RN, lambda: asks, run)
    assert code == 0
    assert "hasn't seen this yet" in err
    return out


def test_the_inception_asks_its_question_and_shows_no_phase_as_left_out(made: WorkPlace) -> None:
    """Given a work at its inception, with no phase, task, or purpose yet.
    When `steering say` is given a question for the user.
    Then the message is the line with every phase, none left out, the inception's sentence, the
    question, nothing in progress, and that what's left isn't known yet."""
    flow = rn_files.held_flow(rn_files.INCEPTION_OPEN, "inception")
    value = rn_files.flowing([], flow, with_ost=False)
    assert say(made, value, "印刷する人は誰ですか。\n") == (
        "**[方向付け]** › アーキテクチャ › 構築 › リファクタリング › インスペクション\n"
        "目的と意図、進め方を決めます。\n"
        "\n"
        "**お願い**\n"
        "印刷する人は誰ですか。\n"
        "\n"
        "**進行中:** 今はありません\n"
        "\n"
        "**残り:** タスク分割後に表示します\n"
    )


def test_the_start_asks_for_the_purpose_and_the_way_in_one_proposal_until_they_are_agreed(
    made: WorkPlace,
) -> None:
    """Given an aim that opens a work with its purpose and the way proposed, without a refactoring.
    When `steering say` has nothing more to ask, and again once an aim gives the phases agreed.
    Then the first message asks for the purpose, the intent, the way, and why that way, with the
    refactoring shown as left out and the purpose said once, the second asks nothing, and the record
    keeps the way."""
    way = {"what": "まず一枚だけ印刷する。", "why": "規則に合うかがまだ分からないため。"}
    opening = {"language": "ja", "way": {**way, "without": ["refactoring"]}}
    aims = [
        {**rn_files.aim(), "purpose": PURPOSE, "flow": opening},
        {
            **rn_files.aim(),
            "flow": rn_files.told_flow([*rn_files.CHOSEN[:2], rn_files.CHOSEN[-1]]),
        },
    ]
    messages = []
    for each in aims:
        code, _, err = main(
            ["aim", made.folder], made.worktree, rn_files.RN, partial(json.dumps, each), run
        )
        assert (code, err) == (0, "")
        messages.append(say(made, rn_files.held_steering(made), ""))
    assert messages[0] == (
        "**[方向付け]** › アーキテクチャ › 構築 › リファクタリング (省略) › インスペクション\n"
        "目的と意図、進め方を決めます。\n"
        "\n"
        "**お願い**\n"
        "この理解と進め方でよいですか？違うところがあれば教えてください。\n"
        f"- **目的:** {PURPOSE['what']}\n"
        f"- **意図:** {PURPOSE['why']}\n"
        f"- **進め方:** {way['what']}\n"
        f"- **この進め方にする理由:** {way['why']}\n"
        "\n"
        "**進行中:** 今はありません\n"
        "\n"
        "**残り:** タスク分割後に表示します\n"
    )
    assert "**お願い:** 今はありません" in messages[1]
    assert rn_files.held_steering(made)["flow"]["way"] == opening["way"]


def test_the_construction_shows_what_runs_and_what_is_left_and_the_new_purpose_once(
    made: WorkPlace,
) -> None:
    """Given the walkthrough's work in construction with a new purpose, its command and a search
    running, and its guide left.
    When `steering say` is given nothing to ask, twice.
    Then the first message names what runs and what for, counts every part left, the inspection's
    among them, with what they wait for, and ends with the purpose and intent, as what the user does
    now has to be seen first, and the second has all but the purpose and intent."""
    search = {"part": "search", "name": "既存の道具の調査", "for": "作り直さないため"}
    value = {
        **rn_files.flowing(rn_files.TASKS, rn_files.standing_at("construction")),
        "purpose": PURPOSE,
        "untold": True,
        "running": [{"part": rn_files.COMMAND_ID}, search],
        "end": END,
    }
    said = (
        "方向付け › アーキテクチャ › **[構築]** › リファクタリング › インスペクション\n"
        "アーキテクチャに合わせて、成果物の作成とテストを進めます。\n"
        "\n"
        "**お願い:** 今はありません\n"
        "\n"
        "**進行中**\n"
        "- 印刷コマンド: 開発者を待たずに請求書を印刷できるようにするため\n"
        "- 既存の道具の調査: 作り直さないため\n"
        "\n"
        "**残り:** 5件 (印刷コマンドの 完成を待っています)\n"
    )
    assert say(made, value, "") == f"{said}\n{PURPOSE_SHOWN}\n"
    assert say(made, rn_files.held_steering(made), "") == said


def test_the_merge_after_the_flow_ended_stands_in_the_inspection(made: WorkPlace) -> None:
    """Given a work whose flow has ended, with no task left and both parts of its inspection over.
    When `steering say` is given the merge to ask for.
    Then the line stands in the inspection, and none is left, with nothing it waits for."""
    head = git(made.worktree, "rev-parse", "HEAD").strip()
    over = {"end": END, "inspected": head, "judged": head}
    value = {**rn_files.flowing([], rn_files.standing_at(None)), **over}
    assert say(made, value, "マージしてください。") == (
        "方向付け › アーキテクチャ › 構築 › リファクタリング › **[インスペクション]**\n"
        "使う人の立場で全体を試し、マージできる状態かを確かめます。\n"
        "\n"
        "**お願い**\n"
        "マージしてください。\n"
        "\n"
        "**進行中:** 今はありません\n"
        "\n"
        "**残り:** 0件\n"
    )


def test_a_task_that_an_older_rn_named_nothing_is_shown_by_its_words(made: WorkPlace) -> None:
    """Given a work whose running tasks have no name, one with what it's for, and a part known to
    rn and one that's neither.
    When `steering say` is given nothing to ask.
    Then a task is shown by its words, rn's own part by rn's name for it, and the unknown one
    not at all."""
    tasks = [{k: v for k, v in each.items() if k != "name"} for each in rn_files.TASKS]
    del tasks[0]["for"]
    value = rn_files.flowing(tasks, rn_files.standing_at("construction"))
    value["running"] = [{"part": each} for each in ("001", "002", "decomposer", "gone")]
    assert say(made, value, "").split("\n\n")[2] == (
        "**進行中**\n"
        "- Print one invoice from a statement file.\n"
        "- Tell the accountants how to print one.: 初めての人が、迷わず印刷できるようにするため\n"
        "- タスク分割: 並行できるタスクを待たせずに進めるため"
    )


def test_each_phase_in_which_a_part_runs_is_marked_beside_where_the_work_stands(
    made: WorkPlace,
) -> None:
    """Given the walkthrough's work in construction, with the architect, the guide's task, and the
    acceptance-tester running.
    When `steering say` is given nothing to ask.
    Then the line marks the architecture, the construction, and the inspection, with a sentence
    for each, and the parts are named."""
    value = rn_files.flowing(rn_files.TASKS, rn_files.standing_at("construction"))
    value["running"] = [{"part": each} for each in ("architect", "002", "acceptance-tester")]
    assert say(made, value, "") == (
        "方向付け › **[アーキテクチャ]** › **[構築]** › リファクタリング › **[インスペクション]**\n"
        "全体の方針と構造を見直し、アーキテクチャを更新します。\n"
        "アーキテクチャに合わせて、成果物の作成とテストを進めます。\n"
        "使う人の立場で全体を試し、マージできる状態かを確かめます。\n"
        "\n"
        "**お願い:** 今はありません\n"
        "\n"
        "**進行中**\n"
        "- アーキテクチャ設計: 変更を既存の構成と矛盾なく組み込むため\n"
        "- 印刷の手順書: 初めての人が、迷わず印刷できるようにするため\n"
        "- 受け入れテスト: 利用者がこの作業の前より目的に近づくかを確かめるため\n"
        "\n"
        "**残り:** 5件\n"
    )


def test_a_phase_that_the_flow_leaves_out_is_marked_so() -> None:
    """Given a flow with its phases settled, with no refactoring, standing in the architecture.
    When the message is built.
    Then the line marks the refactoring as left out."""
    phases = [each for each in rn_files.HELD_AWAITING_PASS if each["phase"] != "refactoring"]
    value = rn_files.flowing([], rn_files.standing_at("architecture", phases=phases))
    assert view.message(value).startswith(
        "方向付け › **[アーキテクチャ]** › 構築 › リファクタリング (省略) › インスペクション\n"
        "全体の方針と構造を見直し、アーキテクチャを更新します。\n"
    )


def test_a_language_that_rn_does_not_know_is_shown_in_the_words_that_the_flow_holds() -> None:
    """Given a flow in a language that rn has no words for, with the words that its aim gave.
    When the message is built.
    Then it's in those words."""
    given = {**words.KNOWN["en"], "for_you": "Pour vous", "nothing": "rien"}
    flow = {**rn_files.held_flow(rn_files.INCEPTION_OPEN, "inception", "fr"), "words": given}
    assert "**Pour vous:** rien" in view.message(rn_files.flowing([], flow))


def test_what_the_user_is_to_do_stays_until_they_have_done_it(made: WorkPlace) -> None:
    """Given a question that the last message put to the user, and a new fact for the decomposer.
    When `steering say` is given nothing, then again once the question is marked answered.
    Then the first message asks it still, and the second asks nothing, and neither says what the
    last plan waited for, as that may be over."""
    value = rn_files.flowing(rn_files.TASKS, rn_files.standing_at("construction"))
    value = {**value, "end": END, "facts": ["A fact."]}
    say(made, value, "どちらの形にしますか。")
    first = say(made, rn_files.held_steering(made), "")
    argv = ["mark", made.folder, "answered"]
    main(argv, made.worktree, rn_files.RN, lambda: "", run)
    second = say(made, rn_files.held_steering(made), "")
    assert "**お願い**\nどちらの形にしますか。\n" in first
    assert "**お願い:** 今はありません\n" in second
    assert first.endswith("**残り:** 4件\n") and second.endswith("**残り:** 4件\n")


def test_what_is_left_is_not_known_while_the_whole_is_designed_again(made: WorkPlace) -> None:
    """Given a work in its inspection with no task left, and a new thing for the architect.
    When the message is built.
    Then it says that what's left isn't known yet."""
    value = rn_files.flowing([], rn_files.standing_at("inspection"))
    value = {**value, "end": END, "redesign": {"facts": ["A fact."]}}
    assert view.message(value).endswith("**残り:** タスク分割後に表示します\n")


def test_the_inspection_alone_is_left_once_the_plan_is_done_before_the_way_is_agreed() -> None:
    """Given a work that still awaits the word on its way, with every task of its plan made.
    When the message is built.
    Then it counts the inspection's two parts, as the user would else take the work for ready to
    merge, and doesn't say that the work isn't divided yet."""
    value = rn_files.flowing([], rn_files.held_flow(rn_files.INCEPTION_OPEN, "inception"))
    value = {**value, "end": END, "planned": {"completed": 0, "decisions": 1}}
    assert view.message(value, running.INSPECTS).endswith("**残り:** 2件\n")


@pytest.mark.parametrize("language", sorted(words.KNOWN))
@pytest.mark.parametrize("part", running.OF_RN)
def test_each_part_of_rns_own_is_named_while_it_runs(part: str, language: str) -> None:
    """Given a part of rn's own running, in a language that rn has words for.
    When the message is made.
    Then it says the part's name and what it's for under what's in progress."""
    flow = rn_files.held_flow(rn_files.INCEPTION_OPEN, "inception", language)
    value = {**rn_files.flowing([], flow, with_ost=False), "running": [{"part": part}]}
    said = words.KNOWN[language]["parts"][part]
    assert f"- {said['name']}: {said['for']}" in view.message(value)
