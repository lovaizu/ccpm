# Code

## Manifest

`<manifest>`

> [!NOTE]
> DELETE_TEMPLATE_COMMENT:
> - `<manifest>`: what the maintainer needs to set the code up on a fresh machine and run its tests:
>   everything the code needs to run, with the versions it runs on, and how to run the tests.

## Module opening

`<module-opening>`

> [!NOTE]
> DELETE_TEMPLATE_COMMENT:
> - `<module-opening>`: for each module, one sentence on what this module alone decides, at the
>   place the maintainer meets first when they open the module.

## Interface

`<interface>`

> [!NOTE]
> DELETE_TEMPLATE_COMMENT:
> - `<interface>`: each name a module offers to others, with the types it takes and gives, and a
>   doc comment only for the purpose, the intent, the reason for a choice, a policy, or a unit or a
>   base, such as pixels or counted from 1, that the name can't carry as `widthPx` or `lineFrom1`
>   does, never a behavior, such as what the name gives, refuses, or changes elsewhere.

## Body

`<body>`

> [!NOTE]
> DELETE_TEMPLATE_COMMENT:
> - `<body>`: the code under each interface that gives the behavior.

## Tests

`<tests>`

> [!NOTE]
> DELETE_TEMPLATE_COMMENT:
> - `<tests>`: tests of the specification's cases, one test for each case, so the maintainer can
>   tell which test checks which case and which code. Each test has a name that says the behavior it
>   checks, names the case one level up that it supports where the agreed testing names
>   traceability, and shows the situation, the action, and what must be so.
