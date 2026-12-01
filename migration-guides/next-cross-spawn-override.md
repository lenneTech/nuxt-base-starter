# Migration Guide: next — cross-spawn 7.1.2 against GHSA-ghv9-86vm-4v8m

A change to `pnpm-workspace.yaml` and the lockfile. The app's code does not change.

**Since 2026-12-01, `pnpm audit` reports a critical advisory in every project generated from the starter.**
[GHSA-ghv9-86vm-4v8m](https://github.com/advisories/GHSA-ghv9-86vm-4v8m) (published 2026-12-01, critical):
on Windows, `cross-spawn` below 7.1.0 lets a crafted argument to a batch file that forwards its arguments
break out of its quotes and run commands. The template's tree pulls `cross-spawn` 7.0.6 through
`@hey-api/openapi-ts` > `@hey-api/shared` 0.5.0, the newest release, which pins it exactly, so no update of
`@hey-api/*` fixes it. A project generated from 4.0.8 also has 7.0.6 under `cross-env` and under `execa`
(through `@nuxt/test-utils`). `check` runs `pnpm audit`, so it is red until this is done, and so is an
`lt fullstack` monorepo's blocking `audit` job.

**Now the template overrides cross-spawn on the pinned path only:**
`'@hey-api/shared>cross-spawn@<7.1.0': 7.1.2`. 7.1.2 has the same major and the same exports as 7.0.6 (a
function with `spawn` and `sync`; `@hey-api/shared` imports `sync` only), measured on both versions, and it
was published on 2026-11-29, past pnpm's release-age gate.

| Project                                      | What to do                                                    |
| -------------------------------------------- | ------------------------------------------------------------- |
| Generated from the starter (any version)     | Steps 1 to 3                                                  |
| `lt fullstack` monorepo                      | Steps 1 to 3 in the repository root, where the overrides live |
| `pnpm audit` reports no cross-spawn advisory | Nothing                                                       |

## Upgrade steps (existing project)

### 1. The override

In the project's `pnpm-workspace.yaml` (in an `lt fullstack` monorepo: the root one), add the entry to
`overrides:`, with its comment directly above it, so that the lt CLI keeps the two together:

```yaml
overrides:
  # cross-spawn <7.1.0 (GHSA-ghv9-86vm-4v8m, critical, first patched 7.1.0), via @hey-api/openapi-ts >
  # @hey-api/shared, which pins cross-spawn exactly at 7.0.6. Drop once @hey-api/shared requests
  # >=7.1.0 itself; `check-overrides.mjs` reports the entry as inert then.
  '@hey-api/shared>cross-spawn@<7.1.0': 7.1.2
```

### 2. Lift the other consumers

The override alone leaves `cross-env` and `execa` on 7.0.6 in an existing lockfile (measured on the 4.0.8
template: still 1 critical after step 1). Their ranges allow 7.1.2, so an update moves them:

```bash
pnpm install
pnpm update cross-spawn --depth Infinity
```

`package.json` does not change; the lockfile then has only `cross-spawn@7.1.2`.

### 3. Check it

```bash
pnpm audit   # No known vulnerabilities found
pnpm run check
```

Measured on the 4.0.8 template manifests with pnpm 11.29.0: "No known vulnerabilities found" after
steps 1 and 2.
