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

## Values

`<values>`

> [!NOTE]
> DELETE_TEMPLATE_COMMENT:
> - `<values>`: only where the AI decides forks in someone's place with no best practice for its
>   own work, the values that person showed: a sentence that names them as that person's, by which
>   the AI judges each fork, then a list that gives each value, what it asks of the AI, and why.
>   Every other prompt deletes this section.

## Steps

`<steps>`

> [!NOTE]
> DELETE_TEMPLATE_COMMENT:
> - `<steps>`: the steps, each after the steps whose results it uses, and where steps use none of
>   each other's results, words that have them run at the same time. Each step gives its purpose,
>   what holds once it ends and for whom, and its intent, why that's needed, and leaves how to reach
>   it to the AI. Beside them, a step holds only the plugin's own rules, each with its reason, such
>   as the script that does a step with one right result, and the facts the AI can't find on its
>   own, such as where its inputs lie.
> - Where some runs take steps that others don't, one step names each kind of run by what holds in
>   it and gives each its own steps. Those steps give their purpose and intent too.

## Output

`<output>`

> [!NOTE]
> DELETE_TEMPLATE_COMMENT:
> - `<output>`: what the AI hands back, in what form, to whom, and what they do with it, with the
>   intent from which the AI writes each message and each claim.
