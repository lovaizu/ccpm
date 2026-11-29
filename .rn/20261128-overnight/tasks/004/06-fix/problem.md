Each run of the tests leaves runner processes of overnight behind, which go on waiting out their retries for hours: after one push's check, six were left (`python3 -c ... from overnight import runner; runner.main() .../plugins/overnight/scripts`), and a day of work had left 22. One known source is dev/overnight/tests/unit/test_overnight_command.py:159, `test_a_work_added_while_another_runs_waits_its_turn`: it stops the first runner by SIGINT at line 172, and the runner that the second `overnight` started then takes the lock and carries the queue on, waiting for its retry, outliving the test. Others may leave one the same way.

- Starting state: no runner process of overnight is running.
- Action: run the tests of dev/overnight/tests once, as the pre-push check does.
- Expected: once they end, no runner process that they started is left; today several are.
