N16 of the prompt best practice was written before the user agreed to its design. Bring it to the design below, by the least words, with what's there that already says it kept.

The steps, each with its purpose and its intent, in this order, with the user's terms role-play, hypothesis, verify, pinpoint, and UAT written as they are:

1. Role-play to picture the work. Purpose: know what the prompt needs. Intent: taking the part of the user that the prompt is for and doing the work from start to end pictures how it goes, the information it needs, and the points where one judges, which thinking about the prompt doesn't show.
2. Design and make. Purpose: start from a prompt that avoids the known faults. Intent: the best practice holds what others learned. It's designed from what step 1 pictured.
3. Role-play to form hypotheses. Purpose: improve the prompt before any run. Intent: the maker follows the work with the prompt made and writes down, before any run, where the AI would act as meant and where it wouldn't, and what it would do there if it acted as meant, so that the run is judged by that and not by its result. A plain gap is mended here at once, with no one's agreement.
4. Verify each hypothesis at its pinpoint. Purpose: know whether the hypothesis is right. Intent: only the one point where the AI judges runs, with only what the product hands it. That's fast, and shows where a fault comes from. No earlier answer and none of the maker's own setup comes in. In real runs by `claude -p` in a new folder, the maker's global CLAUDE.md, language, output style, and plugins came in and changed the replies, and `--setting-sources project` kept these out.
5. UAT. Purpose: know that the prompt stands up to real use, and hand it over with confidence. Intent: the user runs the whole as in real use. It comes last, as it takes the longest and shows least where a fault comes from.

Then, for 4 and 5:

- Judging. The JSONL is read, first for whether the AI acted as meant, then for whether the result came of that.
- A fault. The maker gives the user the facts and proposed fixes, and once they agree goes back to step 2: designs again by the best practice, mends, and verifies the same pinpoint. The maker doesn't pile up instructions, run the whole again and again, and mend by the result alone, as this makes the prompt a pile of ad hoc instructions and never shows why a good result came. That's the reason the user wants the steps, so N16's `why` gives it.

The agreement is for what a run showed, not for what the role-play showed, so the `why` can't call the role-play a trial.

N1's first item, the Prompts rule of architecture/test-strategy-guide.md, .claude/rules/plugin-development.md's Test section, and the last line under Unreleased, Changed of plugins/rn/CHANGELOG.md point to these steps. Change one only where it no longer agrees or uses another word for one of the terms, and keep the change in the guide small, as another branch changes that file too.
