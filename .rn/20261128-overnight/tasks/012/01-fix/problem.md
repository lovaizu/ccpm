One work's unforeseen failure stops the whole queue for the night. plugins/overnight/scripts/overnight/runner.py, `_Carriers._carry`, calls `work.carry` and, only once it returns, marks the work as returned and sets `ended`. Where `work.carry` raises, the thread ends without that, so the work stays among the carried works: it keeps its place among those run at once and its folder, and the queue never ends by morning.

What can raise: an answer of claude in a form overnight doesn't know, as plugins/overnight/scripts/overnight/claude.py `_result` gives back whatever JSON claude printed, so a JSON that isn't an object fails at `result.get`; or a record that can't be written, such as on a full disk.

- Starting state: a queue of works, one of whose carrying raises.
- Action: the runner carries the queue.
- Expected: that work is recorded as failed, with why in its log where the record can still be written, as #105's requirements give it ("A work that fails to start or crashes the runner ... is recorded as failed with why in its log, and the queue moves on to the next"), and its place and folder go to the next works, so that the others run to their end. Today the queue holds them back until morning.

Tests show both causes: an answer of claude that is JSON but not an object, and a record that can't be written.
