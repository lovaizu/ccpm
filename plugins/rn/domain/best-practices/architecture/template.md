# `<Product>` architecture strategy

The user stories that these choices bring about are in `<where>`.

> [!NOTE]
> DELETE_TEMPLATE_COMMENT:
> - The file is ARCHITECTURE.md in the product's own folder. A repository that already keeps it
>   elsewhere keeps it there.
> - `<where>`: the file or page that holds the user stories, as a link with its name as the text.
>   Optional: left out where the stories are written nowhere that a link reaches.

## Solution strategy

### Core strategy

- `<Choice>`, so that `<aim>`.

> [!NOTE]
> DELETE_TEMPLATE_COMMENT:
> - `<Choice>`, `<aim>`: a choice of how the whole product is built to bring the user stories
>   about, and what it's for, in one line, such as `We take the onion architecture, so that a
>   change of the host leaves the domain as it is`. A choice that belongs to a later section stands
>   there, in the same form.

### Concept model

- `<Choice>`, so that `<aim>`.

![The product's terms](images/template-concept-model.svg)

- `<Term>`: `<meaning>`.

> [!NOTE]
> DELETE_TEMPLATE_COMMENT:
> - `<Choice>`, `<aim>`: as in Core strategy, for a choice about the terms. Optional.
> - The figure: the deliverable's own in images/, the product named in its alt text. It draws the
>   terms and names each relation between two of them. Where its reader can't take it in at once, split
>   it.
> - `<Term>`, `<meaning>`: each term, and what it is, in one sentence.

### Components

- `<Choice>`, so that `<aim>`.

![The product's components](images/template-components.svg)

- `<Component>` (`<type>`): `<role>`.

`<Tool>` checks the direction of the dependencies between the layers.

| State | Held by | For how long | Why it's held |
|---|---|---|---|
| `<state>` | `<component>` | `<span>` | `<why>` |

> [!NOTE]
> DELETE_TEMPLATE_COMMENT:
> - `<Choice>`, `<aim>`: as in Core strategy, for a choice about the components. Optional.
> - The figure: the deliverable's own in images/, the product named in its alt text, with the
>   layers, the components in each, what lies outside the product, and an arrow for each dependency
>   allowed. Where its reader can't take it in at once, split it.
> - `<Component>`, `<type>`, `<role>`: each component, by its name in the figure; its type, such as
>   script; and what it answers for toward the user stories, in one sentence.
> - `<Tool>`: the tool that fails on a dependency against the direction.
> - `<state>`, `<component>`, `<span>`, `<why>`: each kind of state that developers of other parts would
>   otherwise read or keep again in their own, such as `the user's settings`; the one component that
>   holds it; how long it's held, such as one request; and why it's held, such as a call to a slow
>   service that would otherwise repeat. Leave out the table where the product has none.

### Flows

- `<Choice>`, so that `<aim>`.

#### `<Interaction>`

```mermaid
sequenceDiagram
  actor U as #lt;role#gt;
  participant A as #lt;component#gt;
  participant B as #lt;component#gt;
  U->>A: #lt;what's handed on#gt;
  A->>B: #lt;what's handed on#gt;
  B->>A: #lt;what's handed on#gt;
```

> [!NOTE]
> DELETE_TEMPLATE_COMMENT:
> - `<Choice>`, `<aim>`: as in Core strategy, for a choice about the flows. Optional.
> - One heading and one figure for each interaction between the components' roles, not for each
>   user story.
> - `<Interaction>`: what the roles do together, in a few words.
> - `U`, `A`, `B`: a short ID for each one that takes part, used in the messages.
> - `<role>`, `<component>`: the role of a user story, and each component as Components names it.
> - `<what's handed on>`: what the giver hands to the taker, by its term in Concept model, with no
>   branch, no failure, and no step inside a component.

### Deployment

- `<Choice>`, so that `<aim>`.

![The product's deployment](images/template-deployment.svg)

`<Start>`.

> [!NOTE]
> DELETE_TEMPLATE_COMMENT:
> - `<Choice>`, `<aim>`: as in Core strategy, for a choice about where the product runs. Optional.
> - The figure: the deliverable's own in images/, the product named in its alt text, with each
>   environment the product runs in, such as the user's computer or CI, what runs in it, each store
>   of data, and each service outside the product. Where its reader can't take it in at once, split
>   it.
> - `<Start>`: how the product starts, in one sentence.

### Directory structure

- `<Choice>`, so that `<aim>`.

```text
<folder>/  <holds>
```

> [!NOTE]
> DELETE_TEMPLATE_COMMENT:
> - `<Choice>`, `<aim>`: as in Core strategy, for a choice about the folders. Optional.
> - `<folder>`, `<holds>`: each folder by its real name, nested as on disk, down to the one that
>   holds a component, and beside it that component or the folder's purpose. No single files.

## Test strategy

| Check | Test target | Kind | When | Exit criteria or measure |
|---|---|---|---|---|
| `<check>` | `<target>` | `<kind>` | `<when>` | `<criterion or measure>` |

To run these checks, see `<commands>`.

> [!NOTE]
> DELETE_TEMPLATE_COMMENT:
> - `<check>`, `<target>`: each check of [the test strategy guide](test-strategy-guide.md) to pick
>   always, and each other whose condition the product meets in bringing its user stories about, in
>   its order, with its test target as the guide gives it. A check left out has no row.
> - `<kind>`: `Quality` or `Benchmark`, as the guide gives it.
> - `<when>`: `During the work`, `At stages`, or `Apart from the work`, as the guide's rule of
>   timing gives it, with why where the row changes it.
> - `<criterion or measure>`: for a quality, what passes, as the guide recommends unless the row
>   says why not, or the policy that sets it where a check's configuration holds the number; for a
>   benchmark, what it measures. No tool and no means. A check that doesn't run yet says so here.
> - `<commands>`: the file that holds their commands, as a link with its name as the text.
