# Nuxt Base Template

A production-ready Nuxt 4 SSR starter with TypeScript, Tailwind CSS v4, NuxtUI v4, and Better Auth.

## Requirements

- Node.js >= 22
- npm >= 10

## Setup

Install dependencies:

```bash
npm install
# or
npm run init
```

Copy environment variables:

```bash
cp .env.example .env
```

Configure your `.env` file with the required values (see Environment Variables section below).

The project's name and repository link live in `app/utils/site.ts`. `SITE_NAME` is the browser
title and the name in the header. `SITE_REPO_URL` is the target of the GitHub buttons in header,
footer and start page; `null` hides them. `lt fullstack init` and `lt frontend nuxt` set the name
to the project name and the link to `null`. Keep both declarations on one line each: the CLI
rewrites them as text (`tests/unit/site-contract.test.ts`).

## Development

Start the development server on http://localhost:3001

```bash
npm run dev
```

Inside an `lt fullstack` workspace use `lt dev up` instead — it serves app and API
behind stable HTTPS URLs and injects the project-specific environment.

## Production

Build the application for production:

```bash
npm run build
```

Preview production build locally:

```bash
npm run preview
```

Build for specific environments:

```bash
npm run build:develop    # Development environment
npm run build:test       # Test environment
npm run build:prod       # Production environment
```

### Docker (Production Image)

The production `Dockerfile` is a multi-stage build (non-root runner, self-contained
Nitro output, digest-pinned base). It is built with the **monorepo root** as build
context — the same context `lt-monorepo/docker-compose.yml` uses — so pnpm can
resolve the workspace:

```bash
# From the monorepo root (-f points at the app Dockerfile):
docker build -f projects/app/Dockerfile --build-arg APP_VERSION_COMMIT=$CI_COMMIT_SHA .
```

- **`APP_VERSION_COMMIT`** (runner build-arg) → injected at runtime as
  `NUXT_PUBLIC_APP_COMMIT` and surfaced under `/app/admin/system`. It lives in the
  runner stage on purpose, so the volatile SHA never invalidates the cached
  `nuxt build` layer.
- **`APP_VERSION_BUILD`** (runner build-arg) → the CI pipeline counter, injected at
  runtime as `NUXT_PUBLIC_APP_BUILD`. `/app/admin/system` and `GET /api/build-identity`
  then show the version as `<Major>.<Minor>.<Build>`: Major.Minor from `package.json`
  (raised by hand), the build number in the patch position. The cluster deploy pipeline and
  the lt-monorepo CI (TurboOps) pass it; without it the `package.json` version is shown.
- **`NUXT_PUBLIC_APP_ENV`** (builder build-arg, optional) → pass
  `--build-arg NUXT_PUBLIC_APP_ENV=development` to bake the bug.lt reporter into a
  **staging** image. Leave unset for production (the reporter is then never built
  and cannot be re-enabled at runtime).
- The container listens on **port 3000** (`EXPOSE 3000`, `HOST=0.0.0.0`); compose
  maps host `3001` → container `3000`. A `HEALTHCHECK` probes `GET /`.
- **Other platforms build without emulating the build.** `deps` and `builder` run on the
  platform of the machine that builds (`FROM --platform=$BUILDPLATFORM`), only the runner
  on the target. `docker buildx build --platform linux/amd64,linux/arm64 …` therefore runs
  `pnpm install` and `nuxt build` once, natively, and `--platform linux/amd64` on Apple
  silicon emulates only the runner. A guard in the runner fails the build when a native
  addon for another architecture reaches `.output` (none in the template; sharp through
  `@nuxt/image` would be one). Needs BuildKit, the default since Docker 23 and the builder
  of `docker compose build`.

Local development does **not** use Docker — run `lt dev up` (see above). Migrating
an existing fork? See [`migration-guides/2.11.0-docker-workflow.md`](../migration-guides/2.11.0-docker-workflow.md)
and [`migration-guides/2.16.0-build-dir-isolation.md`](../migration-guides/2.16.0-build-dir-isolation.md).

## Code Quality

Run linting and formatting checks before committing:

```bash
npm run check           # Run lint + format check
npm run fix             # Auto-fix lint + format issues
npm run lint            # OxLint only (app/ + server/)
npm run format          # OxFmt format only
npm run prepare:ide     # Refresh the IDE's .nuxt/ types after a check
npm run clean           # Remove every generated build/output dir
```

