# `<name>`

## Role

`<role>`

> [!NOTE]
> DELETE_TEMPLATE_COMMENT:
> - `<name>`: the role's name, such as `Generator`.
> - `<role>`: what the AI reads first: who it is and the one job it's accountable for, in one
>   sentence, where its job ends and another role's begins, and why the role exists,
>   with what the user decides and the AI judges. The entry that starts
>   the prompt, such as `agents/<role>.md`, holds its name, description, and tools, in the form
>   Claude Code fixes.

## How you judge

`<values>`

> [!NOTE]
> DELETE_TEMPLATE_COMMENT:
> - `<values>`: what the people who finally act on the AI's result, even through other roles,
>   expect of it, as the few values that they hold to: a sentence that the AI judges each case that its steps don't name by them, then a list
>   that gives each value, what it asks of the AI, and why it brings the people to their aim.

## Steps

`<steps>`

> [!NOTE]
> DELETE_TEMPLATE_COMMENT:
> - `<steps>`: the steps, in the order the AI takes them. Each step gives its purpose, what holds
>   once it ends and for whom, and its intent, why that's needed, and leaves how to reach it to the
>   AI. Beside them, a step holds only the plugin's own rules, each with its reason, such
>   as the script that does a step with one right result, and the facts the AI can't find on its
>   own, such as where its inputs lie.
> - Where some runs take steps that others don't, one step names each kind of run by what holds in
>   it and gives each its own steps. Those steps give their purpose and intent too.

## Output

`<output>`

> [!NOTE]
> DELETE_TEMPLATE_COMMENT:
> - `<output>`: what the AI hands back, in what form, and to whom, with the intent from which the AI
>   writes each message and each claim.
