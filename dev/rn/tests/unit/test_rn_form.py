"""The unit cases of form.py, the check of a JSON value against one of rn's schemas: a value that
holds to it, each keyword's fault, a reference within the schema and to another beside it, and a
schema with a keyword that the check doesn't know, which it refuses, and a file held as read_as
brings it, or refused where it leaves its schema."""

from __future__ import annotations

import os
from typing import Any

import pytest
import rn_files
from fault import Wrong
from form import faults, held

STEERING = os.path.join(rn_files.RN, "domain", "schemas", "steering.schema.json")


def schema(tmp_path: Any, value: dict[str, Any], name: str = "s.schema.json") -> str:
    path = os.path.join(str(tmp_path), name)
    rn_files.write_json(path, value)
    return path


def test_a_steering_that_holds_to_its_schema_has_no_fault() -> None:
    """Given a steering in the schema's form, with two opportunities and a solution.
    When it's checked against steering.schema.json.
    Then no fault is named."""
    assert faults(rn_files.steering(), STEERING) == []


def test_each_keyword_names_its_fault_by_where_it_lies() -> None:
    """Given a steering with a field missing, one too many, a wrong type, a value outside its
    enum, an empty string, a list too short, a const it doesn't hold, and an entry out of its
    pattern.
    When it's checked against steering.schema.json.
    Then each fault is named by its JSON Pointer and what it takes."""
    value = rn_files.steering()
    del value["decisions"]
    value["ost"]["extra"] = 1
    value["ost"]["outcome"] = ""
    value["ost"]["opportunities"][0]["solutions"][0]["assumptions"] = []
    value["ost"]["opportunities"][0]["solutions"][0]["target"] = False
    value["tasks"][0]["next"] = "waiting"
    value["tasks"][0]["entry"] = "draft-1"
    value["tasks"][1]["evaluated"] = "1"
    assert faults(value, STEERING) == [
        "/decisions: is required",
        "/ost/outcome: takes at least 1 character",
        "/ost/opportunities/0/solutions/0/assumptions: takes at least 1 item",
        "/ost/opportunities/0/solutions/0/target: takes True",
        "/ost/extra: isn't a field of this form",
        "/tasks/0/next: takes one of generator, evaluator, orchestrator, fixer, refactorer",
        "/tasks/0/entry: takes the form ^[0-9]{2,}-(content|refactor|fix)$",
        "/tasks/1/evaluated: takes integer",
    ]


def test_a_value_of_the_wrong_type_at_the_top_is_named_by_a_slash() -> None:
    """Given a list where the schema takes an object.
    When it's checked.
    Then the fault names `/`."""
    assert faults([], STEERING) == ["/: takes object"]


def test_a_bool_is_no_integer() -> None:
    """Given true where the steering's schema takes a count of evaluated Rounds.
    When it's checked.
    Then it's named, as JSON holds a bool apart from a number."""
    held = rn_files.steering()
    held["tasks"][0]["evaluated"] = True
    assert faults(held, STEERING) == ["/tasks/0/evaluated: takes integer"]


def test_a_boolean_takes_a_bool(tmp_path: Any) -> None:
    """Given a schema that takes a boolean.
    When true and 1 are checked.
    Then true holds and 1 is named."""
    path = schema(tmp_path, {"type": "boolean"})
    assert (faults(True, path), faults(1, path)) == ([], ["/: takes boolean"])


def test_a_reference_to_another_schema_beside_it_is_followed(tmp_path: Any) -> None:
    """Given a schema whose field refers to the outcome of the steering's schema beside it.
    When a value with an empty outcome is checked.
    Then the fault is the other schema's."""
    rn_files.write_json(os.path.join(str(tmp_path), "steering.schema.json"), rn_files.schema())
    path = schema(
        tmp_path,
        {
            "type": "object",
            "properties": {
                "o": {"$ref": "steering.schema.json#/properties/ost/properties/outcome"}
            },
        },
    )
    assert faults({"o": ""}, path) == ["/o: takes at least 1 character"]


def test_a_schema_with_a_keyword_it_does_not_check_is_refused(tmp_path: Any) -> None:
    """Given a schema that uses `maximum`.
    When a value is checked against it.
    Then the check refuses the schema, naming the keyword, rather than pass it unchecked."""
    path = schema(tmp_path, {"type": "integer", "maximum": 3})
    with pytest.raises(ValueError, match="maximum"):
        faults(5, path)


def test_a_field_beyond_the_form_passes_where_the_schema_allows_others(tmp_path: Any) -> None:
    """Given a schema of an object that names one field and doesn't forbid others.
    When an object with that field and another is checked.
    Then no fault is named, as JSON Schema allows other fields unless it says otherwise."""
    path = schema(tmp_path, {"type": "object", "properties": {"a": {"type": "string"}}})
    assert faults({"a": "x", "b": 1}, path) == []


def test_a_constant_and_a_count_of_items_name_their_faults(tmp_path: Any) -> None:
    """Given a schema of an object whose word is the constant fixed and whose lines hold one at
    least.
    When an object with another word and no line is checked.
    Then each is named."""
    path = schema(
        tmp_path,
        {
            "type": "object",
            "properties": {"result": {"const": "fixed"}, "lines": {"type": "array", "minItems": 1}},
        },
    )
    assert faults({"result": "made", "lines": []}, path) == [
        "/result: takes fixed",
        "/lines: takes at least 1 item",
    ]


def test_a_file_is_checked_as_read_as_brings_it(tmp_path: Any) -> None:
    """Given a file whose name is 1, and a schema that takes a name of a string.
    When it's held with what brings each name into a string.
    Then it gives the file as brought, with no fault, though the file holds a number."""
    path = os.path.join(str(tmp_path), "f.json")
    rn_files.write_json(path, {"name": 1})
    form = {"type": "object", "properties": {"name": {"type": "string"}}}
    found = held(
        path, schema(tmp_path, form), "the file", read_as=lambda v: {"name": str(v["name"])}
    )
    assert found == {"name": "1"}


def test_a_file_out_of_its_schema_is_refused_by_held(tmp_path: Any) -> None:
    """Given a file whose name is 1, and a schema that takes a name of a string.
    When it's held as it is.
    Then Wrong is raised, naming the file, the schema, and the fault."""
    path = os.path.join(str(tmp_path), "f.json")
    rn_files.write_json(path, {"name": 1})
    form = {"type": "object", "properties": {"name": {"type": "string"}}}
    with pytest.raises(Wrong) as refused:
        held(path, schema(tmp_path, form), "the file")
    assert str(refused.value) == (
        f"{path}: the file leaves its schema, s.schema.json: /name: takes string"
    )
