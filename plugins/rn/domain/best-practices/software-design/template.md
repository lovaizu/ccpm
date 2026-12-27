# Software design

The design stands in the code itself. Each section names what the code holds, not a document about
it.

## Modules

`<modules>`

> [!NOTE]
> DELETE_TEMPLATE_COMMENT:
> - `<modules>`: the files, types, and functions of the product's code, one decision to a module,
>   each named for it. When the design is new, fill it with the files and names that the interfaces
>   need. When code already stands, fill it with the moves that gather a split decision and leave
>   behavior unchanged.

## State

`<state>`

> [!NOTE]
> DELETE_TEMPLATE_COMMENT:
> - `<state>`: each value that the product must keep. For each one, name the only module that
>   writes and reads it, and give its stored form as a type or a schema. Optional: only where the
>   product keeps a value.

## Packages

`<packages>`

> [!NOTE]
> DELETE_TEMPLATE_COMMENT:
> - `<packages>`: the folders, named from what the product does, and the rule of an import-checking
>   tool that holds the direction of their dependencies, in that tool's setting. Optional: only
>   where the code has more than one package.

## Interfaces

`<interfaces>`

> [!NOTE]
> DELETE_TEMPLATE_COMMENT:
> - `<interfaces>`: the typed interfaces to what's outside the product, and to each part that has a
>   second form, in the language's own construct, such as a protocol. A body not written yet fails
>   when called.

## Tests

`<tests>`

> [!NOTE]
> DELETE_TEMPLATE_COMMENT:
> - `<tests>`: the test files, each test stating its Given, When, and Then, the doubles at the
>   outside interfaces, and the command that runs them.
