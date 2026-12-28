# Software design

> [!NOTE]
> DELETE_TEMPLATE_COMMENT:
> - The design is the code's own files and settings, not a document beside them, so each section
>   says where it lies there. Where another developer is to make the change, whoever asked for the
>   design is told what no file can hold yet, such as what changes in a body that stands.

## Modules

`<modules>`

> [!NOTE]
> DELETE_TEMPLATE_COMMENT:
> - `<modules>`: the files and folders of the code, each file named after the one decision that it
>   hides, and each folder holding what one kind of change reaches.

## Interfaces

`<interfaces>`

> [!NOTE]
> DELETE_TEMPLATE_COMMENT:
> - `<interfaces>`: in each module, the names that other modules call, with the types they take
>   and give. Until a body is written, its call fails with an error that names it. Where a part is
>   instructions that a model carries out, the description of when to use it and the form of what
>   it takes and gives.

## Dependencies

`<dependencies>`

> [!NOTE]
> DELETE_TEMPLATE_COMMENT:
> - `<dependencies>`: the setting of the tool that fails on a dependency against the direction or
>   in a circle, where the tool reads it, and the check that runs it.

## State

`<state>`

> [!NOTE]
> DELETE_TEMPLATE_COMMENT:
> - `<state>`: a table with the columns State, Held by, For how long, and Why, one row for each
>   state that outlives a call, in the place where the product records the choices that hold for
>   all its code, or, where it has none, in one file at the top of the code. Optional: only where
>   the code keeps state.

## Extension points

`<extension-points>`

> [!NOTE]
> DELETE_TEMPLATE_COMMENT:
> - `<extension-points>`: for each kind that the product gets more of, the interface that each one
>   fills and the one list that names them. Optional: only where such a kind stands or is asked
>   for.

## Tests

`<tests>`

> [!NOTE]
> DELETE_TEMPLATE_COMMENT:
> - `<tests>`: the test files laid out as the modules lie, the one place of each shared fixture
>   and double, the tests that hold a double to the real thing, and the command that runs the fast
>   tests apart.
