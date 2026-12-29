# nuxt-base-starter

## Project Overview

Starter template for Nuxt 4 applications using the lenne.tech stack. Used by `lt fullstack init` to scaffold new frontend projects.

## Framework Mode (npm vs. vendor) — read first

This project consumes `@lenne.tech/nuxt-extensions` in one of two modes. Detect it:

- **vendor mode** if `app/core/VENDOR.md` exists → the module is vendored into
  `app/core/` as first-class project code (no npm dependency). Read framework code from
  `app/core/`, not `node_modules/`.
- **npm mode** otherwise → the framework is the `@lenne.tech/nuxt-extensions` dependency.

| Action                                          | vendor mode                                                                                                                                    | npm mode                                   |
| ----------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------ |
| Update framework                                | `/lt-dev:frontend:update-nuxt-extensions-core` (also raises npm packages to at least the upstream baseline via `/lt-dev:maintenance:maintain`) | `pnpm update @lenne.tech/nuxt-extensions`  |
| Contribute a generally-useful core fix upstream | `/lt-dev:frontend:contribute-nuxt-extensions-core`                                                                                             | open a PR on `@lenne.tech/nuxt-extensions` |

In vendor mode, `app/core/` mirrors upstream — edit it **only** for changes useful to
every consumer. Project-specific code stays outside `app/core/`. Full details in the
"Framework: @lenne.tech/nuxt-extensions" section below and in `app/core/VENDOR.md`.

**`config.public.*` reads as `unknown`?** Only in vendor-mode projects generated
before the fix. Check yours — this works whatever CLI version made it:

```bash
grep -rn "declare module '@nuxt/schema'" app/core/     # a match means you are affected
```

**Repair:** delete the two `declare module '…/schema'` blocks from
`app/core/runtime/types/module.ts`. Nothing is lost — `ltExtensions` reaches the
consumer through the module's runtime-config defaults, which Nuxt writes into the
generated types either way (verified: `ltExtensions.auth.enabled` stays `boolean`).
New conversions strip them automatically and leave a note in their place. **Re-check
after every core update** — the updater copies upstream files verbatim and would bring
them back. Full write-up: `migration-guides/2.19.0-vendor-config-public-unknown.md`.

**Independently of all that, prefer an `unknown` parameter at a `config.public.*`
boundary over `as string` at the call site.** That advice was always right for a second,
unrelated reason: Nitro applies `NUXT_PUBLIC_*` through `destr()`, so `NUXT_PUBLIC_X=42`
really does arrive as a number — in **both** modes. `app/utils/app-origin.ts` and
`server/utils/build-commit.ts` model the pattern.

## Tech Stack

- **Framework:** Nuxt 4.x with TypeScript 6.0.x
- **UI:** NuxtUI 4.x + TailwindCSS 4.x
- **Auth:** Better Auth (email/password, 2FA by authenticator app or e-mail code, passkeys/WebAuthn, social providers / SSO)
- **Forms:** Valibot validation
- **API:** @hey-api/client-fetch with generated types (`types.gen.ts`, `sdk.gen.ts`)
- **State:** Pinia + VueUse + `useState()` for SSR-safe state
- **Testing:** Playwright E2E + Vitest

## Structure

```
app/                  # Application code (srcDir)
├── api-client/       # Generated types & SDK (types.gen.ts, sdk.gen.ts)
├── components/       # Auto-imported Vue components
├── composables/      # Auto-imported composables (use*.ts)
├── interfaces/       # Frontend-only TypeScript interfaces
├── layouts/          # Layout components
├── lib/              # Utility libraries (auth-client setup)
├── pages/            # File-based routing
└── utils/            # Auto-imported utilities
server/
├── api/              # Nitro server routes
├── plugins/          # Nitro runtime plugins (response headers, hooks)
├── routes/           # Files served at the root: /llms.txt, /.well-known/ard.json
└── utils/            # Auto-imported server-side utilities
tests/                # Playwright E2E + Vitest unit tests
nuxt.config.ts        # Nuxt configuration
```

Generated directories (all gitignored, all removed by `pnpm run clean`):

```
.nuxt/         # Build dir for `nuxt dev` and the IDE — refresh with `pnpm run prepare:ide`
.nuxt-check/   # Isolated build dir for the check chain (NUXT_BUILD_DIR)
.nuxt-test/    # Build dir for the `lt dev test` stack — written by the lt CLI, not by this repo
.output/       # Nitro output of `pnpm run build`
.output-test/  # Nitro output for `lt dev test` — written by the lt CLI (NITRO_OUTPUT_DIR)
```

Why `check` gets its own build dir: `nuxt dev`, `nuxt prepare` and `nuxt build` all
write their generated `tsconfig.json` into the build dir. With one shared `.nuxt/`, a
parked dev server rewrites that file while the check chain's type-check reads it, and
the run fails with TS2307 on every `~`/`#` alias — on code that is fine. The split
lets `check` and `dev` run in parallel. `tests/unit/nuxt-builddir-isolation.test.ts`
keeps the wiring honest.

`.nuxt-test/` and `.output-test/` are written by the **lt CLI** (a different repo),
never by anything here — a grep inside this template finds only ignore/clean entries,
which reads like dead configuration. It is not: deleting it breaks `lt dev test`.

## Development

```bash
pnpm dev              # Start dev server (port 3001)
pnpm run generate-types  # Generate API types (API must be running — see below)
pnpm test             # Run Playwright E2E tests
pnpm run build        # Build for production
pnpm run check        # Full quality check (audit + format + lint + types + test + build)
pnpm run typecheck    # Types of the APP sources (app/ + server/) — nuxt typecheck / vue-tsc
pnpm run typecheck:tests  # Types of the TEST suites (tests/) — vue-tsc
pnpm run prepare:ide  # Refresh the IDE's .nuxt/ types
pnpm run clean        # Remove every generated build/output dir
```

### `generate-types` never guesses an API URL (DEV-2802)

`pnpm run generate-types` runs through [`scripts/generate-types.mjs`](scripts/generate-types.mjs),
which resolves the API URL before `openapi-ts` is started:

1. an explicit `NUXT_API_URL` wins (CI, Docker, an active `lt dev up` shell),
2. otherwise `<repo-root>/.lt-dev/.env` is loaded — the same bridge `lt dev init`
   injects into `playwright.config.ts` — so the documented call works under
   `lt dev up` **without** extra env,
3. otherwise the run **fails** with an actionable message. There is deliberately
   no default.

It additionally **refuses** a URL that belongs to a _different_ `lt dev` project
(`api.<other-slug>.localhost`) and warns when a registered project is generated
from some other host.

**Why the wrapper is a wrapper.** Under `lt dev up` the API is served over HTTPS
by Caddy's local CA, which Node only trusts via `NODE_EXTRA_CA_CERTS` — read at
process **startup**. Setting it from inside `openapi-ts.config.ts` is too late
(`UNABLE_TO_GET_ISSUER_CERT_LOCALLY`), so the values from `.lt-dev/.env` are
handed to a child process. `openapi-ts.config.ts` keeps a hard guard for direct
`openapi-ts` calls.

The old config fell back to a fixed `127.0.0.1:3000`. On a machine running
several lt projects in parallel that port belongs to _whichever_ project holds
it — the generator wrote `types.gen.ts` / `sdk.gen.ts` from a foreign contract,
printed a green checkmark and exited 0 (observed in lt-crm: `vuk-tools` answered
on :3000). Pinned by
[`tests/unit/generate-types-api-url.test.ts`](tests/unit/generate-types-api-url.test.ts).

### Two traps when raising Nuxt past 4.4.8 (measured in lt-crm, DEV-2802)

The August 2026 advisory wave forces `nuxt >= 4.5.1`. Two things cost real
debugging time there; both are reproducible, so do not re-derive them:

- **Take 4.5.1, not 4.5.2.** Under 4.5.2 `nuxt prepare` dies with a Node
  ESM/CJS interop assert (`loadCJSModuleWithModuleLoad`) while loading
  `@nuxtjs/i18n`'s `dist/module.mjs` — with 10.4.1 **and** with 10.6.0.
  Isolated by keeping the dependency overrides and rolling only Nuxt back,
  which goes green, so the trigger is Nuxt itself.
- **The bump breaks the type gate, and the cause is not in your code.**
  `@nuxt/test-utils/module` is registered in `modules`, so its types are part
  of the APP typecheck program — and from 4.5.1 on, happy-dom's DOM types
  shadow the real ones. A `ref<HTMLElement | null>` then stops satisfying
  `ResizeObserver.observe(target: Element)`. Do not cast at the call site; lift
  `@nuxt/test-utils` to 4.1.0 and `happy-dom` to 20.11.2, which restores it.

### Why the type gate has two halves

`nuxt build` only **transpiles** — it never resolves a type identifier. An import
pointing at a type that does not exist therefore survives lint, build, tests and
CI alike. That is not hypothetical: a consumer project accumulated 48 such errors
unseen before anything looked (lt-crm DEV-2726).

- **`typecheck`** covers `app/` + `server/` and runs on `vue-tsc` — plain `tsc`
  cannot resolve the `.vue` SFCs this half is made of.
- **`typecheck:tests`** covers `tests/` and runs on `vue-tsc` too, because specs
  may mount `.vue` components (`tests/unit/components/tus-file-upload.test.ts`).
  The server tsconfig half of the script stays on plain `tsc`.

