# `spot`

The source of spot's page lies here: a Solid 2 project, built with Vite into
[plugins/spot/dist](../../plugins/spot/dist/), which spot's server hands to the browser. Each part
of the page is a component of one layer, a folder of `src/`: `layouts/`, `routes/` for the pages,
`features/`, and `elements/`, each importing only from the layers below it. `state/` holds what the
page knows, and `api/` how it talks to the server.

Build the page after each change to it, from this folder, and commit what it writes in
`plugins/spot/dist`:

```console
bun install --frozen-lockfile
bun run build
```

`bun install` sets up the page's packages from the `bun.lock` at the top of the repository, which
holds this folder as one of its workspaces.
[The checks on every push](../README.md#the-checks-on-every-push) check the page's code and the
plugin's, by the settings at the top of the repository.
