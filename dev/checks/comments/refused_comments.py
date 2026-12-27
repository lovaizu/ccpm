from __future__ import annotations

import json

LICENSE_NOTICES = (
    r"^(//|#|/\*!?) *SPDX-License-Identifier: [\w.+ ()-]+( \*/)?$",
    r"^/\*![\s\S]*(@license|@preserve|Copyright)[\s\S]*\*/$",
    r"^(//|#) *Copyright (\(c\) )?\d{4}\b.*$",
)
PYTHON_DIRECTIVES = (
    r"^#\s*noqa(:\s*[A-Z]+\d+(,\s*[A-Z]+\d+)*)?$",
    r"^# type: ignore(\[[\w, -]+\])?$",
    r"^# pragma: no (cover|branch)$",
    (
        r"^# (pyrefly|pylint|ruff|fmt|complexipy|vulture): ?"
        r"(ignore(\[[\w, -]+\])?|(disable|enable)=[\w,-]+|noqa(: [\w, ]+)?|off|on|skip)$"
    ),
)
TYPESCRIPT_DIRECTIVES = (
    r'^/// <reference (types|path|lib)="[^"]*" />$',
    r"^/\* (istanbul|v8|c8) ignore (next( \d+)?|if|else|file|start|stop) \*/$",
    r"^// (eslint|oxlint)-(disable|enable)(-next-line|-line)?( [@\w/-]+(, ?[@\w/-]+)*)?$",
    r"^/\* (eslint|oxlint)-(disable|enable)( [@\w/-]+(, ?[@\w/-]+)*)? \*/$",
    r"^// @ts-(expect-error|ignore|nocheck)$",
    r"^/\* (@__PURE__|#__PURE__|@vite-ignore) \*/$",
    r"^// (oxfmt-ignore|jscpd:ignore-(start|end))$",
    r"^/\* (oxfmt-ignore|jscpd:ignore-(start|end)) \*/$",
)
SHELL_DIRECTIVES = (r"^# shellcheck (disable=SC\d+(,SC\d+)*|source=\S+|shell=\w+)$",)
CSS_DIRECTIVES = (r"^/\* stylelint-(disable|enable)(-next-line|-line)?( [\w/, -]+)? \*/$",)

DIRECTIVES_OF_EACH_LANGUAGE = {
    "python": PYTHON_DIRECTIVES,
    "typescript": TYPESCRIPT_DIRECTIVES,
    "tsx": TYPESCRIPT_DIRECTIVES,
    "bash": SHELL_DIRECTIVES,
    "css": CSS_DIRECTIVES,
}
LANGUAGES = tuple(DIRECTIVES_OF_EACH_LANGUAGE)
ROOT_WHOSE_FIRST_LINE_MAY_BE_A_SHEBANG = {
    "python": "module",
    "typescript": "program",
    "tsx": "program",
    "bash": "program",
}
LANGUAGES_WHOSE_PARSE_ERRORS_ARE_REAL = ("python", "typescript", "tsx", "bash")

TEST_FILES = ["**/tests/**"]
STEP_OF_A_TEST = r"^(//|#|/\*\*?)\s*(Given|When|Then)\b"
CASE_OF_A_TEST = r'^"""Given\b[\s\S]*\bWhen\b[\s\S]*\bThen\b'

STRING = {"any": [{"kind": "string"}, {"kind": "concatenated_string"}]}
DOCSTRING = {
    "kind": "expression_statement",
    "has": {"any": [STRING, {"kind": "parenthesized_expression", "has": STRING}]},
}
DOCSTRING_OF_A_TEST_CASE = {
    "all": [
        {"has": {"kind": "string", "regex": CASE_OF_A_TEST}},
        {
            "inside": {
                "kind": "block",
                "inside": {
                    "kind": "function_definition",
                    "has": {"field": "name", "regex": "^test"},
                },
            }
        },
        {"nthChild": 1},
    ]
}

SAY_IT_IN_CODE = "a comment: say it in a name, a type, or a test, or remove it"
FIX_THE_SYNTAX = "can't parse this, so a comment here could pass unseen: fix the syntax"


def _comment(language: str, in_tests: bool) -> dict:
    allowed: list[dict] = [
        {"regex": pattern} for pattern in DIRECTIVES_OF_EACH_LANGUAGE[language] + LICENSE_NOTICES
    ]
    root = ROOT_WHOSE_FIRST_LINE_MAY_BE_A_SHEBANG.get(language)
    if root:
        allowed.append({"all": [{"regex": "^#!"}, {"nthChild": 1}, {"inside": {"kind": root}}]})
    if in_tests:
        step = {"kind": "comment", "regex": STEP_OF_A_TEST}
        rest_of_a_step = {**step, "stopBy": {"not": {"kind": "comment"}}}
        allowed += [{"regex": STEP_OF_A_TEST}, {"follows": rest_of_a_step}]
    return {"kind": "comment", "not": {"any": allowed}}


def _rule(name: str, language: str, matches: dict, message: str, **where: list[str]) -> dict:
    return {
        "id": name,
        "language": language,
        "severity": "error",
        "message": message,
        "rule": matches,
        **where,
    }


def _rules():
    for language in LANGUAGES:
        outside, inside = _comment(language, False), _comment(language, True)
        yield _rule(f"{language}-comment", language, outside, SAY_IT_IN_CODE, ignores=TEST_FILES)
        yield _rule(f"{language}-test-comment", language, inside, SAY_IT_IN_CODE, files=TEST_FILES)
    yield _rule("docstring", "python", DOCSTRING, SAY_IT_IN_CODE, ignores=TEST_FILES)
    other_than_a_case = {"all": [DOCSTRING, {"not": DOCSTRING_OF_A_TEST_CASE}]}
    yield _rule("test-docstring", "python", other_than_a_case, SAY_IT_IN_CODE, files=TEST_FILES)
    for language in LANGUAGES_WHOSE_PARSE_ERRORS_ARE_REAL:
        yield _rule(f"{language}-unparsed", language, {"kind": "ERROR"}, FIX_THE_SYNTAX)


def as_ast_grep_reads_them() -> str:
    return "\n---\n".join(json.dumps(rule) for rule in _rules())