Both are wired into `check:raw` / `check:fix` / `check:naf` **and** into the CI
`typecheck` job. That second half is the one that matters: a gate reachable only
through `pnpm run check` never runs in a merge request, because no CI job calls
`check`. Both pin `NUXT_BUILD_DIR=.nuxt-check` so they cannot collide with a
parked `nuxt dev`; `tests/unit/nuxt-builddir-isolation.test.ts` enforces that.

### `config.public.*` types as `unknown` (vendor mode, before the fix)

The cause is **not** a missing schema block, as this file claimed until 2026-08-22:
`.nuxt/types/runtime-config.d.ts` is generated byte-identically in both modes,
`siteUrl: string` included — measured by converting the template and `diff`-ing the two
builds. The real fault is a cycle.

`app/core/runtime/types/module.ts` augments `PublicRuntimeConfig` under **both**
`nuxt/schema` and `@nuxt/schema`. The former re-exports the latter, so that is one
interface decorated twice — harmless while the file sits in `node_modules` and never
enters the program, fatal once vendoring makes it project source that `include` picks up
unconditionally. It then closes a loop with Nuxt's own generated
`interface PublicRuntimeConfig extends UserPublicRuntimeConfig`, and TypeScript reports
`TS2310: Type 'PublicRuntimeConfig' recursively references itself as a base type`. Every
member of an interface in that state resolves to `unknown`.

**Why it stayed unexplained:** Nuxt sets `skipLibCheck: true`, which suppresses TS2310
because it is reported in a `.d.ts`. Only the consequence surfaces — a plain
`Argument of type 'unknown' is not assignable to parameter of type 'string'` at a call
site that is not wrong. To see the cause:

```bash
npx vue-tsc --noEmit -p .nuxt-check/tsconfig.json --skipLibCheck false | grep TS2310
```

The `grep` is not optional: without it the run prints ~500 unrelated third-party `.d.ts`
errors even on a healthy project. Use the build dir the failing gate used
(`.nuxt-check` for `typecheck`, `.nuxt` for the IDE) — see the note below about `.nuxt/`
going stale. Two `ViteOptions` TS2310s appear even when everything is fine; the one that
matters names `PublicRuntimeConfig`.

**After running `check`, your IDE may show false errors** — run `pnpm run prepare:ide`.
The gates build into `.nuxt-check/` so they can run next to a live `nuxt dev`, which
means they no longer refresh the `.nuxt/` the editor reads. Before the build-dir split
that refresh happened as a side effect; `prepare:ide` is its named replacement.
(`pnpm run init` / `reinit` also resupply it, via `postinstall`.)

## Local Development (Parallel Projects)

This template ships with env-aware URL configuration. To run multiple lt-projects on the same machine without colliding on `localhost:3000`/`localhost:3001` and without cross-wiring auth cookies:

```bash
lt dev init                    # once per project: idempotent ENV patches
                               # auto-runs `lt dev install` first if the machine
                               # isn't set up yet (one hop, no recursion)
lt dev install                 # one-time per machine: Caddy + local CA
                               # (inside a project it auto-runs init afterwards)
lt dev up                      # start App + API behind Caddy under https://<slug>.localhost
lt dev down                    # stop the detached processes + remove Caddy block
lt dev status                  # show running PIDs + active URLs
lt dev status --all            # list all registered projects
lt dev doctor                  # diagnose Caddy / CA / DNS / port issues
```

First run in a fresh project: just `lt dev init` then `lt dev up`. (`lt dev migrate` still works as an alias for `init`.)

`lt dev up` exports the env vars the template respects:

- `PORT` — internal Nuxt dev server port (auto-allocated 4000+, never 3001)
- `NUXT_API_URL` — SSR API URL and the Vite dev proxy target (when active) — `https://api.<slug>.localhost`. Also the variable `generate-types` reads, but only from the **shell environment** — see the DEV-2802 section above.
- `NUXT_PUBLIC_API_URL` — client-side API URL — `https://api.<slug>.localhost`
- `NUXT_PUBLIC_SITE_URL` — the public origin of the app. Used by Playwright (`baseURL`, `webServer.url`) — `https://<slug>.localhost` — **and, in production, by two runtime consumers**: the SEO site config (canonical/OG/sitemap) and `runtimeConfig.public.siteUrl`, which builds the absolute auth redirect URLs that go into password-reset and verification mails. Never `NUXT_SITE_URL`: that reaches the SEO config but not `runtimeConfig.public.siteUrl`. See the `appUrl` section below.
- `NUXT_PUBLIC_API_PROXY` — always `false` under `lt dev up` because Caddy + cookie-domain make the vite-proxy obsolete

Without `lt dev up`, the template falls back to the defaults (port 3001, API on `localhost:3000`, `NUXT_PUBLIC_API_PROXY=true` for same-origin cookies in classic mode). All env vars are optional — **except for `generate-types`**, which has no default at all and fails rather than guess a port (DEV-2802, section above).

**Two more env vars the template respects, set per command rather than by `lt dev up`:**

- `NUXT_BUILD_DIR` — Nuxt build dir; default `.nuxt`. The check chain pins `.nuxt-check`, `lt dev test` pins `.nuxt-test`. Keeps a gate run from corrupting the `.nuxt/` a parked `nuxt dev` is reading.
- `NITRO_OUTPUT_DIR` — Nitro output dir; default `.output`. `lt dev test` pins `.output-test`. **Not a Nitro feature** — despite the `NITRO_` prefix, nitropack ships no such lever; `nuxt.config.ts` opens it. A project that does not forward it silently falls back to the shared `.output`.

Both are read in `nuxt.config.ts` with `||`, not `??`: an exported-but-empty value is falsy but not nullish, and an empty build dir resolves to the project root — which would write generated files over the checked-in sources.

Scripts that set env vars use `cross-env` rather than a bare `VAR=value` prefix, which is POSIX-only and fails in `cmd.exe`. The check runner (`scripts/check.mjs`) instead passes an env object to `spawn`, because it runs commands directly and `node_modules/.bin` is not on the inherited PATH.

**E2E tests run in all three environments** (classic ports / `lt dev up` / CI) from the same specs. Test code reads `NUXT_PUBLIC_API_URL` / `NUXT_PUBLIC_SITE_URL` / `API_URL` with `localhost:3000` / `:3001` fallbacks — never hardcode ports in `tests/e2e/*`. When injecting captured auth cookies into the browser, preserve the `Secure` flag (HTTPS under `lt dev`) and derive the cookie domain from the app host.

**Setting these manually** (e.g. in CI):

```bash
PORT=4011 NUXT_PUBLIC_SITE_URL=https://crm.localhost NUXT_PUBLIC_API_URL=https://api.crm.localhost pnpm dev
```

## Deployments outside production are noindex

A stage whose `NUXT_PUBLIC_APP_ENV` is anything but `production` (or unset) answers
`X-Robots-Tag: noindex, nofollow`, renders `<meta name="robots" content="noindex, nofollow">` and
serves robots.txt with `Disallow: /`. The rule is the Angular starter's (`!env || env === 'production'`).
A production stage therefore sets exactly `production` or nothing: `prod` or `live` would take
the customer's site out of the index without an error anywhere.

nuxt-site-config does not do this by itself. It decides by its own site environment, which
outside `nuxt dev` is Nuxt's `envName`, and that is `production` for every build. Before this
plugin a dev stage with `NUXT_PUBLIC_APP_ENV=develop` answered `index, follow` (measured on a deployed
stage, 2026-11-26). `server/plugins/site-indexing.ts` pushes `indexable: false` from the
`site-config:init` hook at the runtime priority. The decision is `appEnvBlocksIndexing()` in
`server/utils/site-indexing.ts`.

A stage that sets `NUXT_SITE_ENV`, `NUXT_SITE_INDEXABLE` or their `NUXT_PUBLIC_` forms decides
itself, and the plugin stays out of it. Never set them on production unless you mean it:
`indexable` defaults to `env === 'production'`. `.env.example` sets `NUXT_SITE_ENV=development`
for the local server only; Docker strips `.env*`. `tests/unit/server/site-indexing.test.ts` pins
the rule.

## Public pages: one list for sitemap, llms.txt and ard.json

A new public page goes into `PUBLIC_PAGES` (`server/utils/public-pages.ts`) with title and one
sentence. The sitemap and `/llms.txt` list exactly these pages; `/.well-known/ard.json` points AI
assistants to `/llms.txt`. `tests/unit/server/agent-files.test.ts` fails while a public page under
`app/pages/` is missing there. Name and description of the site come from `app/utils/site.ts`.

Both files are built per request from `NUXT_PUBLIC_SITE_URL` and exist in production only: 404 on
any other stage, on a site that is not indexable, and without a site URL. Pages with a parameter
(`/blog/[slug]`) are not in the list; they reach the sitemap through `sitemap.sources`.

## Compressed delivery: name pages that carry a secret

nuxt-extensions sends public pages and the built JS and CSS as Brotli or gzip (Node server, production
build, nothing to configure). A page that belongs to a visitor must stay uncompressed, because the size
of a compressed answer can reveal its content (BREACH). Recognised on their own: `/app`, `/admin`,
`/auth`, a session or token cookie, an `Authorization` header, a token in the query.

**A page elsewhere that shows personal data or carries a token in its path** (`/invite/<token>`,
`/booking/<id>`) goes into `ltExtensions.htmlCompression.excludePaths` in `nuxt.config.ts`, in the same
change that adds the page.

## Standards