**`check` and `nuxt dev` can run side by side.** The gates build into `.nuxt-check/`
rather than the `.nuxt/` the dev server and your IDE use — sharing it made a parked
dev server rewrite the generated `tsconfig.json` mid-type-check, which surfaced as
TS2307 on every `~`/`#` alias, on code that was fine.

The trade-off: the gates no longer refresh the editor's types as a side effect. If
your IDE shows errors right after a `check`, run `npm run prepare:ide`.

## SSR caching

`server/plugins/html-no-cache.ts` sends `Cache-Control: private, no-cache` plus
`Vary: Cookie` on SSR HTML, so a browser cannot serve a cached pre-deploy document
that still references the old hashed `/_nuxt/*` bundles. Hashed assets keep their
`immutable` header — they bypass the renderer entirely.

The plugin backs off when `routeRules` already set a `cache-control`, so an
`swr`/`isr` setup keeps working. To opt out entirely, delete the file; Nuxt's app
manifest still self-heals a stale build, just one reload later.

## Testing

Run E2E tests with Playwright:

```bash
npm run test
```

## API Integration

Generate TypeScript types from OpenAPI schema:

```bash
npm run generate-types
```

The API URL is resolved, never guessed: `NUXT_API_URL` if set, otherwise
`<repo-root>/.lt-dev/.env` (written by `lt dev up`), otherwise the run fails with
an explanation. A URL belonging to a _different_ `lt dev` project is rejected —
generating from a foreign contract used to succeed silently (DEV-2802).

## Tech Stack

| Technology          | Version | Description                      |
| ------------------- | ------- | -------------------------------- |
| Nuxt                | 4.6.x   | Vue 3 meta-framework with SSR    |
| TypeScript          | 6.0.x   | Strict type checking             |
| Tailwind CSS        | 4.3.x   | Utility-first CSS (Vite plugin)  |
| NuxtUI              | 4.12.x  | Component library with dark mode |
| Pinia               | 4.1.x   | State management                 |
| Better Auth         | 1.7.x   | Authentication framework         |
| @nuxtjs/seo         | 6.0.x   | SEO, sitemap, robots, Schema.org |
| Playwright          | 1.64.x  | E2E testing                      |
| @hey-api/openapi-ts | 0.99.x  | API client code generation (dev) |
| Valibot             | 1.5.x   | Schema validation                |

## Key Features

### Authentication (Better Auth)

- Email/password authentication with client-side SHA256 password hashing
- Two-factor authentication with backup codes: authenticator app (TOTP), and a code by e-mail where the API offers it (nest-server 12.20.1+, `betterAuth.twoFactor.otp`)
- Passkey/WebAuthn support
- Sign-in through social providers the API configures (single sign-on, e.g. Microsoft Entra ID), optionally silent
- Password reset flow
- Pre-built pages: login, register, forgot-password, reset-password, 2fa, callback (social sign-in)
- Route middleware: `auth.global.ts`, `admin.global.ts`, `guest.global.ts`

**Requirements:** the backend must run `@lenne.tech/nest-server` **11.36.1+** for the
password reset. Older versions wire no `emailAndPassword.sendResetPassword` hook, so
`POST /iam/request-password-reset` answers `RESET_PASSWORD_DISABLED` and sends nothing —
no matter what this app supplies. Everything else on the list works on older backends.

The app's public origin must also be in the backend's `trustedOrigins`, **exactly and
without a wildcard**: `redirectTo` is validated against that list and the reset redirect
carries a live one-time token, so a wildcard hands that token to any origin it admits.
nest-server warns at boot from 11.36.1 if it finds one.

**No self sign-up? Close it in the API, not only in the app.** Deleting
`app/pages/auth/register.vue` or its link removes the form, not the endpoint:
`POST /iam/sign-up/email` stays open, and anybody can create an account with a plain request.
A project that is invitation-only sets `betterAuth.emailAndPassword.disableSignUp: true` in the
API's config (nest-server; from 12.3.0 it closes sign-up through social providers too).
`GET /iam/features` then reports `signUpEnabled: false`, the login page hides its "Registrieren"
link, and `/auth/register` sends visitors to the login, so the page can stay.

