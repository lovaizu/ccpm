# `spot`

The source of spot's page lies here: a Solid 2 project, built with Vite into
[plugins/spot/dist](../../plugins/spot/dist/), which spot's server hands to the browser.

What spot must give its users, with its user stories, is in
[PRODUCT.md](../../plugins/spot/PRODUCT.md). How spot gives it, with the page's layers and their
folders, and how its tests check it, is in [ARCHITECTURE.md](../../plugins/spot/ARCHITECTURE.md).

The page's look follows [DESIGN.md](DESIGN.md): a component names a token of it and never a color of
its own.

Build the page after each change to it, from this folder, and commit what it writes in
`plugins/spot/dist`, as the plugin's users get the page only from there:

```console
(cd ../checks/typescript && bun install --frozen-lockfile)
bun run build
```

Build what spot's server and mod take of valibot after a change to the names they use,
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