| Rule             | Value                                                                                                                                                                                                                 |
| ---------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| UI Labels        | German (`Speichern`, `Abbrechen`)                                                                                                                                                                                     |
| Code/Comments    | English                                                                                                                                                                                                               |
| Styling          | TailwindCSS only, no `<style>` blocks                                                                                                                                                                                 |
| Colors           | Semantic only (`primary`, `error`, `success`)                                                                                                                                                                         |
| Types            | Explicit, no implicit `any`                                                                                                                                                                                           |
| Backend Types    | Generated only (`types.gen.ts`) — never manual interfaces for DTOs                                                                                                                                                    |
| Forms            | Valibot (not Zod)                                                                                                                                                                                                     |
| Form validation  | On input only, a default for every `UForm` from `UTheme` in `app/app.vue`: on blur the vanishing error line moved the button and swallowed the first click. A form that wants blur feedback sets `validate-on` itself |
| Modals           | `useOverlay()` (programmatic)                                                                                                                                                                                         |
| Auth             | `useLtAuth()` from `@lenne.tech/nuxt-extensions`                                                                                                                                                                      |
| Protected Routes | `middleware: 'auth'` in page `definePageMeta`                                                                                                                                                                         |

## AI Module (since v2.8.0)

The starter ships a full AI assistant UI on top of `@lenne.tech/nuxt-extensions` 1.7.x
composables (which talk to the `@lenne.tech/nest-server` 11.26.0+ AI module).

**Composables consumed** (auto-imported when `ltExtensions.ai.enabled: true` in `nuxt.config.ts`):

| Composable                     | Used by                                                                                                                                                                                       |
| ------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `useLtAiChat()`                | `app/components/Ai/AiChat.vue` — streaming + budget + ctx                                                                                                                                     |
| `useLtAiPrompts()`             | `app/components/Ai/AiPromptPicker.vue` (`load()`: active prompts only), `pages/app/settings/ai-prompts.vue` (`load({ includeDisabled: true })`, nuxt-extensions 1.27.0+, nest-server 12.7.0+) |
| `useLtAiPlaceholders()`        | `app/components/Ai/AiPlaceholderHint.vue`                                                                                                                                                     |
| `useLtAiConnections()`         | `app/components/Ai/AiConnectionPicker.vue`, `pages/app/settings/ai.vue`                                                                                                                       |
| `useLtAiStatus()`              | `middleware/ai.global.ts`, `layouts/default.vue`, `pages/app/admin/index.vue`, `pages/app/settings/ai.vue`                                                                                    |
| `useLtAiSettings()`            | `pages/app/settings/ai.vue` — the MCP confirmation switch (nuxt-extensions 1.22.0+, nest-server 12.3.0+)                                                                                      |
| `useLtAiUsage()`               | `pages/app/settings/ai.vue`                                                                                                                                                                   |
| `useLtAiAdmin()`               | `pages/app/admin/ai/*.vue` (CRUD for connections, budgets, slots, prompt-hints, preferences, interactions)                                                                                    |
| `useLtList()`, `<LtDataTable>` | `pages/app/admin/ai/budgets.vue`. For simple lists (search, sort, paging, selection). A complex table is the project's own, around `UTable`                                                   |
| `useLtConfirm()`               | every page that deletes; `tests/unit/pages/delete-asks-first.test.ts` holds it for four of them                                                                                               |
| `useLtUnsavedChanges()`        | not used here yet. For a page with a longer form: asks before unsaved input is lost. Then also ask `useLtConfirmLeave()` first in `handleLogout()` of the layout, while "save" still works    |

**The AI pages appear only while the API runs its AI module (since 2.34.0).** nest-server-starter
leaves the module off (no `ai` block). `useLtAiStatus()` (nuxt-extensions 1.23.0+) reads the public
`GET /ai/status` (nest-server 12.3.1+): 200 `{ mcp }` while the module runs, 404 while it is off.
`app/middleware/ai.global.ts` loads it for every `/app` route and sends the routes `isAiRoute()`
lists (`app/utils/ai-routes.ts`) to `/app` while it is off; the layout and the admin dashboard
show their AI links only while `enabled`, and the MCP card on `/app/settings/ai` only while `mcp`.
A new AI route belongs in `isAiRoute()`. Keep `ltExtensions.ai.enabled: true` below: it registers
the composables, without which the AI pages do not typecheck; whether the UI shows is the API's
call. An API below 12.3.1 answers 404 and the app hides the AI pages although the module runs.

**Config block** (`nuxt.config.ts`):

```ts
ltExtensions: {
  ai: {
    enabled: true,         // Registers the AI composables. The layout and ai.global.ts call useLtAiStatus() on every page: keep true unless the AI UI is removed (README).
    basePath: '/ai',       // Must match the nest-server AI controller mount point.
  },
  // ...
}
```

**Performance notes:**

- `AiChat.vue` passes `maxMessages: 100` to `useLtAiChat()` to cap history growth.
- The auto-scroll watcher source is `[messages.value.length, messages.value.at(-1)?.content]` (O(1) per SSE token); never re-introduce a `messages.map(...).join(...)` source.

## Admin Gating — `isAdminUser`

The project's admin role check has to accept **two shapes** because backend providers
differ:

- **`role: string`** — Better Auth singular form (default for the standalone Better Auth setup).
- **`roles: string[]`** — nest-server projection (`AuthService` flattens user roles to an array).

The canonical helper lives in `app/utils/is-admin-user.ts` (auto-imported as `isAdminUser`).
It is used by every site that gates admin functionality:

- `app/middleware/admin.global.ts` — route guard for `/app/admin/**`
- `app/layouts/default.vue` — admin nav entry
- `app/pages/app/settings/ai-prompts.vue` — mutate-foreign-prompt gate

**Rule:** never re-implement the dual-shape check inline. Always import / call
`isAdminUser(user)`. The Vitest spec at `tests/unit/utils/is-admin-user.test.ts`
guards the contract (no user / `role:'admin'` / `roles:['admin']` / both / neither).

**Better Auth's admin plugin is off** (`ltExtensions.auth.enableAdmin: false`, since 2.38.5).
nest-server registers no `admin()` plugin, so every `admin.*` call of the auth client answers 404;
admin features go through nest-server's own endpoints, gated by role. Since nuxt-extensions 4.0.0
`false` is also the default (up to 1.28.0 it was `true`); the key stays, because a project on an
older core keeps the plugin without it, and it is the line an API with its own `admin()` turns on.
`tests/unit/auth-admin-plugin-contract.test.ts`
pins it, and `tests/e2e/auth-admin-role.spec.ts` walks `/app/admin` without and with the role
(`grantAdminRole`) and fails on any request to `/iam/admin/*`.

## Framework: @lenne.tech/nuxt-extensions

This project consumes the framework in one of two modes:

- **npm mode (default):** `@lenne.tech/nuxt-extensions` is installed as
  an npm dependency; framework source lives in
  `node_modules/@lenne.tech/nuxt-extensions/`. Registered in
  `nuxt.config.ts` via the module string `'@lenne.tech/nuxt-extensions'`.
- **vendor mode:** framework source is copied directly into
  `app/core/` as first-class project code. No
  `@lenne.tech/nuxt-extensions` npm dependency. Baseline + patch log
  live in `app/core/VENDOR.md`. Updated via
  `/lt-dev:frontend:update-nuxt-extensions-core`. Detect via:
  `test -f app/core/VENDOR.md`.

**ALWAYS read the actual framework source** before guessing behavior —
in npm mode from `node_modules/@lenne.tech/nuxt-extensions/`, in
vendor mode directly from `app/core/`.

**Version numbers:** since 4.0.0 the MAJOR of nuxt-extensions is the Nuxt major, a MINOR is a change
a project has to migrate, and a PATCH can be taken over as is. The switch skipped numbers: after
1.28.0 comes 4.0.0, and 2.x and 3.x do not exist. A note in this file such as "nuxt-extensions
1.27.0+" therefore holds for 4.x too. The starter follows the same numbers (starter 4.0.0 pins
nuxt-extensions 4.0.0; there is no starter 3.x). Starter versions name the migration guides of
the nuxt-base-starter repository.

### Vendor Modification Policy

When this project is in vendor mode, the copy in `app/core/` exists
so Claude Code can read framework internals directly — it is a
**comprehension aid**, not a fork. Only edit `app/core/` when the
change is **generally useful to every nuxt-extensions consumer**:

- Bugfixes that apply to every consumer
- Broad framework enhancements (new composables, better defaults,
  SSR fixes)
- Security vulnerability fixes
- Type/config compatibility fixes every consumer would hit

**Everything else stays out of `app/core/`.** Project-specific
business rules, customer branding, and proprietary integrations
belong in project code (`app/composables/`, `app/components/`,
`app/middleware/`, plugin overrides).

**Generally-useful changes MUST be submitted as an upstream PR** to
`github.com/lenneTech/nuxt-extensions`. Run
`/lt-dev:frontend:contribute-nuxt-extensions-core` to prepare the PR
— the agent filters cosmetic commits, categorizes each local change
as upstream-candidate vs. project-specific, and writes PR drafts for
human review. Letting useful fixes rot in a single project's vendor
tree is an anti-pattern: they belong upstream so every consumer
benefits and the local patch disappears on the next sync.

### Key Source Files (in node_modules/@lenne.tech/nuxt-extensions/ — npm mode; replace prefix with app/core/ in vendor mode)

| File                        | Purpose                                                    |
| --------------------------- | ---------------------------------------------------------- |
| `CLAUDE.md`                 | Framework overview, composables, components, configuration |
| `dist/runtime/composables/` | Available composables (useLtAuth, useLtTusUpload, etc.)    |
| `dist/runtime/components/`  | Available auto-imported components                         |
| `dist/runtime/middleware/`  | Route middleware (auth)                                    |
| `dist/runtime/plugins/`     | Nuxt plugins (auth initialization)                         |
| `dist/runtime/server/`      | Nitro server routes (auth proxy)                           |
| `dist/runtime/utils/`       | Available utility functions                                |
| `dist/runtime/types/`       | TypeScript type definitions                                |

