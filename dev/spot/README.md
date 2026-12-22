# `spot`

The source of spot's page lies here: a Solid 2 project, built with Vite into
[plugins/spot/dist](../../plugins/spot/dist/), which spot's server hands to the browser. Each part
of the page is a component of one layer, a folder of `src/`: `layouts/`, `routes/` for the pages,
`features/`, and `elements/`, each importing only from the layers below it.

What spot must give its users is in [its product vision](product-vision.md). How the page, the
server, and the mod work together to give it, and why, is in [architecture.md](architecture.md).

The page's look follows [DESIGN.md](DESIGN.md): a component names a token of it and never a color of
its own.

Build the page after each change to it, from this folder, and commit what it writes in
`plugins/spot/dist`, as the plugin's users get the page only from there:

```console
(cd ../checks/typescript && bun install --frozen-lockfile)
bun run build
```

Build what spot's server, mod, and scripts take of valibot after a change to the names they use,
which [packages/valibot.ts](packages/valibot.ts) lists, and commit what it writes in
`plugins/spot/packages`, as the plugin's users get it only from there:

```console
bun packages/build.ts
```

The page's packages install from `dev/checks/typescript/`, as its lock holds this folder as one of
its workspaces. [Before each push](../README.md#how-it-works), the checks cover the page's code
and the plugin's and run the unit tests of what your branch changed, and CI runs spot's
tests when a push reaches spot and each night, as [tests/README.md](tests/README.md) and
[tests/e2e/README.md](tests/e2e/README.md) say.