**Sign-in through providers alone (SSO only).** Switch e-mail and password off in the API
(`betterAuth.emailAndPassword.enabled: false`, nest-server 12.11.0+) and configure a provider (below).
`GET /iam/features` then reports `emailAndPassword: false`, and the login page shows only the provider
buttons: no form, no "Passwort vergessen?", no "Registrieren"; `/auth/register` and
`/auth/forgot-password` send visitors to the login. The passkey button follows `passkey`, which 12.11.0
switches off with the form unless the API keeps it. With no method left, the page shows a hint. An older
API does not report the field, and the form stays. `/app/settings/security` shows two-factor
authentication and passkeys only while the API supports them. `/auth/setup` asks for a password all
the same (`POST /system-setup/init` wants one); the first admin signs in through a provider whose account
carries the same address, which Better Auth links only when the provider reports the address as verified:
GitHub does, Microsoft Entra ID with the optional ID token claim `verified_primary_email`. Never use
`trustedProviders` for that (see `AUTH.md`).

Set `NUXT_PUBLIC_SITE_URL` on every deployed stage — it is the origin the reset and
verification links are built from (see [Environment Variables](#environment-variables)).
Unset, the app falls back to the browser's origin and logs a console warning; that is
right for a single-origin deployment and wrong behind a proxy or vanity domain.

**Sign-in through a social provider (SSO).** Configure the provider in the API
(`betterAuth.socialProviders.<id>` in nest-server, for example `microsoft` with client id, client
secret, tenant id and `disableProfilePhoto: true`; redirect URI at the provider:
`<API URL>/iam/callback/<id>`). Better Auth would store the Microsoft photo as an inline image, which
the library leaves out of the auth-state cookie, so the app would not show it anyway, and the API
saves a Microsoft Graph request per sign-in. `GET /iam/features`
then lists it, and the login page shows a button for it. With
`NUXT_PUBLIC_AUTH_SILENT_PROVIDER=<id>` the login page also tries once per tab to take over an
existing provider session without showing anything (`prompt=none`); without one, or when the
provider would have to show its consent screen or account picker, the form stays without a message.
With that setting the page opens with "Anmeldung wird geprüft …" instead of the form, already in the
server's HTML, and shows the form as soon as it knows the attempt will not run: a mark in browser
storage, the provider not listed, `/iam/features` failed or no answer within three seconds.
After "Abmelden" no tab of this browser signs in silently until the next completed sign-in (the mark
is in `localStorage`, shared by every tab and kept after they close). When the app
cannot store the sign-in (a browser drops an auth-state cookie over 4096 bytes), the callback page
sends the visitor to the login page with a message instead of starting the next attempt. Measured with
Microsoft Entra ID (single tenant, Chromium): with a provider session the user was in the app
after about two seconds without interaction; without one the login page showed the provider
button, without a loop; after "Abmelden" it stayed on the login form. A refused account sees
"Kein Zugang". The provider's own error text never reaches the page: the server redirects it out
of the URL before rendering. Details: `CLAUDE.md`, section "Sign-in through a social provider".

**Tenant id, `scope` and `disableProfilePhoto` need `@lenne.tech/nest-server` 12.10.0 or later.** Up
to 12.9.4 the API hands Better Auth only client id, client secret and `disableSignUp` and drops the
rest without a warning. Microsoft then signs in through `common`: every Microsoft organisation and
personal accounts get in, although the configuration names one tenant.
Take 12.10.1 or later: the security release on top of 12.10.0 closes unauthenticated DoS paths in
the GraphQL upload parser and the complexity check.

Symptom guide when a reset does not arrive: a `403 INVALID_REDIRECT_URL` means the origin
is missing from `trustedOrigins` or `NUXT_PUBLIC_SITE_URL` is wrong; a
`RESET_PASSWORD_DISABLED` means the backend is older than 11.36.1; no error at all plus no
mail usually means the mail service is not configured on the backend.

### UI & Styling

- NuxtUI v4 component library
- Dark/light mode support
- Transition components (Fade, Slide, FadeScale)
- Modal components with `useOverlay` pattern

### SEO & Analytics

- Sitemap generation (`@nuxtjs/seo`), from the list of public pages in `server/utils/public-pages.ts`
- `/llms.txt` and `/.well-known/ard.json` for AI assistants, from the same list: production only, 404 on every other stage and without `NUXT_PUBLIC_SITE_URL`
- robots.txt configuration
- OG image generation (off by default: switch it on together with `defineOgImage()` and a fixed `NUXT_APP_SECRET`, see `ogImage` in `nuxt.config.ts`)
- AI Ready (Markdown versions of every page) and Skew Protection (service worker), both bundled with @nuxtjs/seo 6: off by default, see `aiReady` / `skewProtection` in `nuxt.config.ts` for why and how to switch them on
- Plausible Analytics: off unless an analytics host is set (`NUXT_PLAUSIBLE_API_URL` at build time or `NUXT_PUBLIC_PLAUSIBLE_API_HOST` on the stage), and never sent a token, e-mail address, record id or click id; see `CLAUDE.md`

### File Upload

- TUS resumable uploads (`tus-js-client`)
- Pre-built `TusFileUpload.vue` component
- Progress tracking and error handling

### Developer Experience

- OxLint for fast linting
- OxFmt for code formatting
- Auto-generated API client from OpenAPI
- Bug reporting to Linear (dev only via `@lenne.tech/bug.lt`)
- VueUse composition utilities
- dayjs for date/time handling

## AI Assistant

Ready-to-use UI for the `@lenne.tech/nest-server` **AI module**, built on the
`useLtAi*` composables from `@lenne.tech/nuxt-extensions` (NuxtUI + Valibot + toasts).

| Route                        | Audience | Purpose                                                                |
| ---------------------------- | -------- | ---------------------------------------------------------------------- |
| `/app/ai`                    | any user | Streaming chat (`AiChat`) with confirmation flow + token bar + popover |
| `/app/settings/ai`           | any user | Pick the personal default connection + view token usage                |
| `/app/settings/ai-prompts`   | any user | Manage own re-usable prompts ("Vorlagen"), share with tenant           |
| `/app/admin/ai/connections`  | admin    | Connection CRUD + capability auto-detection                            |
| `/app/admin/ai/preferences`  | admin    | Tenant/user default connections (+ enforced)                           |
| `/app/admin/ai/budgets`      | admin    | Per-user/tenant token & prompt limits                                  |
| `/app/admin/ai/interactions` | admin    | Prompt audit log (requires `ai.audit`)                                 |
| `/app/admin/ai/slots`        | admin    | System-prompt slot editor: override / reset / soft-delete defaults     |
| `/app/admin/ai/prompt-hints` | admin    | Learned hint review (approve / reject / activate)                      |

Components live in `app/components/Ai/`: `AiChat`, `AiMessage`, `AiConnectionPicker`,
`AiContextWindow`, `AiPlaceholderHint`, `AiPromptPicker`, `AiTokenBar`, `AiUsageBadge`,
`ModalAiConnection`. The header navigation gains three AI entries for authenticated users
("KI-Assistent", "KI-Vorlagen", "KI-Einstellungen"; admins also see "Administration").
Admin routes are gated by `app/middleware/admin.global.ts` (which delegates the
role check to the auto-imported `isAdminUser()` helper in `app/utils/`).

**Shown only while the API runs its AI module (since 2.34.0).** The app reads the public
`GET /ai/status` through `useLtAiStatus()`. While it answers 404, which is the default of
nest-server-starter (no `ai` block), the AI links, the admin dashboard's AI cards and the AI
routes stay hidden: `app/middleware/ai.global.ts` sends the routes `isAiRoute()` lists
(`app/utils/ai-routes.ts`) to `/app`. The MCP card on `/app/settings/ai` shows only while the API
runs an MCP server. Switching the API's module on (an `ai` block, or `NSC__AI__ENCRYPTION_SECRET`)
is all the app needs.

**Removing the AI UI entirely:** keep `ltExtensions.ai.enabled: true` until the code that uses the
AI composables is gone. The layout and `ai.global.ts` call `useLtAiStatus()` on every page, and
with `false` that auto-import does not exist, so every page would break. Delete
`app/components/Ai/`, `app/pages/app/ai/`, `app/pages/app/admin/ai/`,
`app/pages/app/settings/ai*.vue`, `app/middleware/ai.global.ts` and `app/utils/ai-routes.ts`; remove
the AI links and the `useLtAiStatus()` / `loadAiStatus()` lines from `app/layouts/default.vue` and
the AI cards and the `aiEnabled` filter from `app/pages/app/admin/index.vue`. Then set it to `false`.

**Requirements:** the backend must run the `@lenne.tech/nest-server` AI module, 12.3.1 or later
(older versions answer `GET /ai/status` with 404 and the app hides the AI pages), with at least one
connection (admin-created or seeded via `AI_BASE_URL`). The expected REST routes are
`/ai/{status,prompt,stream,connections,preferences,budget-limits,interactions,slots,prompts,
prompt-hints,placeholders,usage,settings,features}`. The streaming
endpoint (`POST /ai/stream`) flows through the existing `/api` dev proxy. Configure the
client base path in `nuxt.config.ts` (`ltExtensions.ai.basePath`, default `/ai`).

## Environment Variables

Create a `.env` file with the following variables:

```env
# Required — NUXT_PUBLIC_SITE_URL is the public origin of THIS app and must be set
# on every non-local stage; see the note below the block.
NUXT_PUBLIC_SITE_URL=http://localhost:3001
NUXT_API_URL=http://localhost:3000
NUXT_PUBLIC_API_URL=http://localhost:3000
# Deployment environment. Build-time: any value other than `production` bakes the
# bug.lt reporter into the bundle; unset resolves to `production`.
# Runtime: relabels a running container (cannot enable an un-built reporter).
NUXT_PUBLIC_APP_ENV=local
NODE_ENV=development
```

**`NUXT_PUBLIC_SITE_URL` in production.** It has a dual role and two different
failure modes:

| Consumer                                              | Resolved                       | Unset behaviour                                                   |
| ----------------------------------------------------- | ------------------------------ | ----------------------------------------------------------------- |
| SEO site config (canonical, OG, sitemap)              | build time **and** per request | falls back to the request's `X-Forwarded-Host`                    |
| `runtimeConfig.public.siteUrl` → auth redirect origin | container start                | client falls back to `window.location.origin`, and logs a warning |

The auth half is the one that bites: the value becomes the origin of the link in a
password-reset mail. Behind a proxy or vanity domain the browser origin is not the
public one, so users receive a link to the wrong host — a failure that surfaces in
their inbox, where nothing is watching.

Use `NUXT_PUBLIC_SITE_URL`, never `NUXT_SITE_URL`: both feed the SEO config, but only
the public form also populates `runtimeConfig.public.siteUrl`. Setting only the latter
yields correct canonicals and a silently empty auth origin.

Optional variables:

```env
NUXT_PUBLIC_WEB_PUSH_KEY=                # Web push notifications
NUXT_PUBLIC_APP_COMMIT=unknown           # Build identity (/app/admin/system); normally injected at runtime/CI
NUXT_LINEAR_API_KEY=              # Bug reporting
NUXT_LINEAR_TEAM_NAME=            # Bug reporting
NUXT_LINEAR_PROJECT_NAME=         # Bug reporting
NUXT_API_SCHEMA=../api/schema.gql # OpenAPI schema path
NUXT_PUBLIC_AUTH_SILENT_PROVIDER=        # Social provider id for the silent sign-in on the login page (e.g. microsoft); empty = off
```

## Project Structure

```
app/
├── assets/css/      # Tailwind CSS styles
├── components/      # Vue components (auto-imported)
│   ├── Ai/          # AI assistant UI (Chat, TokenBar, ContextWindow, ...)
│   ├── Modal/       # Modal components
│   ├── Transition/  # Transition animations
│   └── Upload/      # File upload components
├── composables/     # Composables (auto-imported)
│   ├── use-better-auth.ts   # Auth session helpers
│   ├── use-file.ts          # File utilities
│   ├── use-share.ts         # Share API
│   └── use-tus-upload.ts    # TUS upload logic
├── interfaces/      # TypeScript interfaces
├── layouts/         # Nuxt layouts (default, slim)
├── lib/             # Auth client configuration
├── middleware/      # Route guards (auth, admin, guest)
├── pages/           # File-based routing
│   ├── auth/        # Authentication pages (login, register hardening, 2FA, ...)
│   └── app/         # Protected app pages
│       ├── admin/   # Admin dashboard + AI admin (connections, budgets, slots, ...)
│       ├── ai/      # AI chat
│       └── settings/# User settings (security, ai, ai-prompts, ...)
├── utils/           # Utility functions (auto-imported)
│   ├── app-origin.ts     # Absolute app origin for auth redirect URLs
│   ├── is-admin-user.ts  # Dual-shape admin check (role vs roles[])
│   └── safe-redirect-target.ts  # Validates ?redirect= into a safe same-origin path
└── app.config.ts    # NuxtUI configuration

docs/                # Developer docs (Markdown, not served)
tests/
├── unit/            # Vitest unit tests (utils, composables, env)
└── e2e/             # Playwright E2E tests
    └── helpers/     # Shared test helpers (safe-form-submit, ...)
```

## Documentation

- [Nuxt Documentation](https://nuxt.com/docs)
- [NuxtUI Documentation](https://ui.nuxt.com)
- [Better Auth Documentation](https://www.better-auth.com)
- [Tailwind CSS Documentation](https://tailwindcss.com/docs)
- [Vue 3 Documentation](https://vuejs.org)