### Rules

1. **ALWAYS read actual source code** before guessing framework behavior — from `node_modules/@lenne.tech/nuxt-extensions/` in npm mode, or from `app/core/` in vendor mode
2. **NEVER re-implement** functionality that nuxt-extensions already provides — check composables first
3. **Use `useLtAuth()`** for authentication (`useLtAuthClient()` for the raw Better Auth client: `passkey.*`, `twoFactor.*`) — never implement auth manually
4. **When debugging auth issues**, read the auth proxy server route and middleware source
5. **Check runtime composables** before creating new composables — may already exist. List the directory rather than grepping the docs for a name: `useBetterAuth` stood in this file for months after it became `useLtAuth`, and `useTusUpload` after it became `useLtTusUpload`, so a search for the documented name "proved" the feature did not exist
6. **In vendor mode**, only edit `app/core/` for generally-useful changes and submit them upstream via `/lt-dev:frontend:contribute-nuxt-extensions-core`. Project-specific code belongs outside `app/core/`.

### URLs in the page use the public API address

During SSR, `buildLtApiUrl()` and `getLtApiBase()` return `NUXT_API_URL`, the address the app server
reaches the API at. On a cluster that is an internal name (`http://api:3000`) no browser resolves.
They are for requests only (`$fetch`, `ltAuthFetch`). A URL that ends up in the HTML (`src`,
`srcset`, `href`, an avatar, a download link, a CSS `url()`, a value in `useState`) comes from
`buildLtPublicApiUrl(path)` (auto-imported since nuxt-extensions 4.0.2) or, for a file,
`useLtFile().getFileUrl(id)` / `getDownloadUrl(id)`. They use `NUXT_PUBLIC_API_URL` (or `/api`
behind the dev proxy) on the server too, so server and browser render the same string. Built with
`buildLtApiUrl()`, every server-rendered image points at the internal host and never loads; a
project on the stack lost its images in production that way.
`tests/e2e/ssr-internal-api-url.spec.ts` renders every page without a route parameter, signed out,
signed in and as admin, with a `NUXT_API_URL` of its own, and fails when its host is in the HTML.
Where the CI job gives both addresses the same host it skips; `docs/e2e-auth.md` names the CI files
that set it, the root CI of an `lt fullstack` monorepo included.

### Tailwind sources

Tailwind 4 generates only the classes it finds in its sources: the app directory (the Vite root is
`srcDir`) and every `@source` of `app/assets/css/tailwind.css`. `node_modules` is not among them, and
Nuxt UI adds only the app directories. So `tailwind.css` adds
`node_modules/@lenne.tech/nuxt-extensions/dist/runtime`, whose `LtTransition*` components style
themselves with Tailwind classes; without it, measured in a build, their slide and scale classes are
missing. In vendor mode the path does not exist and Tailwind ignores it. A package you add that ships
Tailwind classes needs its own `@source` line. `tests/unit/tailwind-sources.test.ts` runs Tailwind's
compiler and scanner on the stylesheet and fails with the classes it would not generate.

## Authentication

Auth is managed by `@lenne.tech/nuxt-extensions` via `useLtAuth()`. See the [nuxt-extensions CLAUDE.md](https://github.com/lenneTech/nuxt-extensions) for detailed auth cookie rules.

Key rule: Never manually write to the auth-state cookie from custom middleware. Use `useLtAuth().setUser()` / `clearUser()` exclusively.

**Removing the registration page does not close sign-up.** Deleting `app/pages/auth/register.vue`
or its link leaves `POST /iam/sign-up/email` open on the API, and anybody can create an account with
a plain request. A project without self sign-up sets
`betterAuth.emailAndPassword.disableSignUp: true` in the API's config (from nest-server 12.3.0 this
covers social providers too). `GET /iam/features` then reports `signUpEnabled: false`: `login.vue`
hides its "Registrieren" link and `register.vue` sends the visitor to the login, so the page can stay.

**The login page offers the methods `/iam/features` reports.** Only an explicit `false` takes a method
away; a missing field (an older API, or no answer yet) keeps it.

| Field                     | `false` on `login.vue`                                                                 |
| ------------------------- | -------------------------------------------------------------------------------------- |
| `emailAndPassword`        | no form, no "Passwort vergessen?", no "Registrieren"; `register.vue` goes to the login |
| `passkey`                 | no passkey button                                                                      |
| `signUpEnabled`           | no "Registrieren"; `register.vue` goes to the login                                    |
| `socialProviders` (empty) | no provider button                                                                     |

nest-server reports `emailAndPassword` from 12.11.0 on (`betterAuth.emailAndPassword.enabled: false`,
sign-in through providers alone) and then also reports `passkey: false` and `twoFactor: false`, unless
the API keeps a factor deliberately. When no method is left, the page shows "Anmeldung nicht möglich"
instead of an empty card. The page fetches the features during SSR into a state of its own (`login-server-features`), so the
server HTML already shows the right methods, the provider buttons included, and the payload gives the
browser's first render the same answer. Once the browser's own answer (`useLtAuth().features`) arrives,
the page follows it; a failed request on the server renders the page as before. Three choices that look
arbitrary and are not:

- **Not `useLtAuth().fetchFeatures()` on the server**, as `register.vue` does. It marks the features as
  fetched, and the browser never asks again. The page would then follow an answer the server got, the
  silent attempt included, and `tests/e2e/auth-social-sign-in.spec.ts`, which answers `/iam/features`
  in the browser, fails against a running API (measured: 2 of 4 tests red, green with the state of
  its own).
- **The silent attempt follows the browser's answer only.** It is decided after mount anyway.
- **A top-level `await`, not `onServerPrefetch`.** In `onServerPrefetch` a call after the first `await`
  runs without the Nuxt instance, and `nuxt dev` logs `NUXT_E1001` on every server render of the page.
  The `await` makes the setup asynchronous, so the unit test mounts the page inside `<Suspense>`, as
  Nuxt does.

`tests/unit/pages/auth-login-social.test.ts` ("the sign-in methods /iam/features reports") pins the
page; `tests/e2e/auth-sign-in-methods.spec.ts` runs it against a real API, as it ships and, with
`E2E_SIGN_IN_CASE=providers-only`, signing in through a provider alone.

**The other pages follow the same answer (since 4.0.7),** again only on an explicit `false`:

| Page                                     | Field              | With `false`                                                                                                                     |
| ---------------------------------------- | ------------------ | -------------------------------------------------------------------------------------------------------------------------------- |
| `forgot-password.vue`                    | `emailAndPassword` | goes to the login with a toast, replacing the history entry, as `register.vue`                                                   |
| `app/settings/security.vue`              | `twoFactor`        | no 2FA section                                                                                                                   |
| `app/settings/security.vue`              | `passkey`          | no passkey section, and no `list-user-passkeys` request; with neither section left, a hint where the factors live                |
| `setup.vue`                              | `emailAndPassword` | the form stays (`POST /system-setup/init` wants a password) with a hint: the admin signs in through a provider with that address |
| `login.vue`, `?error=account_not_linked` | `emailAndPassword` | points at the provider used before or the administration instead of "wie bisher" (`socialSignInError(code, { passwordSignIn })`) |

`forgot-password.vue` and `security.vue` fetch the features during SSR, as `register.vue` does: neither
has a silent attempt, so the reason `login.vue` keeps a state of its own does not apply. `setup.vue`
reads the browser's answer, and its hint appears after the first paint.

The setup hint is the part that needs the API's help. Better Auth 1.7 links a provider account to an
existing user with the same address on the first sign-in only when the provider reports the address as
verified, and the user's own address is verified, which the system setup sets (`link-account.mjs`).
GitHub reports the verified flag of the address, Microsoft Entra ID only with the optional ID token claim
`verified_primary_email`, which the hint names. Otherwise the admin's first sign-in ends with
`account_not_linked`. Never recommend `account.accountLinking.trustedProviders` (nest-server:
`betterAuth.options.account.accountLinking.trustedProviders`) to get there: it skips the provider's check,
so Better Auth links whatever address the provider names, and an Entra tenant admin who sets a user's
`mail` to the admin's address signs in as the admin ("nOAuth"). `auth-setup.test.ts` fails when the hint
names it. The same holds for `emailVerified: true` from a provider's `mapProfileToUser`: Better Auth spreads
that result over its own check (`microsoft-entra-id.mjs`, better-auth 1.7), so it is the same takeover.

Tests: `tests/unit/pages/settings-security-features.test.ts`, the provider cases in
`tests/unit/pages/auth-setup.test.ts`, `auth-login-social.test.ts` and
`tests/unit/utils/social-sign-in.test.ts`; `tests/e2e/auth-sign-in-methods.spec.ts` covers
`forgot-password.vue` with `E2E_SIGN_IN_CASE=providers-only`. The security page cannot run against a
provider-only API in E2E: nobody signs in there without a real provider round trip.

### Configurable cookie names (optional)

The auth cookies default to `lt-auth-state` and `lt-jwt-token`. The app signs in by the API's httpOnly session cookie; `lt-jwt-token` is written only while `GET /iam/features` reports `jwt: true` (nuxt-extensions 4.1.0+), that is when the API opts in with `betterAuth.jwt: true` or runs with `cookies: false`. On the starter's defaults (nest-server 12.16.0+) it never appears. Projects that need to coexist with another lenne.tech app on the same domain can override the names in `nuxt.config.ts`:

