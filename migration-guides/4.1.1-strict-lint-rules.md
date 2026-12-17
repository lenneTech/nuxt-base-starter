# Migration Guide: lint fails on warnings, and `console.*`, `any` and unexplained suppressions with it

A change to `.oxlintrc.json` and to the `lint` scripts. The app's code does not change.

**Why:** a measurement over 61 lenne.Tech repositories on 2026-12-12 counted about 1,500 explicit `any` in
frontend code and about 510 `eslint-disable` / `@ts-ignore` comments, 87 % of them without a reason. The
template reported `no-explicit-any` and `no-console` as warnings, `no-console` let `debug` and `info` through,
and a warning never failed `check`, so none of it was ever fixed. nuxt-extensions has linted with
`--deny-warnings` for a while.

**Now:**

| Rule or flag                         | Before                                  | Now                                                                                                       |
| ------------------------------------ | --------------------------------------- | --------------------------------------------------------------------------------------------------------- |
| `lint`, `lint:fix`, `lint-staged`    | warnings pass                           | `--deny-warnings`: every warning fails `check`, CI and the pre-commit hook                                |
| `no-console`                         | warn, allows `info`, `debug`, `trace` … | warn, allows only `warn` and `error`. `scripts/**` and the unit fixtures stay exempt                      |
| `@typescript-eslint/no-explicit-any` | warn                                    | warn, so it fails `lint` now; in tests too                                                                |
| `typescript/ban-ts-comment` (new)    | —                                       | error: no `@ts-ignore`, no `@ts-nocheck`; `@ts-expect-error` only with a reason of at least 10 characters |

A vendored core (`app/core/**`) keeps its exemptions and gets `typescript/ban-ts-comment: off`: it is linted by
nuxt-extensions' own rules, the project applies a subset of them, never more. Its `check:vendored-core` passes
with the new configuration, and a vendor-mode project generated from it lints clean (both measured 2026-12-12).

`--report-unused-disable-directives` is deliberately not part of `lint`: a disable comment nuxt-extensions
writes for a `vue` or `unicorn` rule counts as unused in a vendored `app/core/`, where those plugins do not run,
and with `--deny-warnings` that would fail every vendor-mode project (measured with a probe). Run it on demand
to find stale comments, always with `--type-aware`:
`pnpm exec oxlint --type-aware --report-unused-disable-directives app/ server/ tests/`. Without `--type-aware`
the type-aware rules (`no-floating-promises`, `unbound-method` …) do not run, every directive for one of them
reads as unused, and deleting it turns `lint` red (measured 2026-12-13).

| Project                                  | What to do                                       |
| ---------------------------------------- | ------------------------------------------------ |
| Every project generated from the starter | Steps 1 and 2, then step 3 for what `lint` finds |

## Upgrade steps (existing project)

In an `lt fullstack` monorepo, the steps happen in `projects/app/`.

### 1. `.oxlintrc.json`

In `rules`:

```jsonc
"no-console": ["warn", { "allow": ["warn", "error"] }],
"@typescript-eslint/no-explicit-any": "warn",
"typescript/ban-ts-comment": [
  "error",
  { "ts-expect-error": "allow-with-description", "ts-ignore": true, "ts-nocheck": true, "ts-check": false, "minimumDescriptionLength": 10 }
],
```

In the override for `app/core/**` (vendor mode), next to `"@typescript-eslint/no-explicit-any": "off"`:

```jsonc
"typescript/ban-ts-comment": "off",
```

Remove an override that sets `@typescript-eslint/no-explicit-any` to `off` for tests, if your project added one.

### 2. The `lint` scripts and `lint-staged` in `package.json`

```json
"lint": "oxlint --type-aware --deny-warnings app/ scripts/ server/ tests/",
"lint:fix": "oxlint --type-aware --deny-warnings --fix app/ scripts/ server/ tests/"
```

And `--deny-warnings` in every `oxlint` step of the `lint-staged` block, so the pre-commit hook rejects what CI
would reject, instead of a CI round trip later:

```json
"app/**/*.{ts,vue}": ["oxlint --type-aware --deny-warnings --fix --no-error-on-unmatched-pattern", "oxfmt"],
"tests/**/*.ts": ["oxlint --type-aware --deny-warnings --fix"],
"scripts/**/*.mjs": ["oxlint --type-aware --deny-warnings --fix", "oxfmt"]
```

### 3. Fix what `pnpm run lint` reports, at the cause

- **`console.info` / `console.debug` in app or server code:** remove the debug leftover. Output that has to
  stay goes through `console.warn` / `console.error`, or through a logger the project adds as its own
  dependency and levels per environment (`pnpm add consola`: it is in the tree through Nuxt, but pnpm does not
  let the app import it until it is declared).
- **`console.info` in E2E specs** (the starter's `auth-lifecycle.spec.ts` had 35 for its banner and progress
  lines, `auth-feature-order.spec.ts` one): route them through `tests/e2e/helpers/run-log.ts`, the one place
  with a justified suppression, and call `runLog(line)` instead. Take the file from the starter. Not
  consola there: its default level drops info under `NODE_ENV=test` or `TEST` (measured with consola 3.4.2).
- **`any`:** give it the real type, or `unknown` with a narrowing check.
- **`@ts-ignore` / `@ts-nocheck`:** fix the type error, or use `@ts-expect-error <reason>`.
- **Stale disable comments** (optional, found with the on-demand command above): delete them. The starter had
  one, an `// eslint-disable-next-line no-var` before `var __realFetch` in `tests/unit/setup.ts`. oxlint also
  reports a comment in script code for a rule it does not run (an ESLint-only plugin; measured in
  ng-base-starter): delete it only if no other linter of the project runs that rule. A
  `<!-- eslint-disable … -->` in a `.vue` template is not reported.

## Check it

```bash
pnpm run lint     # exits 0
pnpm run check
```
