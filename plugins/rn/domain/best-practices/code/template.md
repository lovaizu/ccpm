# Code

## Manifest

`<manifest>`

> [!NOTE]
> DELETE_TEMPLATE_COMMENT:
> - `<manifest>`: what the maintainer needs to set the code up on a fresh machine and run its tests:
>   everything the code needs to run, with the versions it runs on, and how to run the tests.

## Interface

`<interface>`

> [!NOTE]
> DELETE_TEMPLATE_COMMENT:
> - `<interface>`: each name a module offers to others, with the types it takes and gives, and a
>   unit or a base in the name where no type says it, such as `widthPx` or `lineFrom1`.

## Body

`<body>`

> [!NOTE]
> DELETE_TEMPLATE_COMMENT:
> - `<body>`: the code under each interface that gives the behavior.

## Tests

`<tests>`

> [!NOTE]
> DELETE_TEMPLATE_COMMENT:
> - `<tests>`: one test for each thing that a caller expects. Each has a name that says the behavior
>   it checks, and shows the situation, the action, and what must be so as its Given, When, and
>   Then, where the language's tests keep them.