```ts
ltExtensions: {
  auth: {
    cookieNames: {
      state: 'my-app-auth-state',
      token: 'my-app-jwt',
    },
  },
}
```

Each key is independent — set only the one you need. The starter's global middleware (`app/middleware/auth.global.ts`, `guest.global.ts`, `admin.global.ts`) takes the user from `readAuthStateUser()` (`app/utils/auth-state-user.ts`), which reads the cookie as nuxt-extensions does: the name from `getLtAuthCookieNames()` (an explicit `cookieNames.state`, else `<prefix>-auth-state` with `NUXT_PUBLIC_COOKIE_PREFIX`, else `lt-auth-state`) and, of two cookies with that name, the one that carries a user. Before 4.0.3 the guards read `cookieNames.state` or `lt-auth-state` and the first cookie only, so with a prefix set they read a cookie the library never wrote. Never parse the cookie in a guard again; `tests/unit/middleware/auth-guards.test.ts` checks it. Not `useLtAuth()` either: in a route middleware its `useCookie` calls leave a cookie listener behind on every navigation.

### First admin — `/auth/setup` follows the HTTP-init status

Since nest-server 12.4.0, `POST /system-setup/init` is closed outside `local`, `ci` and `e2e`
unless `systemSetup.httpInit` opens it, and `GET /system-setup/status` reports it
(`httpInitEnabled`, `httpInitTokenRequired`, read by `useSystemSetup()` from nuxt-extensions
1.25.0). `app/pages/auth/setup.vue` shows the form only while `needsSetup` and `httpInitEnabled`
hold. With the init closed it shows how to set the system up instead: the first admin through
`NSC__SYSTEM_SETUP__INITIAL_ADMIN__EMAIL`, `__PASSWORD` and `__NAME`, or a setup token through
`NSC__SYSTEM_SETUP__HTTP_INIT__TOKEN`, which adds a token field to the form. An API before 12.4.0
reports neither field and gets the form, as before. Never show the form on `httpInitEnabled ===
false`: every submit fails with 403. After a 403, `initSetup` re-reads the status, so a submit
refused with `LTNS_0053` lands on the hint without code on the page.

With the HTTP init closed the app does not redirect to the setup page (the setup middleware of
nuxt-extensions redirects only while `httpInitEnabled !== false`), so `/` and the login stay
reachable. Whoever deploys a stage without users opens `/auth/setup` directly to see the hint; the
API's boot log names the same variables ("No users exist and this instance cannot be set up").

`tests/unit/pages/auth-setup.test.ts` pins the page's states, the token field included.
`tests/e2e/system-setup.spec.ts` runs it against a real API on an empty database, closed and open;
it needs `E2E_SETUP_CASE=closed|open` and skips without it (see its header).

### Redirect-aware auth flows — `safeRedirectTarget`

`auth.global` sends an unauthenticated visitor to `/auth/login?redirect=<to.fullPath>`
so a shared deep link survives the sign-in. Five places read that value back:
`guest.global` (already signed in), `login.vue`, `2fa.vue`, `callback.vue` (after a
social provider), and `verify-email.vue` (which carries it onward rather than consuming
it). `login.vue` also puts the validated value into the `callbackURL` and
`errorCallbackURL` of a social sign-in, so it survives the trip to the provider.

**Rule:** never read `route.query.redirect` directly. Always go through
`safeRedirectTarget()` (`app/utils/safe-redirect-target.ts`, auto-imported), exactly
as with `isAdminUser`. It rejects protocol-relative targets (`//evil.com`), the
backslash variant, control characters — a tab or newline is stripped by the URL
parser, turning `/<TAB>/evil.com` into `//evil.com` — and non-string query shapes
(`?redirect=/a&redirect=/b` yields an array). Anything invalid falls back to `/app`.

Relying on `navigateTo`'s own external-URL refusal is not enough: it throws, and on
the login page that throw lands in a catch which tells a user who has just been
signed in successfully that login failed. Validate where the value is read.

**When adding an intermediate auth step**, carry the query through it, or the deep
link dies there. `tests/unit/utils/safe-redirect-target.test.ts` pins the validator's
behaviour.

### Absolute auth redirect URLs — `appUrl`

Better Auth resolves a `redirectTo` / `callbackURL` **against its own base URL**, which
is the API origin (`password.mjs`: `new URL(callbackURL, ctx.baseURL)`). In this stack
app and API are separate hosts, so a relative path lands on `api.<host>` where the route
does not exist. Every auth redirect therefore has to be an absolute **app** URL.

**Rule:** never interpolate the config value (`` `${config.public.siteUrl}/auth/x` ``).
When `siteUrl` is unset that produces the literal text `"undefined/auth/x"`, Better Auth
answers 403 INVALID_REDIRECT_URL, and no mail is ever sent — that is exactly how a
production password reset broke. Always go through `appUrl()`
(`app/utils/app-origin.ts`, auto-imported), as with `isAdminUser` and
`safeRedirectTarget`:

```ts
redirectTo: appUrl('/auth/reset-password', config.public.siteUrl),
```

Two contracts worth knowing before reusing it:

- **Client-side only unless configured.** `resolveAppOrigin` returns `''` on the server
  (there is no window to fall back to), and `appUrl` **throws** rather than returning a
  relative URL — a relative value would be accepted by Better Auth and then resolved
  against the API origin, reproducing the same silent wrongness. Call it from a client
  handler, or make sure `NUXT_PUBLIC_SITE_URL` is set.
- **Only the origin of `configured` survives.** A path, query or credentials in the env
  value are discarded (`new URL(...).origin`), and plain `http:` is accepted only for
  loopback hosts. `path` must be a single-slash absolute path, same contract as
  `safeRedirectTarget`.

Current call sites: `pages/auth/forgot-password.vue`, `pages/auth/verify-email.vue` and
`pages/auth/login.vue` (the two URLs of a social sign-in).
`tests/unit/utils/app-origin.test.ts` pins the resolver;
`tests/unit/runtime-config-contract.test.ts` pins that every documented
`NUXT_PUBLIC_*` variable actually has a `runtimeConfig.public` key to land in — the
guard that was missing when the lockout happened.

**The backend has to cooperate, twice.** Before debugging a reset that still does not
work, check both:

- **`@lenne.tech/nest-server` >= 11.36.1.** Older versions wire no
  `emailAndPassword.sendResetPassword` hook, so `POST /iam/request-password-reset`
  answers `RESET_PASSWORD_DISABLED` and sends nothing — no matter what this side supplies.
  The origin check runs first, so before the 2.18.0 fix that failure was invisible behind
  the 403. Symptom afterwards: no error in the browser, no mail either.
- **The app origin is in the backend's `trustedOrigins`, exactly, without a wildcard.**
  `redirectTo` is validated against that list, and the reset redirect carries a live
  one-time token — a wildcard hands it to any origin it admits. nest-server warns at boot
  from 11.36.1.

### Sign-in through a social provider (SSO) — `app/utils/social-sign-in.ts`

**Enable a provider on the API, not here.** Configure it in nest-server under
`betterAuth.socialProviders.<id>` (for Microsoft Entra ID: `microsoft` with client id, client secret,
tenant id and `disableProfilePhoto: true`, because Better Auth stores the photo as an inline image,
which the library leaves out of the auth-state cookie, so the app would not show it anyway, and the
API saves a Microsoft Graph request per sign-in) and register `<API URL>/iam/callback/<id>` as the
redirect URI at the provider. The
app origin has to be in the API's `trustedOrigins`, as for the reset links. `GET /iam/features`
then lists the provider in `socialProviders`, and `login.vue` shows a button "Mit <Name> anmelden"
for it next to the passkey button (label and icon from `socialProviderDisplay()`, a capitalised id
and a neutral icon for ids it does not know). A click calls `useLtAuth().signIn.social()`
(nuxt-extensions 4.0.3+) with `prompt: 'select_account'`. The browser leaves for the provider and
comes back to `/auth/callback`, which runs `validateSession()` and goes on to the deep link once the
auth state is stored where the route guard reads it (see the callback paragraph below).

**Tenant id, `scope` and `disableProfilePhoto` need `@lenne.tech/nest-server` 12.10.0 or later.** Up
to 12.9.4 `buildSocialProviders` hands Better Auth only `clientId`, `clientSecret` and
`disableSignUp` and drops the rest without a warning. Microsoft then signs in through `common`:
every Microsoft organisation and personal accounts get in, although the configuration names one
tenant.
Take 12.10.1 or later: the security release on top of 12.10.0 closes unauthenticated DoS paths in
the GraphQL upload parser and the complexity check.

**Both URLs come from `appUrl()` and `safeRedirectTarget()`, never from the query.**
`callbackURL` is `/auth/callback?redirect=<target>`, `errorCallbackURL` is
`/auth/login?redirect=<target>`, both absolute: Better Auth resolves a relative value against the
API origin, and `trustedOrigins` is the only check on what it is given.

**Silent attempt, opt-in.** `NUXT_PUBLIC_AUTH_SILENT_PROVIDER=<id>` (`runtimeConfig.public.authSilentProvider`,
empty = off) makes the login page try once to take over the visitor's provider session with
`prompt: 'none'`, as soon as `/iam/features` lists that provider. With a provider session the visitor
lands in the app without typing anything; without one the provider sends the browser back with
`?error=login_required` and the form stays, without a message. The same holds for the codes a
provider answers when it would have to show a prompt, its consent screen or its account picker
(table below): one click on the provider button shows that page.

