# `<Product>` architecture

## User stories

- `S<n>`: `<role>` wants `<want>`.

> [!NOTE]
> DELETE_TEMPLATE_COMMENT:
> - `<role>`: a role of the product's users, by the name they have, or the product's developer or
>   operator for a need of development or operation.
> - `<want>`: a value that the story brings its role on its own, such as the deliverable they're
>   after, or a pause and a pick-up, in the role's words and without the product's means.
> - The stories together cover each objective of the users and each promise that the product makes
>   them.

## Solution strategy

### Principles

`<idea>`.

- `P<n>`: `<value>`
  - `P<n>.<m>`: `<decision>`.

> [!NOTE]
> DELETE_TEMPLATE_COMMENT:
> - `<idea>`: the one idea by which the product delivers what it promises its users, from the one
>   way by which it brings them to their objectives, in one sentence.
> - `<value>`: what the principle values, in a few words.
> - `<decision>`: one decision that carries out the principle, in one sentence, with no name that a
>   later section decides, such as a component, a data, a tool, or a count.

### Concept model

![The product's concepts](images/template-concept-model.svg)

- `<Concept>`\
  `<purpose>`.

Strategies:

- `<strategy>`. [`<tag>`]\
  Intent: `<intent>`.\
  Over: `<option>`, as `<evidence>`.

> [!NOTE]
> DELETE_TEMPLATE_COMMENT:
> - The figures: the deliverable's own in images/, as many as it takes for its reader to take in
>   each at once, the product named in each one's alt text. They draw the concepts as a concept
>   model in class diagrams of the Unified Modeling Language. Each data is a class by its name
>   alone. Each relation between two data has its name, and how many of each it joins at both ends.
> - `<Concept>`, `<purpose>`: each concept by its name, and what it's for, in one or two sentences, with
>   no role's name.
> - `<strategy>`, `<tag>`, `<intent>`: each decision of the view, in one sentence, a decision that
>   the implementation spells out item by item stated as its policy; the story or principle item
>   that it carries out, such as P1.1; and its purpose alone, in one sentence. An intent names no
>   means and no key result's ID. Leave out Strategies where the view takes no decision.
> - `<option>`, `<evidence>`: for a decision whose options were compared, each option not chosen,
>   and the evidence that decided against it, such as a requirement it misses or a measure, never
>   that the chosen one is widely used. Leave out `Over:` where no options were compared.

### Components

![The product's components](images/template-components.svg)

- `<component>` (`<type>`)\
  `<role>`.

Strategies:

- `<strategy>`. [`<tag>`]\
  Intent: `<intent>`.\
  Over: `<option>`, as `<evidence>`.

> [!NOTE]
> DELETE_TEMPLATE_COMMENT:
> - The figures: the deliverable's own in images/, as many as it takes for its reader to take in
>   each at once, the product named in each one's alt text. They draw the roles and how they act on
>   one another and on the data, with no implementation's name. Each box holds its name and its
>   type. Each arrow says what one does to another, with the data it hands on, named as in Concept
>   model. A legend on each explains every symbol it shows.
> - `<component>`, `<type>`, `<role>`: each component, by its name in the figures; its type, such as
>   prompt or script; and its expected role, what it answers for, not its tasks, in one sentence.
> - `<strategy>`, `<tag>`, `<intent>`, `<option>`, `<evidence>`: as in Concept model.

### Sequences

#### `S<n>`: `<path>`

```mermaid
sequenceDiagram
  actor U as #lt;role#gt;
  participant A as #lt;component#gt;
  U->>A: #lt;action#gt; (#lt;Data#gt;) [#lt;tag#gt;]
```

Strategies:

- `<strategy>`. [`<tag>`]\
  Intent: `<intent>`.\
  Over: `<option>`, as `<evidence>`.

> [!NOTE]
> DELETE_TEMPLATE_COMMENT:
> - One section for each user story, its sequence in as many figures as it takes for its reader to
>   take in each at once.
> - `<path>`: what the story does, in a few words.
> - `U`, `A`: a short ID for each one that takes part, used in the messages.
> - `<role>`, `<component>`: the role of the story, and each component and data it reaches, as Concept
>   model and Components name them.
> - `<action>`, `<Data>`, `<tag>`: one action on each arrow; the data it hands on, in parentheses;
>   and the story or principle item that it carries out, in brackets, on each arrow and each branch
>   condition.
> - `<strategy>`, `<tag>`, `<intent>`, `<option>`, `<evidence>`: as in Concept model.

### Deployment

![The product's deployment](images/template-deployment.svg)

`<start>`.

Strategies:

- `<strategy>`. [`<tag>`]\
  Intent: `<intent>`.\
  Over: `<option>`, as `<evidence>`.

> [!NOTE]
> DELETE_TEMPLATE_COMMENT:
> - The figures: the deliverable's own in images/, as many as it takes for its reader to take in
>   each at once, the product named in each one's alt text. They hold each environment the product
>   runs in, such as the user's computer or CI, what runs in it, each store of data, and each
>   service outside the product. They show no process or other unit of the implementation.
> - `<start>`: how the product starts, in one sentence.
> - `<strategy>`, `<tag>`, `<intent>`, `<option>`, `<evidence>`: as in Concept model.

### Directory structure

```text
<path>  <holds>
```

Strategies:

- `<strategy>`. [`<tag>`]\
  Intent: `<intent>`.\
  Over: `<option>`, as `<evidence>`.

> [!NOTE]
> DELETE_TEMPLATE_COMMENT:
> - `<path>`, `<holds>`: each folder, by its real name, nested as on disk, with only the files that
>   a developer looks for first; and beside each top folder, its purpose, such as what Claude Code
>   installs for the user.
> - `<strategy>`, `<tag>`, `<intent>`, `<option>`, `<evidence>`: as in Concept model.

## Test strategy

| Check | Test target | Kind | When | Exit criteria or measure |
|---|---|---|---|---|
| `<check>` | `<target>` | `<kind>` | `<when>` | `<criterion or measure>` |

> [!NOTE]
> DELETE_TEMPLATE_COMMENT:
> - `<check>`, `<target>`: each check of [the test strategy guide](test-strategy-guide.md) to pick
>   always, and each other whose condition the product meets, in its order, with its test target as
>   the guide gives it. A check left out has no row.
> - `<kind>`: `Quality` or `Benchmark`, as the guide gives it.
> - `<when>`: `During the work`, `At stages`, or `Apart from the work`, as the guide's rule of
>   timing gives it, with why where the row changes it.
> - `<criterion or measure>`: for a quality, what passes, as a number where it's one, as the guide
>   recommends unless the row says why not, or the policy that sets it where a check's
>   configuration holds the number; for a benchmark, what it measures. No tool and no means.
