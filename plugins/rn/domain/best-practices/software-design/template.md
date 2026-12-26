# Skeleton

## Module opening

`<module-opening>`

> [!NOTE]
> DELETE_TEMPLATE_COMMENT:
> - `<module-opening>`: for each module, one sentence on the one decision that this module alone
>   hides, at the place the developer meets first when they open the module, such as its docstring.
>   Where it holds state that other modules need, the sentence says for how long, such as `Each
>   customer's credit limit, held for one request.`

## Dependency rule

`<dependency-rule>`

> [!NOTE]
> DELETE_TEMPLATE_COMMENT:
> - `<dependency-rule>`: the setting of the tool that the architecture names, with each layer by its
>   folders and each dependency that fails, where the tool reads it. Optional: only where the
>   architecture names a tool.

## Interface

`<interface>`

> [!NOTE]
> DELETE_TEMPLATE_COMMENT:
> - `<interface>`: for each handoff that reaches the module, whether the architecture draws it or
>   leaves it to the components' roles to tell, one name with the types it takes and gives, a doc
>   comment only for the purpose, the intent, the reason for a choice, a policy, or a unit or a
>   base, such as pixels or counted from 1, that the name can't carry as `widthPx` or `lineFrom1`
>   does, and a body that fails when called.

## Prompt

`<prompt>`

> [!NOTE]
> DELETE_TEMPLATE_COMMENT:
> - `<prompt>`: for each part that holds a prompt, its file with a description of when to use the
>   prompt and what it gives, and the form of what it takes and gives, such as a JSON Schema, with
>   no steps. Optional: only where a part holds a prompt.

## Gaps

`<gaps>`

> [!NOTE]
> DELETE_TEMPLATE_COMMENT:
> - `<gaps>`: a list, one gap a line, each naming the user story, the component, or the handoff of
>   the architecture that it bears on and what the developers can't build because of it, such as
>   `orders, payments: both answer for refunds, so no one module can hold when one is allowed`. It
>   goes to whoever decided the architecture, and holds only the gaps that the architecture doesn't
>   yet mend.