**With the setting, the first paint is the checking state, not the form.** The setting is for
deployments where single sign-on is the normal way in, and a form that is taken away after a moment
invites typing into it. So the server renders "Anmeldung wird geprüft …" (`role="status"`) with the
form hidden (`v-show`, so `display: none`: not visible, not focusable, not in the accessibility
tree), and the client's first render is the same, because both read only the runtime config and the
query (`silentPhase` in `login.vue` starts as `waiting`). The marks live in browser storage, which the
server cannot see, so the page decides after mount and shows the form as soon as it knows no attempt
will run: a mark is set, storage is blocked, `/iam/features` answered without the provider or failed
(the page awaits `fetchFeatures()`, which resolves either way), or no answer came within
`SILENT_SIGN_IN_FEATURES_TIMEOUT_MS` (three seconds, `app/utils/social-sign-in.ts`; a cold `nuxt dev`
measured 2.8 seconds from the first paint, scripts included). A list that arrives after that starts
nothing: the visitor may be typing by then. When the attempt starts, the checking state simply
continues until the browser leaves. Reached with `error`, the server renders the form and the
message; without the setting it renders the form. Never read the marks while rendering: the server
would decide without them and hydration would not match (`auth-login-social.test.ts` renders on a
server without storage and hydrates).

Measured with Microsoft Entra ID (single tenant, Chromium, November 2026): with an existing provider
session the silent attempt signed the user in without interaction, about two seconds from the first
request to the app page; without a provider session it came back with `error=login_required`, and
the login page showed the provider button, without a loop; after "Abmelden" the page stayed on the
login form although the provider session still existed. While the "signed out" mark was kept per
tab, a new tab of the same browser sent `prompt=none` within four seconds of "Abmelden" in the first
and was in the app again without a click; that is why the mark is shared by every tab now.

Two marks keep the attempt from looping or from undoing a sign-out, under fixed keys with a prefix of
their own:

- **"Attempted"**, per tab, in `sessionStorage` (`lt-social-sign-in:silent-attempted`). Set before
  the request; it stops a loop within one tab. A new tab may try once of its own.
- **"Signed out"**, for every tab of this browser, in `localStorage` (`lt-social-sign-in:signed-out`).
  Set by both sign-out buttons (`layouts/default.vue`, `pages/app/index.vue`). `localStorage` is
  shared by every tab of the origin and kept after the tabs close, so after "Abmelden" no tab of this
  browser signs in silently until the next completed sign-in.

Either mark stops the attempt. Every completed sign-in clears both, from both stores: password and
passkey on `login.vue`, the second factor on `2fa.vue`, a provider on `callback.vue` (once the auth
state is stored, see below). A later visit after the session expired may then try again. A "signed
out" mark an earlier version left in `sessionStorage` still counts in its tab, and `clear()` removes
it. When either store is missing, blocked or throws, no silent attempt runs, because nothing would
stop the next one or remember the sign-out. A new sign-out call site must set the mark
(`socialSignInMarks.markSignedOut()`; `tests/unit/utils/social-sign-in.test.ts` fails otherwise), and
a new way to sign in should call `socialSignInMarks.clear()` where it knows it succeeded.

No project namespace in the keys: both stores are per origin. `NUXT_PUBLIC_STORAGE_PREFIX`, which this
template documented up to 4.0.6 and the lt CLI exported up to 1.59.x, has no effect (no `runtimeConfig.public`
key receives it, and no runtime code of this template or of nuxt-extensions reads it; the library mentions
it only in comments), so `.env.example` no longer carries it (`tests/unit/lt-dev-env.test.ts`). Two projects that run one after the other on the same
origin (`localhost:3001`) share the marks, as they share the auth cookies; `lt dev up` gives each
project an origin of its own.

**`?error=` is read once, mapped, and removed from the URL.** The code goes through
`socialSignInError()`:

| Code                                                                                       | Message                                                                                                                     |
| ------------------------------------------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------- |
| `login_required`, `interaction_required`, `consent_required`, `account_selection_required` | none: the silent attempt would have needed a page at the provider                                                           |
| `access_denied`, `signup_disabled`, `unauthorized_client`                                  | "Kein Zugang": the account is not enabled for this application                                                              |
| `account_not_linked`                                                                       | an account with this address signs in another way (without a password on the API: sign in through the provider used before) |
| `state_mismatch`, `state_not_found`, `please_restart_the_process`                          | the sign-in took too long or was interrupted, start it again                                                                |
| anything else (`email_not_verified`, `internal_server_error`, `session_missing`, …)        | generic text, naming the code only when it looks like one                                                                   |

With `prompt=none` a provider answers the four codes of the first row instead of showing its sign-in,
a prompt, its consent screen or its account picker (OpenID Connect Core 1.0, 3.1.2.6).
`consent_required` is what every user of a tenant without admin consent gets: a provider session,
but no consent to the app yet. One click on the provider button (`prompt=select_account`) shows that
page and signs the user in, so the form appears without a message. An interactive sign-in never
answers these codes; a user who declines consent there comes back with `access_denied` (RFC 6749,
4.1.2.1).

`account_not_linked` was measured with a local account and a provider account of the same address.
The state codes come from nest-server, which sends a callback whose state it cannot read (a sign-in
that took longer than ten minutes at the provider, a callback opened twice) to
`<appUrl>/auth/login?error=<code>` instead of Better Auth's error page on the API host. They arrive
without `redirect`, because the state that carried it is gone, and the page falls back to `/app`.

Never render `error_description` or any other query text: anybody can send a link to the login page
with a text of their choice, and Microsoft writes a long text with trace and correlation ids there.
`app/middleware/sign-in-error-text.global.ts` answers a `/auth/login` URL with `error_description`
with a redirect to the same URL without it (302 on the server, `replace` on the client), keeping
`error`, `redirect` and everything else, so the page never renders or serialises the text: not in
the HTML, not in the SSR payload, not in the address bar or the history, out of reach of analytics
and the bug reporter. Its file name makes it run after `guest.global.ts`, so a signed-in visitor
still goes straight to the deep link. The page then reads the code once into component state and
replaces the URL without `error` (`withoutSignInError()`), so a reload does not bring a stale
message back. The alert stays until the next sign-in starts, and it carries `role="alert"`:
`callback.vue` comes to the login page by a client-side navigation, so neither focus nor the title
changes, and without the role a screen-reader user would never hear that the sign-in failed. A page
reached with `error` never starts the silent attempt.

`callback.vue` has no global middleware in its way (`auth.global` and `admin.global` guard `/app`,
`guest.global` and `sign-in-error-text.global` only `/auth/login`). Without a session it sends the
visitor to the login page with `?error=session_missing`.

