# `spot`

The source of spot's page lies here: a Solid 2 project, built with Vite into
[plugins/spot/dist](../../plugins/spot/dist/), which spot's server hands to the browser. Each part
of the page is a component of one layer, a folder of `src/`: `layouts/`, `routes/` for the pages,
`features/`, and `elements/`, each importing only from the layers below it. `state/` holds what the
page knows, `api/` how it talks to the server, and `i18n/` the page's words in each language, the
Japanese ones held to the English ones' keys by their type.

[architecture.md](architecture.md) shows how the page, the server, and the mod work together, and
why.

The page's look follows [DESIGN.md](DESIGN.md): its tokens lie in `src/App.css`, and each part
built from them is an Element of `src/elements/`, so a component names a token and never a color of
its own.

Build the page after each change to it, from this folder, and commit what it writes in
`plugins/spot/dist`:

```console
(cd ../checks/typescript && bun install --frozen-lockfile)
bun run build
```

`bun install` sets up the page's packages from `dev/checks/typescript/bun.lock`, which holds this
folder as one of its workspaces.
[The checks on every push](../README.md#the-checks-on-every-push) check the page's code and the
plugin's, by the settings in `dev/checks/typescript/`, and run spot's unit tests, as
[tests/README.md](tests/README.md) says, and its E2E test, as
[tests/e2e/README.md](tests/e2e/README.md) says.
