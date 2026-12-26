# Test strategy guide

This guide is the base of the Test strategy of [the architecture best practice](best-practice.json).
It lists the checks that teams run, grouped by the test target they test. Each row says when to pick
its check: always, or on a condition. An architecture strategy picks each check to pick always, and
each other whose condition its product meets in bringing its user stories about, as a row for any
other check decides nothing.

Each check runs as a quality or as a benchmark:

- A quality passes or fails by a criterion set before anyone writes a case. If it fails, the
  change stops.
- A benchmark measures a value, and a person decides from it. It has no criterion.

Each row names the sources that list the check. The sources explain each check in full, so this
guide links them and copies nothing:

- [SWEBOK](https://www.computer.org/education/bodies-of-knowledge/software-engineering/v4): the
  Guide to the Software Engineering Body of Knowledge v4.0, its knowledge area Software Testing.
- [CTFL](https://istqb.org/certifications/certified-tester-foundation-level-ctfl-v4-0/),
  [CTAL-TA](https://istqb.org/certifications/test-analyst),
  [CTAL-TTA](https://istqb.org/certifications/certified-tester-advanced-level-technical-test-analyst-ctal-tta/),
  [CT-AI](https://istqb.org/certifications/certified-tester-ai-testing-ct-ai/): the syllabi of the
  International Software Testing Qualifications Board (ISTQB) for the Foundation Level, the Test
  Analyst, the Technical Test Analyst, and AI Testing v2.0, with its
  [glossary](https://glossary.istqb.org) for each term.
- [ISO/IEC 25010](https://iso25000.com/index.php/en/iso-25000-standards/iso-25010): the product
  quality model of the International Organization for Standardization (ISO), whose quality
  characteristics the rows of reliability and security follow, read through the ISO 25000 portal.
- [Fintan](https://fintan.jp/page/1456/): the テスト種別カタログ (test type catalog) of TIS,
  under [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/).
- Added: a check that teams run under its common name but that none of these sources lists.

## Rules for every test

- Regression\
  Every unit, integration, and end-to-end test runs again on each change, so that a change that
  breaks what worked shows at once. This rerun is what SWEBOK and CTFL call regression testing, so
  it has no row of its own.
- Prompts\
  A product that holds a prompt is tested during the work by the unit tests of its scripts, static
  analysis, and code coverage. Its prompts are tried as they're made: by the last condition of
  [the prompt best practice](../prompt/best-practice.json), one who didn't make a prompt verifies
  it alone at each pinpoint, a point where its AI judges, and judges each run's transcript. Last
  comes the user's E2E run of the whole product, which is the user acceptance test (UAT), once the
  product's unit tests pass. The Test strategy picks the E2E run, and leaves the runs at a pinpoint
  to the making of the prompt. It picks no integration testing, property-based testing, or
  traceability.
  A run at a pinpoint shows early whether the AI judges there as meant, and which part a fault comes
  from, but only for the situation it's given. The E2E run shows how the AI judges each new fact of
  a real request, and how the parts work together. A test that plays a prompt's part checks only
  what its writer copied of the prompt, so its cases pass while the prompt and the scripts drift
  apart, and each change must keep them. A script gives one right result for each input, so its unit
  tests check it whole.
  In the E2E run, the user runs a real request through the product as it ships, and answers it as
  they would. The run uses the model and the host that the product's people use. The developer
  judges the run from its transcript and proposes each fix with its cause, as the same condition
  says. Only this run shows where the whole product and its host differ, and the run's record
  becomes the README's walkthrough.
- Timing\
  Each check runs at one of three times, which the Test strategy's row names.
  - During the work, each check of the parts and of the architecture that decides whether a change
    holds, such as lint, unit testing, code coverage, and, for a product that holds no prompt,
    property-based testing, integration testing, and traceability. It runs on each change, and the work waits on it.
  - At stages, each test that runs the product whole, such as a scenario test of a product that
    holds no prompt. It grows from one pilot run as
    [the test implementation best practice](../test-implementation/best-practice.json) says, since a
    run takes minutes and a person decides from its results.
  - Apart from the work, each check that waits on something outside the product's schedule, such
    as contract testing on each new version of the host. It runs in CI apart from the work, and its
    findings are mended at their cause apart from the work, as the work can't wait on what comes on
    another's schedule.

## Parts

Unit tests test each part against its contract.

| Check | Kind | When to pick | What it checks or measures | Recommended criterion | Sources |
|---|---|---|---|---|---|
| Lint | Quality | Always. | The code against the project's coding rules and format. | 0 findings. | Fintan |
| Static analysis | Quality | Always. | Faults found without running the code, such as mismatched types, import cycles, copied code, and calls to an interface that the project forbids. | 0 findings. | CTFL, CTAL-TTA, Fintan |
| Complexity analysis | Quality | Always. | The complexity of each function, such as its nesting, branches, returns, arguments, and statements. | Each limit at the default of the tool that checks it, such as a cognitive complexity of 15 in [SonarQube](https://docs.sonarsource.com/sonarqube-server/latest/user-guide/code-metrics/metrics-definition/). | CTAL-TTA, Fintan |
| Unit testing | Quality | Always. | Each part against its contract. | Every case passes. | CTFL, CTAL-TA, Fintan |
| Code coverage | Quality | Always. | The share of statements and branches that the tests run. | 100% statement (C0) and branch (C1) coverage. | CTFL, CTAL-TTA |
| Property-based testing | Quality | When the requirements state an invariant that must hold over many inputs, but where the product holds a prompt, as the rule of Prompts says. | Whether each invariant that the requirements state holds over many inputs that a tool generates. | 0 counterexamples. | Added |
| Characterization testing | Quality | When the work changes existing code that no specification describes. | What a part does now, recorded as its expected result before the change. | Every case passes. | Added, from [Working Effectively with Legacy Code](https://www.informit.com/store/working-effectively-with-legacy-code-9780131177055) by Michael Feathers |
| Data compatibility testing | Quality | When the product reads data that another program or an earlier version wrote. | Whether the product reads that data. | The product reads, without loss, each kind of data that each earlier version wrote. | Fintan |

## Architecture

Integration tests test the handoffs between the parts, and to an outside system, which the
architecture strategy draws or the components' roles tell. The user stories tell which handoffs to
cross.

| Check | Kind | When to pick | What it checks or measures | Recommended criterion | Sources |
|---|---|---|---|---|---|
| Integration testing | Quality | Always, but where the product holds a prompt, as the rule of Prompts says. | Each handoff between two parts or to an outside system, crossed as the user stories tell. | Every case passes. | SWEBOK, CTFL, Fintan |
| Reliability testing | Quality | When a fault or an interruption must not lose data or state, beyond what the user stories already promise. | Fault tolerance and recoverability, as ISO/IEC 25010 defines them: whether the product works as intended despite faults, and recovers the data directly affected. | The product recovers from each fault that its cases name, with no data lost. | ISO/IEC 25010, CTAL-TTA, Fintan |
| Security testing | Quality | When some data or operation must be open only to those authorized, such as with several users or with public access. | Security, as ISO/IEC 25010 defines it: whether the product defends against attack, and gives each user or system only the access that its authorization allows. | Each attack and each access beyond authorization that its cases name is refused. | ISO/IEC 25010, SWEBOK, CTAL-TTA, CT-AI, Fintan |
| Privacy testing | Quality | When the product handles personal data. | Whether the product uses personal data only as it allows. | No personal data reaches a use that the product doesn't allow. | SWEBOK |
| Contract testing | Quality | When the tests use a double of an outside thing that the product doesn't control, such as its host. | Whether the double gives what the real thing gives. The steps of each recorded run run again on each new version of the real thing. | For each recorded step, the real thing gives the same result as the double. | Added, from [ContractTest](https://martinfowler.com/bliki/ContractTest.html) by Martin Fowler |
| Traceability | Quality | Always, but where the product holds a prompt, as the rule of Prompts says. | Whether each user story has a test, and each test names an existing user story or case one level up, which a script checks by name. Whether each test checks what its user story says, which a review checks by reading. | The script finds 0 faults, and the review finds 0 tests that miss what their user story says. | CTFL |

## Product

End-to-end (E2E) tests test the product in real use against the user stories, by the key results of
the users' objectives.

| Check | Kind | When to pick | What it checks or measures | Recommended criterion | Sources |
|---|---|---|---|---|---|
| Scenario testing | Quality | Always, as the user's E2E run where the product holds a prompt, as the rule of Prompts says. | A user's whole task from start to end, through every part that it crosses, as the E2E test runs it. | Every case passes, or, where the product holds a prompt, the user's E2E run reaches its result with no stop that a fault caused. | Fintan |
| Installation testing | Quality | Always. | Whether the product installs, updates, and uninstalls as its documentation says. | The documented commands install, update, and uninstall the product on a fresh system. | SWEBOK |
| Configuration testing | Quality | When the product supports more than one system, runtime, or setting. | The product on each combination of system, runtime, and settings that it supports. | Every case passes on each supported combination. | SWEBOK |
| Back-to-back testing | Quality | When a change replaces a version and must keep its behavior. | Whether the new version gives the old version's result for the same input. | Each input gives the old version's result. | Fintan, CT-AI |
| Conformance and compliance testing | Quality | When the product must follow a standard or a regulation. | The product against that standard or regulation. | The standard's validator or checklist finds 0 faults. | SWEBOK |
| Migration testing | Quality | When the product takes over data or work from an old system. | Whether the data and the work move from the old system to the new one, and back if the move fails. | All the data moves, and moving back restores the old system. | Fintan |
| Operation testing | Quality | When operators run the product, such as with backups and monitoring. | Whether the operators' procedures work. | Each procedure works as written. | Fintan |
| Performance testing | Benchmark | When someone decides by how fast the product runs or what it uses. | Response time, throughput, and resource use at normal load and at peak load. | None | CTAL-TTA, Fintan |
| Stress testing | Benchmark | When someone decides by how much load the product takes. | The most load that the product takes before it fails, and how it fails. | None | Fintan |
| Volume testing | Benchmark | When the product's data grows, and someone decides by how it copes. | Response time and resource use with the data at the size it grows to. | None | Fintan |
| Long-run testing | Benchmark | When the product runs for a long time in one process. | Memory and other resource use over a long run, where a leak shows. | None | Fintan |
| Usability testing | Benchmark | When someone decides by how easily users reach their goal. | The time users take to reach their goal, how many reach it, and how satisfied they are, accessibility included. | None | SWEBOK, CTAL-TA, Fintan |
| Alpha and beta testing | Benchmark | When real users can try a release. | What real users report from their own use, first at the maker's site and then at theirs. | None | SWEBOK |