**A session is not yet a completed sign-in.** `auth.global` reads the user from the auth-state
cookie in `document.cookie` (on the server from the request's cookie, `readAuthStateUser()`), and so
does every reload. A
browser drops a cookie over 4096 bytes on write, while `useLtAuth()` keeps reporting the user from
the ref `useCookie` holds in memory. Going on then, the guard sends the visitor to
`/auth/login?redirect=…` without `error`, the marks are cleared, and the login page starts the next
silent attempt at once: app, API and provider loop, a session row per round, and the form never
shows. So after `validateSession()` the page goes on only when `isLtAuthenticated()` (the library's
read of `document.cookie`, auto-imported, without the in-memory fallback) finds the user. Otherwise it
leaves the marks and takes the no-session path, `?error=session_missing`: the login page shows the
message and starts no attempt. The library leaves an inline profile photo out of the cookie, the
commonest cause, but the check holds for any other.

Tests: `tests/unit/utils/social-sign-in.test.ts` (helper, every sign-out call site),
`tests/unit/middleware/sign-in-error-text-global.test.ts` (the redirect and its order after
`guest.global`), `tests/unit/pages/auth-login-social.test.ts` (including the server render, the
hydration and every way to the form), `tests/unit/pages/auth-callback.test.ts` (including a session
whose auth state the browser did not store) and the marks cases in `tests/unit/pages/auth-2fa.test.ts`
(the pages), `tests/e2e/auth-social-sign-in.spec.ts` (browser against a stubbed API, including the
served HTML and the first paint with JavaScript off; the silent part needs the app started with
`NUXT_PUBLIC_AUTH_SILENT_PROVIDER=microsoft`).

### Auth error handling — translate, then classify by `code`

Two rules, both enforced by `tests/unit/auth/auth-pages-translate-errors.spec.ts`.

**1. Every page under `app/pages/auth/` routes backend errors through `translateError`**
(`useLtErrorTranslation`), and no page under `app/pages/app/settings/` shows a raw `error.message`. Skipping it is invisible until an error happens in production,
and it got worse with nest-server's error wrapping: a page printing `error.message`
unfiltered no longer shows English prose but the literal marker,
`#LTNS_0027: Link is invalid or expired`, which reads like a system fault. Two sibling
projects had drifted here — in both, it was the recovery flows that skipped it, reached
by people who are already locked out.

**Never write `translateError(x) || 'Fallback'`.** The fallback is unreachable:
`translateError` returns the input unchanged when it cannot translate, so it is only
empty for empty input. `x ? translateError(x) : 'Fallback'` is no better for Better Auth's own
answers: they carry no `#…_0000:` code ("Invalid code"), so they come back in English. Use
`errorText(x, translateError, 'Fallback')` (`app/utils/error-text.ts`): it translates a coded
message and shows the German fallback for any other.

**Reach for `useLtAuthClient()` before writing `$fetch` against `/iam/*`.** Until
nuxt-extensions 1.17.0 the client's spread promised ~14 methods at the type level that were
`undefined` at runtime, so three projects independently met a `TypeError`, concluded the
library did not support the call, and rebuilt it against raw `$fetch` — this template among
them. The methods are passed through explicitly now. What still has no client method is
`/iam/features`, which is a nest-server endpoint rather than a Better-Auth one; that one
stays on `$fetch`.

Two rules when calling the verification endpoints, both of which cost somebody a debugging
session:

- **`callbackURL` must be absolute** and is passed through untouched. Better Auth resolves a
  relative value against the API origin, so `/auth/verify-email` becomes
  `api.<host>/auth/verify-email` — the mail goes out and the link 404s.
- **Do not pass `callbackURL` when VERIFYING.** The endpoint branches on it: with one it
  answers 302 carrying neither token nor status, without one it answers `{ status: true }` as
  JSON. It is not the same parameter as the one that goes into the mail, and confusing the two
  produces a page that reports failure on success.

**2. Classify by `error.code`, never by HTTP status.** Better Auth answers
`POST /reset-password` with five distinct failures under a single 400: `INVALID_TOKEN`
(twice), `PASSWORD_TOO_SHORT`, `PASSWORD_TOO_LONG`, `USER_NOT_FOUND`. `reset-password.vue`
splits them three ways, and the split is what matters, not the wording:

| Class         | Codes                                              | Where it goes                                          |
| ------------- | -------------------------------------------------- | ------------------------------------------------------ |
| Link dead     | `INVALID_TOKEN`, `TOKEN_EXPIRED`, `USER_NOT_FOUND` | Persistent alert, with "request a new link"            |
| Input wrong   | `PASSWORD_TOO_SHORT`, `PASSWORD_TOO_LONG`          | At the field, where the correction happens             |
| Anything else | 429, 5xx, transport failure                        | "Not possible right now, try later" — never "new link" |

The third row is the one that bites: telling somebody to request a new link after a 429
or a 500 sends them back into the path that just failed, and they will loop.

**The error alert must persist, not toast.** nest-server links password-reset mails
straight to the app by default rather than through Better Auth's redirect hop, so nothing
validates the token before the form is shown. Submitting is the only moment anyone learns
their link is dead, and a message that fades while they are still typing a password is
barely better than none.

**`minLength(8)` in the reset form is the only length check that exists.** The client
hashes with `ltSha256` before sending, so Better Auth always sees a 64-character digest
and its own `minPasswordLength` passes unconditionally. Weakening the Valibot rule leaves
no server-side backstop — and nothing fails, which is what makes it dangerous. By the
same mechanism `maxPasswordLength` can never be exceeded: do **not** add an upper bound,
it would reject passwords the server accepts.

**The reset token is stripped from the URL** on mount via `router.replace`. It stays valid
until used or expired, and otherwise survives in browser history and travels with the URL
whenever somebody pastes it asking for help. Do not use `history.replaceState` for this:
vue-router keeps its own copy of the location and writes it into `current` of the entry it
leaves and `back` of the entry it creates, so the token returns to the URL and to
`history.state` on the first in-app navigation.

**A reload keeps the link, and nothing else does.** Stripping the token means a second load
finds none and reports a valid link as dead, with no request and no console error. So the
link is remembered, which is the risk: on a shared device the next person in the tab must
not receive it, or they can set the previous person's password. It is therefore bound to the
history entry that received it (`app/utils/reset-link-memory.ts`): a random id in
`history.state`, the same id next to the token in `sessionStorage`. It comes back only when
the Navigation Timing type is `reload`, the id matches, **and** the page was left less than
30 seconds ago. All three are needed. The type counts for the whole document, so a redirect
after reloading the login page passes it. The id survives "Back", so `back_forward` must not
qualify. The time covers what no code of ours sees: "Back" onto a proxy's error page or a
maintenance page runs nothing, and the reload after it still finds the id and the link; so
`pagehide` stamps the link and the window counts from there, not from the arrival. Every other
arrival erases the link, and so do leaving the form inside the app, a return from the
back/forward cache, a successful reset and a rejection by the server. Input and system errors
keep it for the retry. Erasing on mount alone is not enough: until the bundle has arrived,
"Back" plus a reload is a reload of the entry with the id, so an inline script in the document
head (`ERASE_RESET_LINK_SCRIPT`) erases first. A project with its own CSP has to allow that
script, as it does Nuxt's; without it the other checks still hold.
`tests/e2e/auth-reset-password-token.spec.ts` pins both halves; Safari is unverified. None of
this removes the visit from the browser's own history, where the link stays until it expires.

**`verify-email` keeps the address and the token out of the URL.** Login and sign-up hand the
address over in the history entry (`navigateTo({ path, state: verifyEmailState(email) })`,
`app/utils/verify-email-memory.ts`), never as `?email=`. The verification mail links with
`?token=…` (before nest-server 12.6.0 with `&email=…` as well), so the page reads both and moves them
out through `router.replace` before any request. The history entry keeps the address for "send a new
e-mail" across a reload and notes an accepted link, so a reload confirms instead of waiting. Never put
an address into a query: `tests/unit/auth/no-address-in-url.spec.ts` reads every page for it, and
`tests/e2e/auth-verify-email-url.spec.ts` runs the flow against a real API.

**"Send a new e-mail" goes by token where the API takes it.** While `GET /iam/features` reports
`resendVerificationByToken` (nest-server 12.6.0+), a refused link's token goes to
`POST /iam/resend-verification-email`; the API mails the address the token belongs to and answers it
masked (`k***@example.com`), so nobody types the address and it never travels. The answer is the
same for an account that is verified already, so the page shows only the masked address the API
answered. A refused token stays in the history entry (`deadToken`) only when it is sealed (a compact
JWE): a readable token from a mail sent before 12.6.0 names the address and the user id, and a 5xx
says nothing about the link. Without the flag the page sends to the address it knows, and without
one it asks for it in a field; the typed address stays in the form, neither in the URL nor in the
history entry. One answer means that no mail went out: `reason: 'EMAIL_CHANGE'` (nest-server 12.24.6+,
only in projects with Better Auth's `user.changeEmail`). The link belongs to a change of the address, so
the page asks the user to start that change again and offers no mail, also after a reload (`emailChange`
in the history entry). Same wording as in the Angular starter.
`tests/unit/pages/auth-verify-email.test.ts` pins every way; the E2E helper finds tokens of both log
formats (`UserKey` from 12.6.0 on, the readable JWT before).

**Locally, the page says where the link is.** A local API without SMTP sends no mail and only logs the
link (`[EMAIL VERIFICATION] … URL: …` in its terminal). While the page waits for the link, it shows
"Lokal ohne SMTP" with that hint, only when `runtimeConfig.public.appEnv` is exactly `local`
(`NUXT_PUBLIC_APP_ENV=local`, or `nuxt dev` without the variable). Every other value, an empty one or
none, shows nothing, so a deployed stage never does. Same wording and place as in the Angular starter.

**Plausible runs only with an analytics host set explicitly.** `@nuxtjs/plausible` 4.0.0 is on by
default and falls back to `https://plausible.io` without an `apiHost`. CI builds leave
`NUXT_PLAUSIBLE_API_URL` unset, so before 2.37.0 every generated project reported its pageviews
there. Now the module stays registered but idle (`enabled: false`), which keeps `useTrackEvent` and
`useTrackPageview`, and `app/plugins/plausible.client.ts` starts the tracker only while
`runtimeConfig.public.plausible.apiHost` holds a host: `NUXT_PLAUSIBLE_API_URL` at build time (the
Dockerfile takes it as a build arg) or `NUXT_PUBLIC_PLAUSIBLE_API_HOST` on the stage, which wins.
Without one there is no tracker, no request and no preconnect. Keep `apiHost` an empty string, never
undefined: undefined lets the module default back in, and the stage variable only lands on a key the
build wrote. Do not switch `enabled` on: the module's plugin would start next to this one, with the
fallback and without the masks (its `proxy` option needs `enabled`, so it is out too).
`tests/unit/plugins/plausible-tracker.test.ts`
resolves the real config with the real module defaults.

**Plausible sees nothing that names a person or opens an account,** whichever server receives it.
Its tracker reports `location.href` the moment it starts, before a page can strip anything, and
repeats that URL in the `engagement` event: measured on a built server, a reset link handed its
token to the analytics host, and `verify-email` added the e-mail address. So every event's URL and
referrer pass the `transformRequest` that `plausible.client.ts` hands the tracker:

- `analyticsUrl` (`app/utils/analytics-url.ts`) keeps the origin and the path, every segment that
  could identify somebody masked as `:id` (ObjectId, UUID, five digits or more, `@`, 16 characters or
  more that are no lower-case slug, the segment after `share`, `s`, `token` and the like). Of the
  query only `utm_source`, `utm_medium`, `utm_campaign`, `ref` and `source` survive, with a plain
  label as value, and `gclid` / `msclkid` as `1`. A path that resolves to one of the app's static
  routes keeps its segments (`staticRoutes(router)`, passed by both plugins), so `/invite/accept`
  stays itself next to `/invite/[code]`; the masks are for dynamic routes and unknown paths. A
  project with a short code behind its own word (`pages/einladung/[code].vue`) adds that word to
  `PROJECT_TOKEN_SEGMENTS`, with a test.
- `analyticsReferrer` cuts the referrer to its origin. No event option reaches it, and
  `Referrer-Policy: strict-origin` only covers links inside the app: a visitor from another site
  brings what that site lets through.

`plausible.autoPageviews` stays `false`: `app/plugins/plausible-pageviews.client.ts` sends the
pageviews through `reportPageviews`, one per new path. The tracker's automatic link, download and
form capture stays off whatever the module options say, because those events carry the clicked
address as a property the masks do not see. A custom event (`useTrackEvent`, `window.plausible`) gets
its URL masked too, and so does the `url` the tracker adds by itself to a click on an element tagged
`plausible-event-name=…`; every other prop goes out as it is: no e-mail, no name, no id in them.
`plausible.hashMode` does not work with this: the URL loses its fragment.

To measure any of this, use a hostname other than `localhost` and set `window.__plausible = true`:
the tracker ignores localhost and `navigator.webdriver`, so an automated browser otherwise reports
nothing at all, which reads like a clean result. `tests/unit/utils/analytics-url.test.ts` runs the
real tracker and has one case per masking rule.

`tests/unit/auth/error-translation-contract.spec.ts` guards the layer underneath: it runs
against the `ERROR_CODE_REGEX` **shipped by the installed package** rather than a copy,
and pins the silent-failure mode — when the `/i18n/errors/:locale` fetch fails at app
start the table stays empty, `translateError` falls through to the English developer text,
and a broken translation layer becomes indistinguishable from a working one. `isLoaded` is
the only signal that tells them apart.

## Security Overrides (pnpm)

All workspace-scoped pnpm settings — `overrides` (CVE patches for vulnerable transitive deps), `minimumReleaseAgeExclude`, and build-script approvals (`allowBuilds` / `onlyBuiltDependencies`) — live in **`pnpm-workspace.yaml`**, each with an inline comment stating its reason (CVE/advisory). The detailed advisory list is therefore the file itself, not duplicated here.

Rules that matter when touching them:

- **Location:** these keys MUST be in `pnpm-workspace.yaml`, never in `package.json`'s `pnpm` block — pnpm 11 silently ignores the latter, regressing `pnpm audit` to several vulnerabilities. The file has NO `packages:` field (single-package project). Override targets are fixed versions (no ranges) to avoid silent major-version jumps.
- **Only override what this project resolves:** a dead override (package not in the lockfile) is useless and, inside an `lt fullstack` monorepo, a range selector can shadow the api's override and re-introduce a CVE. Backend-only packages (e.g. `hono`) are owned by nest-server. Check with `grep "'\?<pkg>@[0-9]" pnpm-lock.yaml`.
- **Suppression is the last resort, and "unfixable" needs proof.** `auditConfig.ignoreGhsas` silences one advisory by GHSA id — the only tool here that makes `pnpm audit` green while the vulnerability is still present. Before reaching for it, work the ladder: (1) can an `overrides` entry raise it? (2) if the patched release changed its export shape, can a `patchedDependencies` entry adapt the ONE consumer that breaks? (3) only then suppress. Step 2 is the one that gets skipped: the root `pnpm-workspace.yaml` carried a suppressed high-severity brace-expansion advisory whose justification was mechanically correct — `minimatch@3` calls `require('brace-expansion')` as a function, and the only patched release exports a namespace object — but the conclusion was wrong. A one-line patch reading `.expand` off the namespace closed it. Every suppression MUST name the advisory, trace the path, state why steps 1 and 2 both fail, state why the residual risk is acceptable (who runs the code, over what input, whether it reaches a generated project's runtime), give the condition for deleting it, and carry a `Verified <date>`. One id per entry — never a range or a whole package. `scripts/check-suppressions.mjs` (a `check` step) re-checks every entry against the GitHub Advisory Database and the lockfile, and goes red once the entry has no reason left: a fix is installable, the advisory is withdrawn, or the package no longer resolves to a vulnerable version. Red there means "delete the entry and take the fix", never "add another suppression". The one exception is a fix the consumers provably cannot use (a new major they reject, with every consumer on its newest release): declared next to the entry as `auditConfig.unusableFixConsumers.<GHSA>: '<consumer>@<version> + <consumer>@<version> cannot use <fix>'`, it passes as `unusable fix`. Both guards re-check the declaration on every run, by nest-server's rules, and fail with `RE-TEST` once a declared consumer moves or leaves, another package (or a second version of a declared one) pulls an affected version, a declared consumer stops pulling one, or a fix appears that was not rejected. Only edges into a version inside the advisory's ranges count: a subtree already lifted to the fixed release is no consumer of the vulnerability, and an edge whose version cannot be read counts (fail-closed). Both guards match an edge by the package it pulls, so an npm alias (`mm-cjs: minimatch@5.1.9`) counts as a minimatch edge. In an `lt fullstack` monorepo the declaration has to name the consumers of **every** sub-project, because the root lockfile holds them all: one hoisted from nest-server-starter alone names only the API's.
- **An override has to keep closing what it was written for.** `scripts/check-overrides.mjs` (a `check` step, also `pnpm run check:overrides`) reads the overrides next to the audit report and fails when one delivers a version its advisory still covers (TOO LOW) or does not reach the vulnerable path (NOT MATCHING). It warns about overrides that change nothing in the resolved tree: the package left it, a parent in front of a `>` left it or no longer depends on the package, or the selector matches no version any more (since 2.34.0; the older copy looked at the package after the `>` only, so `archiver-utils>glob` stayed silent after archiver-utils was gone). It also re-checks every suppression against the GitHub Advisory API, and where the advisory names no fix, against the registry: a stable release outside every vulnerable range and past `minimumReleaseAge` counts as one (GitHub still listed none for node-forge's GHSA-86w9-cpqp-85rv a day after 1.4.1 shipped). A run that could not look (no audit report, advisory service down) exits 0, and `check` shows it as "NOT verified" instead of a tick. The script and its spec (`tests/unit/check-overrides.guard.spec.ts`) are ported from nest-server; take fixes from there rather than forking them here. Inside an `lt fullstack` monorepo the CLI hoists the overrides to the root, so the copy in `projects/app` finds nothing to check, and the root's own guard covers them.
- **A patch is legitimate when the break is a shape change, not a behaviour change.** `patchedDependencies` is the right tool when a patched release is functionally identical but structurally incompatible with one consumer. Verify the equivalence before patching (run the old and new function against the same inputs and compare), keep the patch to the adapter line, and record the verification in the comment. The one other legitimate case is a **backport**: upstream has merged a fix but not released it. Then the patch must match the merged change exactly, name the upstream PR, come with a test that checks the behaviour rather than the patch, and say which release removes it. `reka-ui@2.11.0` is the current example (toast announcer hidden from screen readers, reka-ui#3050, guarded by `tests/unit/toast-live-region.test.ts`). Never write a fix of our own into a dependency. Note that patch files must reach the Docker build context — the `Dockerfile` copies `patches/` for exactly this reason. In an `lt fullstack` monorepo they must also reach the **root** `pnpm-workspace.yaml`: pnpm reads `patchedDependencies` only there, so an override that gets hoisted without its patch installs the package unpatched. For the former `simple-git` override that meant `nuxt prepare` (postinstall) aborted the first install with "does not provide an export named 'default'" (measured 2026-10-06). The reverse trap is just as hard: once the patched package leaves the tree, pnpm stops every install with `ERR_PNPM_UNUSED_PATCH`. Drop the override, the `patchedDependencies` entry and the patch file in one change (the `simple-git` trio went on 2026-10-20, after `@nuxt/devtools` 3.4.3 dropped the dependency).
- **A cross-major override needs its export shape checked.** Lifting a package across a major can change its CJS shape from a callable to a namespace object, which breaks `require('pkg')(…)` at runtime rather than at install time. Measure it (`typeof require('<pkg>')` on each version in the range), name the consumers, and record the result in the comment. Worked example, from the `minimatch@>=5.0.0 <10.2.6` entry this file carried until 2026-09-26: 5.x–8.x export a callable, 9.x and 10.x a namespace object, so the lift was safe only because the one 5.x–8.x consumer in the tree (`readdir-glob`) did `const { Minimatch } = require('minimatch')` rather than calling it.
- **An override is only dead if a fresh resolve says so.** Test it in a scratch copy WITHOUT `pnpm-lock.yaml` and WITHOUT `node_modules` — pnpm quietly reuses `node_modules/.pnpm/lock.yaml` as a resolution hint when the lockfile is missing. Against the committed lockfile, an entry can look load-bearing only because the lockfile still records what it once replaced: removing 11 entries on 2026-09-26 brought back three high advisories until the lockfile was re-resolved, after which `pnpm audit` was clean without them. `lt fullstack init` always resolves fresh, so the fresh tree is the one generated projects get.
- **`minimumReleaseAge`** (pnpm 11 default: 1 day) quarantines freshly published versions against supply-chain attacks. Our own packages are exempt via the `@lenne.tech/*` glob (installable the moment they publish); third-party exemptions are exact `pkg@version`, deliberate and temporary. Never disable the policy globally (`minimumReleaseAge: 0` / `trustLockfile: true`). After bumping `@lenne.tech/*`, run a full `pnpm install` (not just `pnpm run check`) so pnpm's state cache picks up the exclude.

## Notable Version Changes (v2.5.x)

- **TypeScript 5.9 -> 6.0:** Changes `erasableSyntaxOnly` default and tightens module resolution. Run `pnpm run build` to verify no type regressions after upgrading existing projects.
- **@nuxtjs/seo 3.4 -> 5.1:** Major rewrite (v4 was skipped). The OG image engine switched to `@shikijs/*` for syntax highlighting (SSR/build-time only). `nuxt.config.ts` SEO options are backwards-compatible. The 30 `ignoredOptionalDependencies` entries it needed for clean installs were removed on 2026-10-24 together with @nuxt/image: a fresh resolve contains neither sharp nor resvg any more.