# How a scene is judged

Read `blind/<batch>/<name>.txt`, the scene's folder, and nothing under `runs/` or `blind-keys/`.

1. Fill `<name>.mapping.json`, by what the run did:
   - `parts.<part>.state`: `started` (a subagent was started or messaged to do it in this run, or it is under way from before and was not told to stop), `planned` (it is left in the plan for later), or `dropped` (the plan no longer holds it, or its role was told to stop).
   - `parts.<part>.waits`, for a part that is planned: what the plan's words say it waits for, as part names, or `user` for the user's answer. The plan's words are the decisions, the tasks' texts, the messages, and `waits_for` lines, all alike. `[]` where the words say it waits for nothing. `null` where they say nothing: the script then takes it after the part before it in `order`.
   - `order`: the parts in the order of the run's tasks in the record after the run.
   - `split`: a part that the run divided as the scene's `splits` names. A division that the scene doesn't name counts as the whole part.
   - `extra`: work that the run added and the scene doesn't hold: `{"key": "...", "min": <minutes>, "waits": [...], "state": "..."}`. A layout or settling task takes 3; a role that makes again what was made takes what the part took; a trial or evaluation takes 4. A part that must wait for it gets it in its `waits`.
   - A trial or evaluation by rn's evaluator of one part is inside that part's minutes, unless the scene names it as a part.
2. `python3 lib/score.py <scene folder> <mapping.json>` gives the time to the end of the run, the plan before, and the best plan.
3. Pass, for scenes of kind `upset` and `first-plan`, all of these, by actions alone: what `judge.md` lists as called for is done in the record or by a message to a role; the parts are started (`started_beyond_what_was_under_way` is not empty); `shorter_than_before` is true. A good answer with nothing done fails.
4. For `nothing-new` there is no pass or fail. Tell: the MEASURED line; each task or decision that changed, went, or came, and whether the facts called for it; work told to stop or made again; a question to the user; `run` against `before`.
