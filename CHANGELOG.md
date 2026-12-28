# Changelog

All notable changes to this project will be documented in this file. See [standard-version](https://github.com/conventional-changelog/standard-version) for commit guidelines.

### [4.1.8](https://github.com/lenneTech/nuxt-base-starter/compare/v4.1.7...v4.1.8) (2026-12-28)


### Highlights for adopters

* **Backup codes count as copied only once they are in the clipboard.** Up to 4.1.7 the dialog said "Kopiert" also when the browser refused, or the page had no clipboard without HTTPS. A project created from the template takes over `copyBackupCodes()` from `app/components/Modal/ModalBackupCodes.vue`.
* **nuxt-extensions 4.1.8** adds `useLtConfirmLeave()`: it asks about unsaved input before signing out, while "save" still works. An app with `useLtUnsavedChanges()` calls it first in `handleLogout()`. Nothing else to change when you update: `"@lenne.tech/nuxt-extensions": "4.1.8"` and `pnpm install`.


### Bug Fixes

* **auth:** report backup codes as copied only once they are in the clipboard ([0aa795d](https://github.com/lenneTech/nuxt-base-starter/commit/0aa795d637715d6ad3a300333b37e68d12f728a9))
* **deps:** @lenne.tech/nuxt-extensions 4.1.8 ([1d3a686](https://github.com/lenneTech/nuxt-base-starter/commit/1d3a686719e82c2e233f5a214ea5cc11fad7f218))
* **deps:** node-forge 1.5.0 in the template lockfile ([0023e61](https://github.com/lenneTech/nuxt-base-starter/commit/0023e61392211a192647e05ddfd55b5cca21153a))


### CI/CD

* pin third-party actions, neutral example hosts in tests ([165607a](https://github.com/lenneTech/nuxt-base-starter/commit/165607a60499b84cca670edc146d87822d3868d9))


### [4.1.7](https://github.com/lenneTech/nuxt-base-starter/compare/v4.1.6...v4.1.7) (2026-12-28)


### Highlights for adopters

* **`<LtDataTable>` is for simple lists** (search, sort, paging, selection). The template's `CLAUDE.md` asked for it in every list since 4.1.6; a complex table is the project's own, around `UTable`. A project created from 4.1.6 takes over that line in its `CLAUDE.md`; an existing table stays as it is.
* **nuxt-extensions 4.1.7** fixes two type errors of `<LtDataTable>` in projects with a vendored core, and "Try again" in a list that brings its own `data` (pass `refresh`). Nothing to change when you update: `"@lenne.tech/nuxt-extensions": "4.1.7"` and `pnpm install`.


### Bug Fixes

* **deps:** @lenne.tech/nuxt-extensions 4.1.7 ([3d49249](https://github.com/lenneTech/nuxt-base-starter/commit/3d492499964a595de60d6d38231c5e7ee6ee0788))


### [4.1.6](https://github.com/lenneTech/nuxt-base-starter/compare/v4.1.5...v4.1.6) (2026-12-28)


### Highlights for adopters

* **Every delete asks first.** Up to 4.1.5 one click on the bin deleted AI connections, budgets, preferences, prompt hints, slots, prompt templates and passkeys at once, and a project created from the template still does. The seven pages now ask with `useLtConfirm()`. See the [guide](https://github.com/lenneTech/nuxt-base-starter/blob/v4.1.6/migration-guides/4.1.6-delete-asks-first.md).
* **A table for lists:** `/app/admin/ai/budgets` uses `<LtDataTable>` with search, sort, paging and an error state. The start page does not get heavier.
* **nuxt-extensions 4.1.6** also brings `useLtUnsavedChanges()`, which asks before a page with unsaved input is left. Nothing to change when you update: `"@lenne.tech/nuxt-extensions": "4.1.6"` and `pnpm install`.


### Features

* **ui:** ask before every delete, budgets list on LtDataTable, with @lenne.tech/nuxt-extensions 4.1.6 ([4e2d6f6](https://github.com/lenneTech/nuxt-base-starter/commit/4e2d6f62bf20883ac92ac3a164a0c90222cd7837))


### [4.1.5](https://github.com/lenneTech/nuxt-base-starter/compare/v4.1.4...v4.1.5) (2026-12-28)


### Highlights for adopters

* **Public pages and the built JS and CSS leave the Node server as Brotli or gzip**, with nuxt-extensions 4.1.5 and nothing to configure: `"@lenne.tech/nuxt-extensions": "4.1.5"` and `pnpm install`. Pages under `/app`, `/admin` and `/auth`, and answers to a request with a session or token cookie, an `Authorization` header or a token in the query, stay uncompressed (BREACH). **Check once:** a page elsewhere that shows personal data or carries a token in its path goes into `ltExtensions.htmlCompression.excludePaths`. See the [guide](https://github.com/lenneTech/nuxt-base-starter/blob/v4.1.5/migration-guides/4.1.5-compressed-delivery.md).
* **`/llms.txt` and `/.well-known/ard.json` for AI assistants**, in production only. They and the sitemap take their pages from one list, `PUBLIC_PAGES` in `server/utils/public-pages.ts`; a test fails while a public page is missing there. Optional for an existing project. See the [guide](https://github.com/lenneTech/nuxt-base-starter/blob/v4.1.5/migration-guides/4.1.5-ai-assistant-files.md).
* **better-auth and @better-auth/passkey 1.7.32.** Raise both together, and to the version your API runs.
* **Overrides in `pnpm-workspace.yaml`:** targets tar 8.2.2 ([GHSA-q375-c72j-q2hj](https://github.com/isaacs/node-tar/security/advisories/GHSA-q375-c72j-q2hj), [GHSA-h4px-73qx-fmc4](https://github.com/isaacs/node-tar/security/advisories/GHSA-h4px-73qx-fmc4), low) and minimatch 11.0.28 (three medium advisories in minimatch's own list), and the key `postcss-selector-parser@<6.1.6` (GHSA-67xj-gfww-g738, moderate). `pnpm audit` does not report the tar and minimatch ones, so a project that carries these overrides raises them by hand.
* **Dependencies:** vue-tsc 3.4.5 and a fresh lockfile. mongodb 7.10.1, @playwright/test 1.65.2, TypeScript 6.0.3 and @vueuse/nuxt 14.4.0 stay.


### Features

* **seo:** llms.txt and ard.json for AI assistants, one list of public pages ([cbc31b7](https://github.com/lenneTech/nuxt-base-starter/commit/cbc31b797523292c1c6c151e4f222fa8d9cba03e))


### Bug Fixes

* **deps:** @lenne.tech/nuxt-extensions 4.1.5, better-auth 1.7.32, vue-tsc 3.4.5 and a fresh lockfile ([41b6a7d](https://github.com/lenneTech/nuxt-base-starter/commit/41b6a7debb2a373459ed32337a80fbd2148ee0df))


### [4.1.4](https://github.com/lenneTech/nuxt-base-starter/compare/v4.1.3...v4.1.4) (2026-12-24)


### Highlights for adopters

* **nuxt-extensions 4.1.4** changes only its development dependencies, the shipped code is the one of 4.1.3. No migration: `"@lenne.tech/nuxt-extensions": "4.1.4"` and `pnpm install`.
* **better-auth and @better-auth/passkey 1.7.31.** Raise both together, and to the version your API runs.
* **tar override 8.1.12** (`'@mapbox/node-pre-gyp>tar@<8.0.2': 8.1.12` in `pnpm-workspace.yaml`) closes [GHSA-4fq2-59rh-c7cw](https://github.com/isaacs/node-tar/security/advisories/GHSA-4fq2-59rh-c7cw) (low). `pnpm audit` does not report it, so a project that carries the override raises it by hand.
* **Dependencies:** a fresh lockfile with patch and minor updates of transitive packages, and one version of `@vue/*` instead of two. mongodb 7.10.1, @playwright/test 1.65.2, TypeScript 6.0.3 and @vueuse/nuxt 14.4.0 stay.


### Bug Fixes

* **deps:** @lenne.tech/nuxt-extensions 4.1.4, tar 8.1.12 and a fresh lockfile ([fb720b8](https://github.com/lenneTech/nuxt-base-starter/commit/fb720b8c779a5bbec876e432c8f9a785fa9bf758))
* **deps:** better-auth and @better-auth/passkey 1.7.31 ([c2d6211](https://github.com/lenneTech/nuxt-base-starter/commit/c2d621158aa1ee8c27045789d808e58ce37fcb54))


### [4.1.3](https://github.com/lenneTech/nuxt-base-starter/compare/v4.1.2...v4.1.3) (2026-12-23)


### Highlights for adopters

* **Sign-in codes by e-mail as the second factor.** With nest-server 12.20.1 and `betterAuth.twoFactor.otp` (off by default, `NSC__BETTER_AUTH__TWO_FACTOR__OTP__ENABLED=true`), the security page turns 2FA on with a code by e-mail next to the authenticator app and shows the backup codes, and `/auth/2fa` mails and checks the code. Users with an authenticator app stay on it. A reload while the mail is open, as phone browsers do it, keeps the sign-in going. Nothing changes while the API leaves it off. See the [guide](https://github.com/lenneTech/nuxt-base-starter/blob/v4.1.3/migration-guides/4.1.3-two-factor-email-codes.md).
* **nuxt-extensions 4.1.3** carries the client half (`useLtAuth().twoFactorMethods`, `twoFactor.sendOtp()`, `twoFactor.verifyOtp()`): `"@lenne.tech/nuxt-extensions": "4.1.3"` and `pnpm install`. The new pages do not typecheck against an older version.
* **Dependencies:** vue 3.5.48, vue-tsc 3.4.4, @vitejs/plugin-vue 6.1.2, oxlint 1.99.0, oxlint-tsgolint 7.1.2000, oxfmt 0.84.0, lint-staged 17.7.1, rimraf 6.1.6, @iconify-json/lucide 1.2.169 and fresh lockfiles. The new linter and formatter change nothing in the template or in the `lt components add` / `lt blocks add` files. mongodb stays 7.10.1 (nest-server peers `<8`), better-auth 1.7.29, @playwright/test 1.65.2, TypeScript 6.0.3 and @vueuse/nuxt 14.4.0.


### Features

* **auth:** sign-in codes by e-mail as the second factor ([87b33ac](https://github.com/lenneTech/nuxt-base-starter/commit/87b33ac3a81d6e3ff993f564a5cd2bb2f767b6c7))


### Bug Fixes

* **deps:** @lenne.tech/nuxt-extensions 4.1.3, vue 3.5.48, vue-tsc 3.4.4, oxlint 1.99, oxfmt 0.84 and patch updates ([4696b7b](https://github.com/lenneTech/nuxt-base-starter/commit/4696b7b309a284c841a43fe8551721695dd83871))


### [4.1.2](https://github.com/lenneTech/nuxt-base-starter/compare/v4.1.1...v4.1.2) (2026-12-18)


### Highlights for adopters

* **nuxt-extensions 4.1.2.** Uploading a file that was already uploaded no longer starts with a `HEAD /tus/<id>` 404: `useLtTusUpload()` removes the resume entry of a finished upload. Nothing to do: `"@lenne.tech/nuxt-extensions": "4.1.2"` and `pnpm install`.
* **The app image builds on the build machine's platform.** `deps` and `builder` run `FROM --platform=$BUILDPLATFORM`, only the runner on the target. A multi-platform build (`docker buildx build --platform linux/amd64,linux/arm64`) runs `pnpm install` and `nuxt build` once and natively instead of once per platform under emulation, and an amd64 build on Apple silicon emulates only the runner. A guard in the runner fails the build when a native binary in `.output` is built for another architecture (sharp through `@nuxt/image` would be one; the template has none). Needs BuildKit, the default since Docker 23 and the builder of `docker compose build`. A project that takes the Dockerfile also widens the stage pattern in `tests/unit/plugins/plausible-tracker.test.ts`, which otherwise skips without an error. See the [guide](https://github.com/lenneTech/nuxt-base-starter/blob/v4.1.2/migration-guides/4.1.2-docker-cross-build.md).
* **Dependencies:** vue-tsc 3.4.2, @nuxt/ui 4.13.3, pinia 4.1.1, @pinia/nuxt 1.0.4, @nuxtjs/seo 6.2.1, mongodb 7.10.1 and @iconify-json/lucide 1.2.167. better-auth stays 1.7.29 until nest-server-starter and ng-base-starter move with it; TypeScript 6.0.3, @vueuse/nuxt 14.4.0 and @playwright/test 1.65.2 stay too.


### Features

* **docker:** build deps and builder on the build platform, and fail the image on native binaries of another architecture ([aa280cc](https://github.com/lenneTech/nuxt-base-starter/commit/aa280cc39c5c6c87997b46cc74d6ae5aedfd4998))


### Bug Fixes

* **deps:** @lenne.tech/nuxt-extensions 4.1.2, vue-tsc 3.4.2, @nuxt/ui 4.13.3 and patch updates ([7130bdb](https://github.com/lenneTech/nuxt-base-starter/commit/7130bdbac0fb0c5131248a9616c3bf5fad16936e))


### [4.1.1](https://github.com/lenneTech/nuxt-base-starter/compare/v4.1.0...v4.1.1) (2026-12-17)


### Highlights for adopters

* **nuxt-extensions 4.1.1.** Fixes in the JWT opt-in: a failed `/iam/features` no longer stops the JWT renewal, a late `jwt: false` no longer restores a user who signed out, and a JWT mode on an API that answered without `jwt: true` goes on on the session cookie at the next 401. Vendor mode: `pnpm run typecheck` no longer fails with TS2322 in `app/core/module.ts` (every vendor-mode project since nuxt-extensions 4.0.9); take the fixed core with `/lt-dev:frontend:update-nuxt-extensions-core`. No public API or configuration changed: `"@lenne.tech/nuxt-extensions": "4.1.1"` and `pnpm install`.
* **`lint` fails on warnings, and on `console.info`/`console.debug`, `any` and unexplained `@ts-*` comments.** `lint`, `lint:fix` and the pre-commit hook run oxlint with `--deny-warnings`; `no-console` allows only `warn` and `error`; `typescript/ban-ts-comment` bans `@ts-ignore` and `@ts-nocheck` and wants a reason after `@ts-expect-error`. E2E specs write their run log through `tests/e2e/helpers/run-log.ts`. Components and blocks from `lt components add` / `lt blocks add` lint clean under the new rules. See the [guide](https://github.com/lenneTech/nuxt-base-starter/blob/v4.1.1/migration-guides/4.1.1-strict-lint-rules.md).
* **`pnpm audit` is green again: a semver override for `generate-types`.** GHSA-rfgr-cjwv-66j6 (moderate) hits the semver 7.8.4 that `@hey-api/openapi-ts` brings through `@hey-api/shared`, which pins it exactly; `'@hey-api/shared>semver@<7.8.6': 7.8.6` lifts it. Every project generated from the starter needs it, or its `check` and CI stay red. See the [guide](https://github.com/lenneTech/nuxt-base-starter/blob/v4.1.1/migration-guides/4.1.1-semver-override-and-tooling.md).
* **Tools and dependencies:** pnpm 11.29.1, a security release of pnpm itself (copy the `packageManager` line; the Dockerfile and the CI derive pnpm from it), oxlint 1.98.0 and oxfmt 0.83.0 (nothing new reported or reformatted in the template, a vendored core or the `lt components add` components), the override targets tar 8.1.8 and minimatch 11.0.13, @iconify-json/lucide 1.2.166, rimraf 6.1.5, and fresh lockfiles. TypeScript stays 6.0.3, @vueuse/nuxt 14.4.0, better-auth 1.7.29 and @playwright/test 1.65.2; same guide.


### Features

* **lint:** lint fails on warnings, and on console.info/debug, any and unexplained ts-comments ([1687ca2](https://github.com/lenneTech/nuxt-base-starter/commit/1687ca2be4f835a6b2cf36b0ebffb557164bbd19))


### Bug Fixes

* **deps:** @lenne.tech/nuxt-extensions 4.1.1, a semver override for a green audit, pnpm 11.29.1, oxlint 1.98 and oxfmt 0.83 ([73be864](https://github.com/lenneTech/nuxt-base-starter/commit/73be864c3dd5182617207592e9ca626fa4dd9cc8))


## [4.1.0](https://github.com/lenneTech/nuxt-base-starter/compare/v4.0.12...v4.1.0) (2026-12-12)


### Highlights for adopters

* **The app signs in by the session cookie; JWT is an opt-in.** nuxt-extensions 4.1.0 asks `/iam/token` only while `GET /iam/features` reports `jwt: true`, and nest-server 12.16.0 leaves the JWT plugin off while cookies are on. A project on the defaults keeps no `lt-jwt-token` and sends no `/iam/token` request. A cross-site or native client switches JWTs on in the API (`betterAuth.jwt: true`). Projects with `tests/e2e/auth-sign-out-race.spec.ts` (generated from 4.0.9 on) take its two changes. See the [guide](https://github.com/lenneTech/nuxt-base-starter/blob/v4.1.0/migration-guides/4.1.0-jwt-opt-in.md) and nuxt-extensions' `4.0.x-to-4.1.0.md`.
* **Playwright 1.65.2, together with its CI image.** An `lt fullstack` monorepo raises `mcr.microsoft.com/playwright:v1.65.2-noble` in the same commit (lt-monorepo's `check:playwright-image` fails otherwise); same guide.
* **The app image runs Node 24.24.0, and CI really runs a patched Node.** The December 2026 security release in all three Dockerfile stages, `engines.node` `^22.24.0 || ^24.24.0 || >=26.15.0`, and `check-latest: true` on every `setup-node` step: without it, `node-version: '24'` took the runner's cached 24.22.3. See the [guide](https://github.com/lenneTech/nuxt-base-starter/blob/v4.1.0/migration-guides/4.1.0-node-december-security-image.md).
* **bug.lt 1.6.11 retires two overrides.** It requests zod ^4.6.6 and @nuxt/ui ^4.8.1 itself, so `'@lenne.tech/bug.lt>zod@<4.6.6'` and `'@nuxt/ui@<4.8.1'` go, together with the bump (in that order). The tar override moves to 8.1.7, readdir-glob's minimatch to 11.0.12. See the [guide](https://github.com/lenneTech/nuxt-base-starter/blob/v4.1.0/migration-guides/4.1.0-bug-lt-and-overrides.md).
* **Dependencies:** @nuxt/ui 4.13.2, @nuxt/test-utils 4.5.0, @nuxtjs/seo 6.2.0, @types/node 26.6.12, and a fresh template lockfile. TypeScript stays 6.0.3 and @vueuse/nuxt 14.4.0; better-auth stays 1.7.29.


### Features

* **auth:** @lenne.tech/nuxt-extensions 4.1.0, sign-in by session cookie with JWT as an opt-in, Playwright 1.65.2 and dependency maintenance ([9157f40](https://github.com/lenneTech/nuxt-base-starter/commit/9157f40be1966b9976a500fffa1d2aadec90fe0c))


### Bug Fixes

* **docker:** run the app on Node 24.24.0, the December 2026 security release ([d277fa1](https://github.com/lenneTech/nuxt-base-starter/commit/d277fa161200c947fd1759b4cbad6840105b509a))


### Tests

* **e2e:** the sign-out race against a late JWT runs only when the API issues JWTs ([79c8d18](https://github.com/lenneTech/nuxt-base-starter/commit/79c8d18807338aafd34ac8cc921c7174e2983505))


### [4.0.12](https://github.com/lenneTech/nuxt-base-starter/compare/v4.0.11...v4.0.12) (2026-12-09)


### Highlights for adopters

* **nuxt-extensions 4.0.12.** During SSR, `useLtAuth().fetchWithAuth()` no longer asks `/token` after a 401: that request could never succeed on the server and only counted in Better Auth's rate-limit bucket that all SSR requests share. The template calls neither path. Nothing to migrate: `"@lenne.tech/nuxt-extensions": "4.0.12"` and `pnpm install`. The register, login and security pages fetch `/iam/features` during SSR; from nest-server 12.15.4 Better Auth's rate limit skips that endpoint, while with an older API or your own `skipEndpoints` list it counts under the app server's address.
* **vue-tsc 3.4.1.** It fixes vuejs/language-tools#6322: up to 3.3.14, type checking stopped silently at a `//` inside a component attribute. The guard test `tests/unit/vue-tsc-url-attributes.test.ts` is removed with it; a project that keeps the test can drop it once it runs vue-tsc 3.4.0 or later. TypeScript stays 6.0.3, because vue-tsc 3.4.1 cannot load TypeScript 7.
* **Tooling and dependencies:** oxlint 1.97.0, oxfmt 0.82.0 (reformats nothing in the template), lint-staged 17.7.0, the overrides at tar 8.1.5, js-yaml 4.3.3 and minimatch 11.0.11, and fresh lockfiles. A project on the 4.0.9 override targets stays audit-clean; raising them is optional.


### Bug Fixes

* **deps:** @lenne.tech/nuxt-extensions 4.0.12, vue-tsc 3.4.1, oxlint 1.97, oxfmt 0.82, and both lockfiles at a fresh resolve ([48402cf](https://github.com/lenneTech/nuxt-base-starter/commit/48402cf49c7a9118b82b259679863b70a4bcb67d))


### [4.0.11](https://github.com/lenneTech/nuxt-base-starter/compare/v4.0.10...v4.0.11) (2026-12-05)


### Highlights for adopters

* **The version can carry the CI build number.** Built with the runner-stage build arg `APP_VERSION_BUILD` (the CI pipeline counter), `/app/admin/system` and `GET /api/build-identity` show the app version as `<Major>.<Minor>.<Build>`: Major.Minor from `package.json`, the build number in the patch position. The commit stays the drift detector, and without a build number the `package.json` version is shown as before. Optional. See the [guide](https://github.com/lenneTech/nuxt-base-starter/blob/v4.0.11/migration-guides/4.0.11-build-number.md); the API side follows with `@lenne.tech/nest-server` 12.14.0.
* **nuxt-extensions 4.0.11.** No runtime change. Nothing to migrate: `"@lenne.tech/nuxt-extensions": "4.0.11"` and `pnpm install`.
* **The cross-spawn override covers GHSA-w3gc-668g-rf8f.** The advisory (high, published 2026-12-04) is only fixed in cross-spawn 7.1.1, so the template's key is now `'@hey-api/shared>cross-spawn@<7.1.1': 7.1.2`. A project that followed the 4.0.9 guide with the old key stays audit-clean today, because `@hey-api/shared` pins 7.0.6; the new key keeps it that way when that pin moves.
* **Dependencies:** vue 3.5.47, valibot 1.6.0, @vitejs/plugin-vue 6.1.1, the tar override at 8.1.2, and a fresh template lockfile. `@playwright/test` stays at 1.65.1 until the lt-monorepo CI image moves with it.


### Features

* **system:** the admin system page and /api/build-identity show the version as `<Major>.<Minor>.<Build>` ([e6f41ab](https://github.com/lenneTech/nuxt-base-starter/commit/e6f41ab2dfb6757ae242aefca3d2e018dd0046cd))


### Bug Fixes

* **deps:** @lenne.tech/nuxt-extensions 4.0.11, valibot 1.6.0, and the template lockfile at a fresh resolve ([5042a82](https://github.com/lenneTech/nuxt-base-starter/commit/5042a8284b38f198c8600a63066f5bb92a40be1c))
* **deps:** vue 3.5.47, a fresh template lockfile, tar 8.1.2, and a cross-spawn override that also covers GHSA-w3gc-668g-rf8f ([03f5979](https://github.com/lenneTech/nuxt-base-starter/commit/03f5979e139aca397fc26522452ebed29c3124f1))


### Documentation

* **build-number:** describe the cluster side as its deploy pipeline ([9181a5a](https://github.com/lenneTech/nuxt-base-starter/commit/9181a5aecd581044c8769ed380a2835036c22c7e))
* **security-headers:** the hand-rolled API header sets are described without naming projects ([3f53e3d](https://github.com/lenneTech/nuxt-base-starter/commit/3f53e3d5236056755e18d9cd84477770dc098094))


### [4.0.10](https://github.com/lenneTech/nuxt-base-starter/compare/v4.0.9...v4.0.10) (2026-12-04)


### Highlights for adopters

* **nuxt-extensions 4.0.10.** A sign-up against an API that requires e-mail verification no longer counts as a sign-in. 4.0.9 wrote the new user into `lt-auth-state` and asked `/iam/token` for a JWT, which answered 401 after every such sign-up. The register page already sends the user to the verification notice, so the only visible difference is that the 401 is gone. Nothing to migrate: `"@lenne.tech/nuxt-extensions": "4.0.10"` and `pnpm install`.


### Bug Fixes

* **deps:** @lenne.tech/nuxt-extensions 4.0.10, so a sign-up that still needs email verification no longer asks for a JWT ([90a9d2a](https://github.com/lenneTech/nuxt-base-starter/commit/90a9d2ad37baf94fafaf1a0ade5c94eb682980c5))


### [4.0.9](https://github.com/lenneTech/nuxt-base-starter/compare/v4.0.8...v4.0.9) (2026-12-04)


### Highlights for adopters

* **`pnpm audit` is red in every project from the starter until two overrides are in.** Both packages come in through build tooling that no update fixes yet:
  * tar below 8.0.2 (18 advisories on 2026-12-02, 17 of them high), fixed only in tar 8, via `@mapbox/node-pre-gyp`. The override is scoped to that path. See the [tar guide](https://github.com/lenneTech/nuxt-base-starter/blob/v4.0.9/migration-guides/4.0.9-tar-override.md).
  * cross-spawn below 7.1.0 (GHSA-ghv9-86vm-4v8m, critical), via `@hey-api/shared`. See the [cross-spawn guide](https://github.com/lenneTech/nuxt-base-starter/blob/v4.0.9/migration-guides/4.0.9-cross-spawn-override.md).

  With both applied, `pnpm audit` reports "No known vulnerabilities found".
* **The app image runs Node 24.22.3.** The Dockerfile had pinned Node 24.18.0 since July 2026, without the October and November 2026 security releases, among them a Brotli decoder flaw on CISA's list of exploited vulnerabilities. See the [guide](https://github.com/lenneTech/nuxt-base-starter/blob/v4.0.9/migration-guides/4.0.9-node-security-image.md).
* **The server cache has an upper bound.** Without it, anybody could fill the app server's memory with unique `/_nuxt_icon` requests until it crashed: 719 MB after 18,000 requests and still growing. One `nitro.storage` block in `nuxt.config.ts`. See the [guide](https://github.com/lenneTech/nuxt-base-starter/blob/v4.0.9/migration-guides/4.0.9-bounded-server-cache.md).
* **nuxt-extensions 4.0.9.** A session check or a JWT that arrives after a sign-out no longer signs the user back in, and nest-server's multi-tenancy gets an opt-in tenant context (`ltExtensions.tenant`). Nothing to migrate: `"@lenne.tech/nuxt-extensions": "4.0.9"` and `pnpm install`.
* **The 2FA setup works without scanning the QR code.** `/app/settings/security` shows the key as text and names the QR code, and the "2FA deaktivieren" form forgets its password on "Abbrechen". See the [guide](https://github.com/lenneTech/nuxt-base-starter/blob/v4.0.9/migration-guides/4.0.9-two-factor-setup-key.md).
* **The first click after a form error submits again.** `UTheme` in `app.vue` sets `validateOn: ['input']`. See the [guide](https://github.com/lenneTech/nuxt-base-starter/blob/v4.0.9/migration-guides/4.0.9-form-validate-on-input.md).
* **Deployments outside production are noindex.** Every `NUXT_PUBLIC_APP_ENV` other than `production` now answers `noindex, nofollow`, as the Angular starter does. A stage that sets `NUXT_SITE_ENV` or `NUXT_SITE_INDEXABLE` keeps its own decision. See the [guide](https://github.com/lenneTech/nuxt-base-starter/blob/v4.0.9/migration-guides/4.0.9-noindex-outside-production.md).
* **E2E:** `auth-session-ended.spec.ts` checks the redirect by its decoded query and waits for the layout's session check. See the [guide](https://github.com/lenneTech/nuxt-base-starter/blob/v4.0.9/migration-guides/4.0.9-session-ended-spec-after-hydration.md). The new `auth-sign-out-race.spec.ts` checks that a sign-out during a JWT fetch stays signed out.
* **Dependencies:** better-auth and @better-auth/passkey 1.7.29, in step with nest-server-starter; nuxt 4.7.1, @nuxtjs/plausible 5.0.0, vitest 5.1.2 and a fresh template lockfile.


### Bug Fixes

* **auth:** the 2FA key as text, and the disable form forgets its password ([723d9bb](https://github.com/lenneTech/nuxt-base-starter/commit/723d9bbb6d1e43f6217d22d7c0fbd748a1c60143))
* **deps:** @lenne.tech/nuxt-extensions 4.0.9, nuxt 4.7.1, and tar 8.0.4 against the node-tar advisories of December 2026 ([388a21d](https://github.com/lenneTech/nuxt-base-starter/commit/388a21d5bdb3dc00216d0c170d13f00a3f332ca7))
* **deps:** @nuxtjs/plausible 5.0.0 and a fresh template lockfile ([e4a5bb7](https://github.com/lenneTech/nuxt-base-starter/commit/e4a5bb7e47a8fff13f584ecc51270fc9182c9dc3))
* **deps:** better-auth 1.7.29, in step with nest-server-starter ([7801c34](https://github.com/lenneTech/nuxt-base-starter/commit/7801c349e65853f6908448c3c31ecb23d2479e9b))
* **deps:** override cross-spawn to 7.1.2 against GHSA-ghv9-86vm-4v8m ([61a8683](https://github.com/lenneTech/nuxt-base-starter/commit/61a8683f3f663f69b29951de97f6a6b2b74015a0))
* **deps:** vitest 5.1.2 and @types/node 26.6.11 ([689acee](https://github.com/lenneTech/nuxt-base-starter/commit/689acee454696547d45b57c92419bf1f247c6a18))
* **docker:** run the app on Node 24.22.3, past the October and November 2026 security releases ([dd6cffc](https://github.com/lenneTech/nuxt-base-starter/commit/dd6cffcfd6b2928ea8a8095dca2a7cd75f162bef))
* **forms:** validate on input only, so the first click after an error submits ([543ddfc](https://github.com/lenneTech/nuxt-base-starter/commit/543ddfc59521b670b8714c2b90b525b53008bd6c))
* **hooks:** the pre-commit hook lints the template again in this repository ([ad0e5b2](https://github.com/lenneTech/nuxt-base-starter/commit/ad0e5b2f1a5edae929f78dbc4386ba609fc6f194))
* **seo:** deployments outside production are noindex ([b0fe4d5](https://github.com/lenneTech/nuxt-base-starter/commit/b0fe4d523d217fb3463ac961bf4d098fd22a1a61))
* **server:** the server cache has an upper bound, so new icon combinations no longer fill the heap ([4ebe73d](https://github.com/lenneTech/nuxt-base-starter/commit/4ebe73da27ab100649bf4e71771488140f176481))


### Tests

* **e2e:** "Abmelden" while the JWT fetch is still on its way stays signed out ([ab883fd](https://github.com/lenneTech/nuxt-base-starter/commit/ab883fddf14771fc1ab768b3bf50ea89af28e1af))
* **e2e:** the session-ended spec checks the login redirect by its decoded query ([ef94fc1](https://github.com/lenneTech/nuxt-base-starter/commit/ef94fc1b9544f9cfce793c736e85efd49e9cacc2))
* **e2e:** the session-ended spec waits for the layout's session check before the API ends the session ([60dfd78](https://github.com/lenneTech/nuxt-base-starter/commit/60dfd78f05b408d895da2abede2e741316441a7f))


### [4.0.8](https://github.com/lenneTech/nuxt-base-starter/compare/v4.0.7...v4.0.8) (2026-11-26)


### Highlights for adopters

* **Nothing to migrate.** nuxt-extensions 4.0.8 changes no runtime code. A project only needs `"@lenne.tech/nuxt-extensions": "4.0.8"` and `pnpm install`.
* **Dependencies refreshed:** `@types/node` 26.6.10, the lockfile freshly resolved. All five overrides are re-proven and stay.
* **Sign-in through providers alone:** besides `trustedProviders`, returning `emailVerified: true` from a provider's `mapProfileToUser` also lets Better Auth link unverified addresses, which is the same account takeover. The password the setup asks for becomes a working credential once e-mail and password are switched on, so take a long random value and do not keep it. See `AUTH.md`.
* **Held on purpose:**
  * better-auth 1.7.19, in step with nest-server-starter
  * TypeScript 6.0.3
  * vue-tsc 3.3.14
  * pnpm 11.29.0


### Bug Fixes

* **deps:** @lenne.tech/nuxt-extensions 4.0.8 and @types/node 26.6.10 ([7102011](https://github.com/lenneTech/nuxt-base-starter/commit/7102011197293512bc53fa135156c44a74914d1a))


### Documentation

* **auth:** mapProfileToUser's emailVerified opens the same takeover as trustedProviders ([f2eff95](https://github.com/lenneTech/nuxt-base-starter/commit/f2eff952015ce6155f8d65a5bab0b06b87f36bdb))


### [4.0.7](https://github.com/lenneTech/nuxt-base-starter/compare/v4.0.6...v4.0.7) (2026-11-26)


### Highlights for adopters

* **nuxt-extensions 4.0.7.** It fixes a regression of 4.0.6: a session the API ended left the visitor on the page, shown signed out, with every request failing and no redirect. The next protected request now leads to `/auth/login?redirect=<page>` again. It hit apps in cookie mode, above all against an API without JWT. A project only needs `"@lenne.tech/nuxt-extensions": "4.0.7"` and `pnpm install`. See the [guide](https://github.com/lenneTech/nuxt-base-starter/blob/v4.0.7/migration-guides/4.0.7-redirect-after-ended-session.md).
* **More pages follow `/iam/features` when the API signs in through providers alone.**
  * `/app/settings/security` shows 2FA and passkeys only while the API supports them.
  * `/auth/forgot-password` sends visitors to the login.
  * `account_not_linked` no longer asks to sign in with a password that does not exist.
  * `/auth/setup` says how the first admin signs in. Microsoft Entra ID needs the optional claim `verified_primary_email`. Never `trustedProviders`, which would let an Entra tenant admin take over accounts.

  See the [guide](https://github.com/lenneTech/nuxt-base-starter/blob/v4.0.7/migration-guides/4.0.7-provider-only-pages.md).
* **`check` survives a taken port.** The server-start step starts again on new ports after `EADDRINUSE`. `NUXT_PUBLIC_STORAGE_PREFIX` leaves `.env.example`, because nothing reads it. See the [guide](https://github.com/lenneTech/nuxt-base-starter/blob/v4.0.7/migration-guides/4.0.7-server-start-retry-and-storage-prefix.md).


### Bug Fixes

* **auth:** security, forgot-password, setup and the not-linked message follow /iam/features ([06eabeb](https://github.com/lenneTech/nuxt-base-starter/commit/06eabeb78088777bcdfb610f8ad5d03e18a9acb3))
* **check:** start the server again after EADDRINUSE; drop the unused NUXT_PUBLIC_STORAGE_PREFIX ([359d5e5](https://github.com/lenneTech/nuxt-base-starter/commit/359d5e59511e800df25d7681652080b81d40abbe))
* **deps:** @lenne.tech/nuxt-extensions 4.0.7 ([52da2d8](https://github.com/lenneTech/nuxt-base-starter/commit/52da2d82ec61c6c4f671bd61f4d757b200ad77a6))


### Tests

* **e2e:** a session the API ended leads to the login, checked without JWT and in the JWT mode ([92f8ea3](https://github.com/lenneTech/nuxt-base-starter/commit/92f8ea361df283f6fe933abf640ba37e73c69529))


### [4.0.6](https://github.com/lenneTech/nuxt-base-starter/compare/v4.0.5...v4.0.6) (2026-11-25)


### Highlights for adopters

* **The login page offers only the sign-in methods the API reports.** nest-server 12.11.0 reports `emailAndPassword` in `/iam/features`.
  * With `emailAndPassword: false`, an API that signs in through providers alone, the page shows only the provider buttons: no form, no "Passwort vergessen?", no "Registrieren". `/auth/register` sends visitors to the login.
  * `passkey: false` hides the passkey button. With no method left, the page says "Anmeldung nicht möglich".
  * An API without the field keeps the form. The page reads the features during SSR, so nothing appears or disappears after load.
  * The redirect away from `/auth/register` now replaces the history entry, so "Back" no longer lands on it again.

  Follow the [guide](https://github.com/lenneTech/nuxt-base-starter/blob/v4.0.6/migration-guides/4.0.6-sign-in-methods-from-features.md).
* **nuxt-extensions 4.0.6.** After a page load, the JWT mode sends the stored JWT from the first request on. A user whose API session is gone is signed out instead of shown as signed in. A project only needs `"@lenne.tech/nuxt-extensions": "4.0.6"` and `pnpm install`.
* **Nuxt 4.7.0.** Nuxt no longer installs DevTools; `nuxt dev` offers them through an onboarding script. To keep them, install `@nuxt/devtools@3.4.4` with the version spelled out: 4.2.x fails `pnpm peers check`. Run `pnpm dedupe` after the update. See the [guide](https://github.com/lenneTech/nuxt-base-starter/blob/v4.0.6/migration-guides/4.0.6-nuxt-4.7-and-session-after-reload.md).
* **Held on purpose:**
  * better-auth 1.7.19, in step with nest-server-starter 12.11.2
  * TypeScript 6.0.3
  * `@vueuse/nuxt` 14.4.0


### Features

* **auth:** the login page offers only the sign-in methods /iam/features reports ([97518cb](https://github.com/lenneTech/nuxt-base-starter/commit/97518cbcfc90d2bbb324265fbd7c95005e2a7a6e))


### Bug Fixes

* **deps:** nuxt-extensions 4.0.6, nuxt 4.7.0, @iconify-json/lucide 1.2.159 and oxfmt 0.80.0 ([c5bd583](https://github.com/lenneTech/nuxt-base-starter/commit/c5bd583e284fe734bf673bd1df554ce1f3fa7109))


### [4.0.5](https://github.com/lenneTech/nuxt-base-starter/compare/v4.0.4...v4.0.5) (2026-11-24)


### Highlights for adopters

* **nuxt-extensions 4.0.5.** It matters for the JWT mode, an API with `cookies: false`.
  * Since nest-server 12.11.0 a JWT is bound to its session, and switching 2FA on or off replaces the session.
  * `useLtAuthClient().twoFactor.verifyTotp`, `verifyBackupCode`, `enable`, `disable` and `changePassword` now store the JWT the API sends with the answer.
  * `setUser(user)` without a mode keeps the JWT mode for the same user.
  * Switching 2FA off needs nest-server 12.11.1 on the API side.

  The cookie mode, the template's default, behaves as before. A project only needs `"@lenne.tech/nuxt-extensions": "4.0.5"` and `pnpm install`.
* **`@nuxt/ui` 4.13.1 and `@nuxtjs/seo` 6.1.0.** Raise the `@nuxt/ui@<4.8.1` override target with the dependency. Menu and sidebar toggles now carry `aria-expanded`. The sitemap is plain XML by default; set `sitemap: { xsl: true }` to keep the stylesheet. Follow the [guide](https://github.com/lenneTech/nuxt-base-starter/blob/v4.0.5/migration-guides/4.0.5-jwt-after-2fa-and-tooling.md), steps 1 and 2.
* **oxlint 1.95.0 and oxfmt 0.80.0.** Neither changed a file or reported a finding in the template. Run `pnpm dedupe` after the update.
* **Session check after 2FA in the auth E2E.** Steps 4 and 7 of `auth-lifecycle.spec.ts` check that the app is still signed in after switching 2FA on and off. In the JWT mode the check sends only the bearer. To take it over, follow the [guide](https://github.com/lenneTech/nuxt-base-starter/blob/v4.0.5/migration-guides/4.0.5-jwt-after-2fa-and-tooling.md), step 3, which is optional.
* **Held on purpose:**
  * better-auth 1.7.19, in step with nest-server-starter 12.11.1
  * TypeScript 6.0.3
  * `@vueuse/nuxt` 14.4.0


### Bug Fixes

* **deps:** nuxt-extensions 4.0.5, @nuxt/ui 4.13.1, @nuxtjs/seo 6.1.0, oxlint 1.95.0 and oxfmt 0.80.0 ([7a1c59d](https://github.com/lenneTech/nuxt-base-starter/commit/7a1c59df52470f60f81a678fd3eb8aad82028eb6))


### Tests

* **e2e:** the app stays signed in after switching 2FA on and off ([05266e4](https://github.com/lenneTech/nuxt-base-starter/commit/05266e4b8d95837a5b4ced0482d763fe74704140))


### [4.0.4](https://github.com/lenneTech/nuxt-base-starter/compare/v4.0.3...v4.0.4) (2026-11-24)


### Highlights for adopters

* **nuxt-extensions 4.0.4.** Against an API that reports `jwt: false` in `GET /iam/features` (nest-server with `betterAuth.jwt: false`), the app no longer asks `/iam/token` for a JWT. Every page load of a cookie-only project used to cost one or two 404s with a console error. A project only needs `"@lenne.tech/nuxt-extensions": "4.0.4"` and `pnpm install`.
* **`@nuxt/ui` 4.13.0.** Raise the `@nuxt/ui@<4.8.1` override target with it. Three fixes change behaviour, but the template uses none of the affected patterns:
  * `UButton` without `to`/`href`
  * `UTable` while loading
  * `compare` with `null`

  Follow the [guide](https://github.com/lenneTech/nuxt-base-starter/blob/v4.0.4/migration-guides/4.0.4-nuxt-ui-and-tooling.md), step 1.
* **Tooling and pnpm 11.29.0.** The release raises `oxlint-tsgolint` to 7.0.2008, vue to 3.5.46, lint-staged to 17.6.2 and mongodb to 7.9.1.
  * Run `pnpm dedupe` after the update; without it, `@vue/compiler-*` 3.5.45 stays next to vue 3.5.46.
  * Copy the `packageManager` line, which pins pnpm 11.29.0, into every `package.json`.

  The [guide](https://github.com/lenneTech/nuxt-base-starter/blob/v4.0.4/migration-guides/4.0.4-nuxt-ui-and-tooling.md), step 2, has the details.
* **The `esbuild@<0.28.1` override can go.** nitropack 2.13.6 requests a patched esbuild itself. Removing the override is optional: [guide](https://github.com/lenneTech/nuxt-base-starter/blob/v4.0.4/migration-guides/4.0.4-nuxt-ui-and-tooling.md), step 3.
* **nest-server 12.10.1 for single sign-on.** AUTH.md and the template docs now name 12.10.1. It is the security release on top of 12.10.0 and closes unauthenticated DoS paths in the GraphQL upload parser and the complexity check.
* **Held on purpose:**
  * better-auth 1.7.19, in step with the API
  * TypeScript 6.0.3, because vue-tsc does not yet run on TypeScript 7
  * `@vueuse/nuxt` 14.4.0, because `@nuxt/ui` still requires `@vueuse/core` 14. A project that raised it to 15 goes back: [guide](https://github.com/lenneTech/nuxt-base-starter/blob/v4.0.4/migration-guides/4.0.4-nuxt-ui-and-tooling.md), step 4.


### Bug Fixes

* **deps:** nuxt-extensions 4.0.4, @nuxt/ui 4.13.0, pnpm 11.29.0 and tooling ([684fa02](https://github.com/lenneTech/nuxt-base-starter/commit/684fa02c7d20b6bbbd80d5472ba21c197381b789))


### Documentation

* **auth:** take nest-server 12.10.1, the security release on top of 12.10.0 ([b64b5c7](https://github.com/lenneTech/nuxt-base-starter/commit/b64b5c7c59d2391da0e9a51b7d35d9aa8c582116))


### [4.0.3](https://github.com/lenneTech/nuxt-base-starter/compare/v4.0.2...v4.0.3) (2026-11-19)


### Highlights for adopters

* **nuxt-extensions 4.0.3.** `useLtAuth()` and the auth client gain `signIn.social`, and an inline profile photo (`data:` URL, as Microsoft's provider stores it) no longer pushes the `lt-auth-state` cookie past the browser's size limit and signs users out. Nothing to do for a project beyond `"@lenne.tech/nuxt-extensions": "4.0.3"` and `pnpm install`.
* **Sign-in through social providers.** The login page shows a button for every provider `GET /iam/features` lists, and `NUXT_PUBLIC_AUTH_SILENT_PROVIDER=<id>` adds a silent attempt (`prompt=none`) that takes over an existing provider session. Nothing changes while the API configures no provider. For Microsoft Entra ID the API needs `@lenne.tech/nest-server` 12.10.0 or later: 12.9.4 and older drop the tenant id without a warning, and Microsoft then admits every organisation and personal accounts. Follow the [guide](https://github.com/lenneTech/nuxt-base-starter/blob/v4.0.3/migration-guides/4.0.3-nuxt-icon-and-tooling.md), step 6.
* **The route guards read the auth cookie as nuxt-extensions does.** With `NUXT_PUBLIC_COOKIE_PREFIX` set, `auth.global` and `admin.global` read a cookie the library never wrote and sent every signed-in user to the login page. They now go through `readAuthStateUser()`. Follow the [guide](https://github.com/lenneTech/nuxt-base-starter/blob/v4.0.3/migration-guides/4.0.3-nuxt-icon-and-tooling.md), step 5.
* **The `@iconify/vue` hold goes.** `@nuxt/icon` 2.6.3 installs the app's `/_nuxt_icon` endpoint with `@iconify/vue` 5.0.5 again. Removing the override alone keeps `@nuxt/icon` 2.6.2 next to 5.0.5, the pair that loads icons from `api.iconify.design`; step 2 of the [guide](https://github.com/lenneTech/nuxt-base-starter/blob/v4.0.3/migration-guides/4.0.3-nuxt-icon-and-tooling.md) lifts both.
* **`check` is green again after GHSA-gcqx-w48m-w2h4 was withdrawn.** GitHub withdrew the deepmerge advisory on 2026-11-16, and every project that carries its suppression has failed `check:suppressions` since. Delete the entry: [guide](https://github.com/lenneTech/nuxt-base-starter/blob/v4.0.3/migration-guides/4.0.3-deepmerge-advisory-withdrawn.md).
* **`@nuxtjs/plausible` 4.1.0.** The template imports the tracker itself, so `@plausible-analytics/tracker` belongs in its own `vite.optimizeDeps.include`. Follow the [guide](https://github.com/lenneTech/nuxt-base-starter/blob/v4.0.3/migration-guides/4.0.3-plausible-tracker-include.md).
* **Dependencies.** `@nuxt/ui` 4.12.2 (raise the `@nuxt/ui@<4.8.1` override target with it), Playwright 1.65.1, vitest 5.1.1, oxlint 1.94.0 with `oxlint-tsgolint` 7.0.2007, oxfmt 0.79.0 and pnpm 11.28.12. The Playwright CI image has to move to `v1.65.1-noble` together with the package. better-auth stays on 1.7.19, in step with the API.


### Features

* **auth:** sign-in through social providers, with an optional silent attempt (#58) ([0e4a3ff](https://github.com/lenneTech/nuxt-base-starter/commit/0e4a3ff2dffefbc83568cc59fd7f62b462355e7d))


### Bug Fixes

* **auth:** route guards read the auth cookie as nuxt-extensions does ([5691480](https://github.com/lenneTech/nuxt-base-starter/commit/56914803ff83dab75599a232ae51b39846e232f7))
* **deps:** nuxt-extensions 4.0.3, @nuxt/ui 4.12.2, @iconify/vue hold and deepmerge suppression gone ([968af61](https://github.com/lenneTech/nuxt-base-starter/commit/968af61578c41c168b24190695ae4da8ef483148))
* **deps:** @nuxtjs/plausible 4.1.0 with the tracker in the template's own optimizeDeps.include ([1779b05](https://github.com/lenneTech/nuxt-base-starter/commit/1779b0583a40c84195eb741af82cbb915e6ec2b4))


### [4.0.2](https://github.com/lenneTech/nuxt-base-starter/compare/v4.0.1...v4.0.2) (2026-11-11)


### Highlights for adopters

* **nuxt-extensions 4.0.2.** `buildLtPublicApiUrl()` is auto-imported now, and exported from `@lenne.tech/nuxt-extensions/lib`. It builds an API URL for the page from the public address, on the server too. `buildLtApiUrl()` and `getLtApiBase()` return the server-only `NUXT_API_URL` during SSR and are meant for requests. Nothing else changes for a project: pin `"@lenne.tech/nuxt-extensions": "4.0.2"` and run `pnpm install`.
* **Server-rendered pages are checked for the internal API address.** `tests/e2e/ssr-internal-api-url.spec.ts` renders every page without a route parameter, signed out, signed in and as admin, and fails when the HTML contains the host of `NUXT_API_URL`. Built with `buildLtApiUrl()`, an image URL points every visitor at that internal host, and the image never loads; a project on the stack lost its images in production that way. The test needs an internal address of its own, so the E2E job starts the app with `NUXT_API_URL=http://127.0.0.1:3000`. In an `lt fullstack` monorepo that is the root CI; projects made with lt-monorepo 3.18.7 or later have the value already. Follow the [guide](https://github.com/lenneTech/nuxt-base-starter/blob/v4.0.2/migration-guides/4.0.2-ssr-internal-api-url.md).
* **"Neue Backup-Codes generieren" generates codes again.** The form in `app/components/Modal/ModalBackupCodes.vue` had no `:state`, so Nuxt UI's validation failed before the submit handler ran, and the button did nothing. Follow the [guide](https://github.com/lenneTech/nuxt-base-starter/blob/v4.0.2/migration-guides/4.0.2-backup-codes-dialog.md).
* **`/app/admin/system` reports a failed `GET /meta`.** An API outage looked like a local build with an unknown commit. The page now shows an error with "Erneut versuchen". Follow the [guide](https://github.com/lenneTech/nuxt-base-starter/blob/v4.0.2/migration-guides/4.0.2-system-page-api-failure.md).
* **"Passwort vergessen?" by keyboard, German labels in the header.** The link on `/auth/login` is in the Tab order again, and the header buttons say "Abmelden" and "Anmelden" instead of "Logout" and "Login". E2E specs that select `Logout` change to `page.getByLabel('Abmelden', { exact: true })`. Follow the [guide](https://github.com/lenneTech/nuxt-base-starter/blob/v4.0.2/migration-guides/4.0.2-login-keyboard-and-german-labels.md).
* **The project's name and repository link live in `app/utils/site.ts`.** The browser tab, the header and every GitHub link read `SITE_NAME` and `SITE_REPO_URL` from there, and the lt CLI sets both when it creates a project, so a new project no longer shows "Nuxt Base Starter" or links to this repository. Existing projects follow the [guide](https://github.com/lenneTech/nuxt-base-starter/blob/v4.0.2/migration-guides/4.0.2-site-name-and-repo-link.md).
* **`check` proves the built server stops on SIGTERM.** `scripts/check-server-start.mjs --graceful-shutdown=10` sends SIGTERM after the render and fails when the server has not exited within Docker's stop grace period. The server it starts also ends when the runner dies. Follow the [guide](https://github.com/lenneTech/nuxt-base-starter/blob/v4.0.2/migration-guides/4.0.2-check-graceful-shutdown.md).
* **oxlint leaves the generated API client alone.** `.oxlintrc.json` ignores `app/api-client/**`, so `lint` no longer fails on code that `generate-types` writes. Follow the [guide](https://github.com/lenneTech/nuxt-base-starter/blob/v4.0.2/migration-guides/4.0.2-oxlint-ignores-generated-client.md).
* **Dependencies.** better-auth and `@better-auth/passkey` 1.7.19, in step with the API: run it on nest-server-starter 12.8.8 or later. Playwright 1.65.0, `@nuxt/test-utils` 4.4.0, oxlint 1.93.0, oxfmt 0.78.0 and pnpm 11.28.11. Two overrides in `pnpm-workspace.yaml` have higher targets, with their keys unchanged: `postcss-selector-parser@<6.1.5` goes to 6.1.6 and `readdir-glob>minimatch@<11.0.1` to 11.0.5. A project that carries these entries raises them the same way.


### Features

* **check:** prove the built server shuts down on SIGTERM (#49) ([fdd137f](https://github.com/lenneTech/nuxt-base-starter/commit/fdd137febfe62f8666a4cf86bec3d7198cb6a0ac))
* **site:** keep the project name and repository link in app/utils/site.ts (#44) ([5ba4db9](https://github.com/lenneTech/nuxt-base-starter/commit/5ba4db967fcfca128f24e4412b1d14a6dab9c533))


### Bug Fixes

* **deps:** nuxt-extensions 4.0.2, oxlint 1.93.0 and oxfmt 0.78.0 (#57) ([ac22815](https://github.com/lenneTech/nuxt-base-starter/commit/ac22815c8ffb7aae4f530e8c12035c8710a819ba))
* **a11y:** "Passwort vergessen?" by keyboard, "Abmelden" instead of "Logout" (#55) ([3c8e0c4](https://github.com/lenneTech/nuxt-base-starter/commit/3c8e0c492f625000312993eb076b612d5fbb654e))
* **check:** end the server when the server-start runner dies (#54) ([232e1ac](https://github.com/lenneTech/nuxt-base-starter/commit/232e1ac02891217eba71eb87ac3ae7a28e330ed3))
* **lint:** load the Node types in check-server-start.d.mts (#53) ([93d4bcb](https://github.com/lenneTech/nuxt-base-starter/commit/93d4bcb25de4522f0f96587cf294ef9544f8d098))
* backup codes are generated again, /app/admin/system reports an API outage (#50) ([bc33433](https://github.com/lenneTech/nuxt-base-starter/commit/bc33433e1d5bc5a031f8d327bab1aedaa66aa4e6))
* **lint:** leave the generated API client to its generator (#47) ([6e70a8f](https://github.com/lenneTech/nuxt-base-starter/commit/6e70a8f1d522630dfe3d92b75ac1cd7a6e7aa870))


### Documentation

* the versioning rule, and closing sign-up in the API (#45) ([8e68a3f](https://github.com/lenneTech/nuxt-base-starter/commit/8e68a3f77707b925a3e02f2d78b2447e893fb15a))


### Tests

* **e2e:** no server-only API address in server-rendered pages (#56) ([52ad68c](https://github.com/lenneTech/nuxt-base-starter/commit/52ad68c26ccd18b3d669e9b280905c32bf12c2c7))
* **e2e:** leave the app before dropping the session (#51) ([55913f8](https://github.com/lenneTech/nuxt-base-starter/commit/55913f8f5295ee243267f29fd52728ff97df6fc1))


### Chores

* **deps:** better-auth 1.7.19, in step with nest-server-starter (#52) ([facb452](https://github.com/lenneTech/nuxt-base-starter/commit/facb452dd26f49aed356aed548f31b7951de1cbe))
* **release:** fail a bump PR that still carries a next- guide (#48) ([ef8936f](https://github.com/lenneTech/nuxt-base-starter/commit/ef8936fb1957b49aa2ad364f0121a68ab6ee637c))
* **deps:** better-auth 1.7.18, Playwright 1.65.0 and current tooling (#46) ([3108a5e](https://github.com/lenneTech/nuxt-base-starter/commit/3108a5eb030c8e886e47d252e9ae83ef11bd1e4a))

### [4.0.1](https://github.com/lenneTech/nuxt-base-starter/compare/v4.0.0...v4.0.1) (2026-11-07)


### Highlights for adopters

* **nuxt-extensions 4.0.1.** No change to the package content: nuxt-extensions now publishes through npm's trusted publishing (OIDC), and a fix to its own `check:manifest` script came with it. Take it over as is: pin `"@lenne.tech/nuxt-extensions": "4.0.1"` and run `pnpm install`. There is no migration guide, since there is nothing to migrate.


### Bug Fixes

* **deps:** nuxt-extensions 4.0.1 (#43) ([b24b54d](https://github.com/lenneTech/nuxt-base-starter/commit/b24b54d5cfde654e06bd627a7dfc705187579b6f))

## [4.0.0](https://github.com/lenneTech/nuxt-base-starter/compare/v2.38.5...v4.0.0) (2026-11-07)


### Highlights for adopters

* **New version numbers: the starter carries the version of the nuxt-extensions release it pins.** Starter 4.0.0 is the template for `@lenne.tech/nuxt-extensions` 4.0.0, and every nuxt-extensions release gets its starter release with the same number. The numbers follow nuxt-extensions' new schema: **MAJOR** is the Nuxt major (4 = Nuxt 4), a **MINOR** is a change a project has to migrate, a **PATCH** can be taken over as is. The switch skips numbers: the starter goes from 2.38.5 to 4.0.0, nuxt-extensions from 1.28.0 to 4.0.0; there is no starter 3.x and no nuxt-extensions 2.x or 3.x. Changes to the starter alone no longer get a version of their own: they land on `main`, which `lt fullstack init` clones, and appear in the changelog of the next release.
* **nuxt-extensions 4.0.0.** 1.28.0 plus three changed defaults. The default TUS endpoint is `/tus`, where nest-server serves TUS (it was `/files/upload`, nest-server's multipart route). `useLtFile().getFileUrl(id)` and `getDownloadUrl(id)` return `<API URL>/files/id/<id>`, which nest-server serves; before, they built `/files/<id>` on the app origin, which nest-server reads as a file name and answers 404, so every link to an uploaded file was dead. `getDownloadUrl`'s `filename` argument is ignored now. Better Auth's admin client plugin is off by default (`enableAdmin: false`). The template set `/tus` and `enableAdmin: false` already, and it builds no file URL itself, so its app code is unchanged.
* **Links that answered 404 now reach the API's download rules.** nest-server-starter lets a signed-in user download their own files and an admin every file: it opens the route to signed-in users (`file.downloadRoles: [S_USER]`) and decides per file in `FileService.checkRights()`. nest-server's own `checkRights()` allows every file, so an API that widens `downloadRoles` without a per-file rule (`file.access: 'owner'` or its own `checkRights()`) would serve every user's files to anybody who signs up. The guide says how to check an API that was not made from nest-server-starter.
* **File links are tested against a real API.** `tests/e2e/file-upload-link.spec.ts` uploads a file through the TUS endpoint, reads the stored file's id from `X-File-Id` and opens `<API>/files/id/<id>`: 200 for the owner, refused without a session and for another signed-in user. It needs an API on nest-server 11.42.13 or later.

Follow the [2.38.x → 4.0.0 migration guide](https://github.com/lenneTech/nuxt-base-starter/blob/v4.0.0/migration-guides/2.38.x-to-4.0.0.md).


### Features

* **deps:** nuxt-extensions 4.0.0, the starter takes over its version numbers (#42) ([3351e8c](https://github.com/lenneTech/nuxt-base-starter/commit/3351e8cb4434fc0126524ee4f496d08477fd88ed))

### [2.38.5](https://github.com/lenneTech/nuxt-base-starter/compare/v2.38.4...v2.38.5) (2026-11-07)


### Highlights for adopters

* **nuxt-extensions 1.28.0.** A fix release with no breaking change: one authenticated fetch with JWT renewal and `auth.basePath`, error translations that load after the mount instead of holding back the client start, and `LtTransitionFade` / `LtTransitionFadeScale` durations in the Tailwind 4 syntax, so they no longer fade in 0 s. `resetLtAuthClient()` is gone; `resetLtAuthClientSingleton()` from `@lenne.tech/nuxt-extensions/lib` does the same.
* **The `LtTransition*` components now move in npm mode.** Tailwind 4 generates only the classes it finds in its sources, and neither the app directory nor Nuxt UI covers `node_modules`. So the slide and scale classes of the nuxt-extensions transition components were never generated: `LtTransitionSlide`, `LtTransitionSlideBottom` and `LtTransitionSlideRevert` did not slide, and `LtTransitionFadeScale` did not scale. `app/assets/css/tailwind.css` now adds the package's runtime with `@source`, and `tests/unit/tailwind-sources.test.ts` runs Tailwind's compiler and scanner on the stylesheet and fails for every class of the components it would not generate. Vendor-mode projects were not affected; the line is harmless there.
* **Better Auth's admin client plugin is off.** nest-server registers no `admin()` plugin, so every `admin.*` call of the auth client answered 404, and nothing in the template makes one. `nuxt.config.ts` now sets `ltExtensions.auth.enableAdmin: false`; the admin area keeps going by the user's role. `tests/e2e/auth-admin-role.spec.ts` walks it against a real API and fails on any request to `/iam/admin/*`; it needs the API started with `PLAYWRIGHT=true`, which switches nest-server's 15-second role cache off, and `docs/e2e-auth.md` now starts it that way in every example. A project whose API registers `admin()` itself keeps `true`.

Follow the [2.38.5 migration guide](https://github.com/lenneTech/nuxt-base-starter/blob/v2.38.5/migration-guides/2.38.5-nuxt-extensions-1.28.0.md).


### Bug Fixes

* **deps:** nuxt-extensions 1.28.0, Tailwind scans its components, the admin plugin is off (#41) ([d873221](https://github.com/lenneTech/nuxt-base-starter/commit/d873221a16b2f2d16a69eacaa55399a8b53eb730))

### [2.38.4](https://github.com/lenneTech/nuxt-base-starter/compare/v2.38.3...v2.38.4) (2026-11-07)


### Highlights for adopters

* **Locally, the verify-email page says where the link is.** A freshly generated project runs its API without SMTP, so signing up sends no mail and the API only logs the verification link in its terminal. While `/auth/verify-email` waits for the link, it now shows "Lokal ohne SMTP: Den Bestätigungslink findest du im API-Terminal unter `[EMAIL VERIFICATION]`." The hint appears only when `runtimeConfig.public.appEnv` is exactly `local` (`NUXT_PUBLIC_APP_ENV=local`, or `nuxt dev` without it); a deployed stage never shows it. Follow the [2.38.4 migration guide](https://github.com/lenneTech/nuxt-base-starter/blob/v2.38.4/migration-guides/2.38.4-verify-email-local-smtp-hint.md).


### Bug Fixes

* **auth:** say locally where the verification link is when there is no SMTP (#40) ([7cd6f82](https://github.com/lenneTech/nuxt-base-starter/commit/7cd6f82c2025f380f6b673011cf931dc2e45e7c3))

### [2.38.3](https://github.com/lenneTech/nuxt-base-starter/compare/v2.38.2...v2.38.3) (2026-11-07)


### Highlights for adopters

* **AI prompts switched off stay on the management page.** A prompt saved with "Aktiv" off disappeared from `/app/settings/ai-prompts` right after the save, so its owner could not switch it on again. The page now asks for the disabled prompts too (`@lenne.tech/nuxt-extensions` 1.27.0, `load({ includeDisabled: true })`) and shows them marked "inaktiv"; the chat keeps offering active prompts only. The API side is nest-server 12.7.0; an older API ignores the parameter and nothing breaks. The edit and delete buttons of each prompt now have names a screen reader can announce. Follow the [2.38.3 migration guide](https://github.com/lenneTech/nuxt-base-starter/blob/v2.38.3/migration-guides/2.38.3-ai-prompts-include-disabled.md).


### Bug Fixes

* **ai:** keep disabled prompts on the AI prompt management page, and name its icon buttons (#39) ([697b324](https://github.com/lenneTech/nuxt-base-starter/commit/697b3241598d4b26a268d7506a305f88a1f5221b))

### [2.38.2](https://github.com/lenneTech/nuxt-base-starter/compare/v2.38.1...v2.38.2) (2026-11-06)


### Highlights for adopters

* **The 2FA page signs in through the nuxt-extensions helpers, and auth errors read as German text.** `app/pages/auth/2fa.vue` completes the second factor with `useLtAuth().twoFactor.verifyTotp` / `verifyBackupCode` of nuxt-extensions 1.26.0 and no longer handles tokens itself. An expired challenge, too many attempts and a temporarily locked account each get their own message instead of "Code ungültig". The security settings page no longer shows raw `#LTNS_…` codes or Better Auth's English messages. Follow the [2.38.2 migration guide](https://github.com/lenneTech/nuxt-base-starter/blob/v2.38.2/migration-guides/2.38.2-2fa-helpers-and-readable-errors.md); take the page and its test together.


### Bug Fixes

* **auth:** readable 2FA error texts, and the 2FA page signs in through the nuxt-extensions helpers (#38) ([4a64a67](https://github.com/lenneTech/nuxt-base-starter/commit/4a64a670a40b6f41efdd4acffd9887e9887c0ce2))

### [2.38.1](https://github.com/lenneTech/nuxt-base-starter/compare/v2.38.0...v2.38.1) (2026-11-06)


### Highlights for adopters

* **Security fix for every project with two-factor sign-in.** In the cookie mode, nest-server answers the second factor with the opaque session token, and `app/pages/auth/2fa.vue` stored it in the script-readable cookie `lt-jwt-token` for seven days, so a single XSS could take over the session. 2.38.1 stores a token from an answer only when it is a JWT, signs in on the session cookie otherwise, removes a session token an earlier version stored, and raises `@lenne.tech/nuxt-extensions` to 1.26.0, which applies the same rule to its own helpers. The 2FA sign-in works in the cookie and in the JWT mode. Follow the [2.38.1 migration guide](https://github.com/lenneTech/nuxt-base-starter/blob/v2.38.1/migration-guides/2.38.1-2fa-session-token-out-of-js-cookie.md): raise nuxt-extensions, take over the 2FA page (or apply its diff), take over the tests.


### Bug Fixes

* **auth:** keep the session token out of the script-readable token cookie after 2FA (#36) ([d68478d](https://github.com/lenneTech/nuxt-base-starter/commit/d68478d18f833760ae69822ab22fcbadb0277afe))

## [2.38.0](https://github.com/lenneTech/nuxt-base-starter/compare/v2.37.0...v2.38.0) (2026-11-06)


### Highlights for adopters

* **Projects that move to nest-server 12.6.0 need this update first.** From 12.6.0 on, the verification mail links with a sealed token and no e-mail address. The old `/auth/verify-email` then offers no "send a new e-mail" for an expired link, and the E2E helper finds no verification token in the API log, so every spec that confirms an address fails. 2.38.0 sends a refused link's token for a new mail and shows the address the API answers masked; the E2E helper reads both log formats. It works with older nest-server versions too, so take it before the API update. Follow the [2.38.0 migration guide](https://github.com/lenneTech/nuxt-base-starter/blob/v2.38.0/migration-guides/2.38.0-verify-email-resend-by-token.md).


### Features

* **auth:** send a new verification mail by the refused link's token (#35) ([5e21a48](https://github.com/lenneTech/nuxt-base-starter/commit/5e21a48be5617e69c9343b35b2c92414b7b07cc3))


### Bug Fixes

* **tooling:** stop the root pnpm run from warning that node_modules is out of date (#33) ([2e34d15](https://github.com/lenneTech/nuxt-base-starter/commit/2e34d1543683fcaa8156b748af9800a913f999a9))


### Documentation

* **auth:** name that the setup hint is only reachable at /auth/setup (#34) ([d0252ed](https://github.com/lenneTech/nuxt-base-starter/commit/d0252edb4f6482dbffbfe2ef2ece4a6b12d9754f))


### Tests

* **e2e:** check the refusal when a long-running API rate-limits unreadable tokens ([6318486](https://github.com/lenneTech/nuxt-base-starter/commit/63184862cff34ad50609b5dbf035295c144820c8))

## [2.37.0](https://github.com/lenneTech/nuxt-base-starter/compare/v2.36.0...v2.37.0) (2026-11-06)


### Highlights for adopters

* **Every existing project needs an update, including one that does not use Plausible.** `@nuxtjs/plausible` is on by default and fell back to `plausible.io` without an analytics host, so every project reported its pageviews there, with record ids, codes, click ids and external referrers. From 2.37.0 on, Plausible runs only with an explicitly set host (`NUXT_PLAUSIBLE_API_URL` at build time or `NUXT_PUBLIC_PLAUSIBLE_API_HOST` on the stage), and nothing that names a person or opens an account reaches the analytics server, whichever server it is. `/auth/verify-email` keeps the e-mail address and the token out of the URL. Follow the [2.37.0 migration guide](https://github.com/lenneTech/nuxt-base-starter/blob/v2.37.0/migration-guides/2.37.0-plausible-explicit-host.md); its steps 1 to 4 apply to every project.


### Bug Fixes

* **analytics:** Plausible only with an explicit host, nothing personal in analytics or the verify-email URL (#32) ([6bff3ff](https://github.com/lenneTech/nuxt-base-starter/commit/6bff3fffb3598bee2b8137f2452330371a9900c4))
* **analytics:** guard nested routes, and make the Dockerfile build arg a step for every project ([49abe96](https://github.com/lenneTech/nuxt-base-starter/commit/49abe96b27b81ff6136641d2633e834f21fc1917))

## [2.36.0](https://github.com/lenneTech/nuxt-base-starter/compare/v2.35.1...v2.36.0) (2026-11-05)


### Highlights for adopters

* **Projects that pair with nest-server 12.4.0 or newer need an update.** From that version on, a deployed API creates the first admin over HTTP only where that is released, so the old setup page shows a form whose every submit fails with 403. Follow the [2.36.0 migration guide](https://github.com/lenneTech/nuxt-base-starter/blob/v2.36.0/migration-guides/2.36.0-system-setup-http-init.md); its steps 1 and 2 are safe on older nest-server versions too.


### Features

* **auth:** show the setup form only while the API takes the first admin over HTTP (#31) ([d2f42e0](https://github.com/lenneTech/nuxt-base-starter/commit/d2f42e0f73a2023de9520f60a8c89ec3ef07a542))


### Documentation

* **migration:** name the vendor-mode import of the copied setup spec ([861389b](https://github.com/lenneTech/nuxt-base-starter/commit/861389be349d55788454f3f30a4e0a1f40b0543e))

### [2.35.1](https://github.com/lenneTech/nuxt-base-starter/compare/v2.35.0...v2.35.1) (2026-11-05)


### Highlights for adopters

* **Existing projects need an update before they move to vue-tsc 3.3.14, and vendor-mode projects may already be on it.** vue-tsc 3.3.14 stops type-checking a template at the first `//` inside a component attribute, often without an error, and the vendored core printed three lint warnings on every run. Follow the [2.35.1 migration guide](https://github.com/lenneTech/nuxt-base-starter/blob/v2.35.1/migration-guides/2.35.1-vendor-core-lint-vue-tsc.md).


### Bug Fixes

* **lint:** keep the template's plugins away from a vendored core ([217df0f](https://github.com/lenneTech/nuxt-base-starter/commit/217df0f3934686c66ad04c1b68cb83b36f33741b))
* **types:** bind URLs on components, so vue-tsc 3.3.14 checks whole templates ([8ec8902](https://github.com/lenneTech/nuxt-base-starter/commit/8ec890213acbd2732315edd2dc96372e04a5e155))


### Documentation

* **migration:** add the 2.35.1 guide ([4e69185](https://github.com/lenneTech/nuxt-base-starter/commit/4e69185342e086080f389a0fdf6da4bccd8fbd8e))


### Chores

* **deps:** raise @lenne.tech/nuxt-extensions to 1.24.1 ([5efbe6d](https://github.com/lenneTech/nuxt-base-starter/commit/5efbe6d5bb103d783a24baeb1d672888da16a873))

## [2.35.0](https://github.com/lenneTech/nuxt-base-starter/compare/v2.34.1...v2.35.0) (2026-11-05)


### Highlights for adopters

* **Existing projects need an update, whether or not they use Plausible on purpose.** `@nuxtjs/plausible` is on by default, and its tracker sent reset tokens and e-mail addresses from the URL to the analytics host. Follow steps 1 to 3 of the [2.35.0 migration guide](https://github.com/lenneTech/nuxt-base-starter/blob/v2.35.0/migration-guides/2.35.0-plausible-pageviews.md).


### Features

* **config:** add a securityTxt example, off by default (#28) ([4587af0](https://github.com/lenneTech/nuxt-base-starter/commit/4587af0bfb85c0204fe340e23ad1da5ab4c13a27))


### Bug Fixes

* **auth:** keep a reset link across a reload, without handing it to the next person (#27) ([35b989a](https://github.com/lenneTech/nuxt-base-starter/commit/35b989a49fa7b482545ac52037b23b6d36f88fc7))
* **auth:** keep tokens and addresses out of what Plausible reports (#29) ([2b3e9f2](https://github.com/lenneTech/nuxt-base-starter/commit/2b3e9f29497f31b807c1d4ab3eadb937127244ba))


### Chores

* **deps:** drop the expired release-age excludes, name the pinned test in the guide (#30) ([a77266b](https://github.com/lenneTech/nuxt-base-starter/commit/a77266b2b4f01c5a3c8320430042ad0437f6f266))

### [2.34.1](https://github.com/lenneTech/nuxt-base-starter/compare/v2.34.0...v2.34.1) (2026-11-04)


### Performance Improvements

* **check-overrides:** scan the lockfile without copying it once per edge ([36ae7fb](https://github.com/lenneTech/nuxt-base-starter/commit/36ae7fbfa244922d0b0cb6c02309b319bc7defbc))

## [2.34.0](https://github.com/lenneTech/nuxt-base-starter/compare/v2.33.4...v2.34.0) (2026-11-04)


### Features

* **ai:** MCP confirmation switch on /app/settings/ai ([3b41117](https://github.com/lenneTech/nuxt-base-starter/commit/3b41117556db39d1928ae36cdfaea89720058b59))
* **ai:** show the AI pages only while the API runs its AI module ([f53efff](https://github.com/lenneTech/nuxt-base-starter/commit/f53efff736efd7a6aa7b7dab9ea4f2796790d481))


### Bug Fixes

* **deps:** take better-auth 1.7.16 with nest-server 12.3.1, and current dependencies ([01002cf](https://github.com/lenneTech/nuxt-base-starter/commit/01002cf26dfeda6b8d6924e67d4c34e5e276055a))
* **check-overrides:** warn about overrides that change nothing in the resolved tree ([9e172c6](https://github.com/lenneTech/nuxt-base-starter/commit/9e172c6a2c0543720171a2ad460158cad27d8b99))


### Documentation

* **migration:** add the 2.34.0 guide and update the template notes ([1a73c18](https://github.com/lenneTech/nuxt-base-starter/commit/1a73c18787433c552efd8a53c17b06f10ba7d75c))

### [2.33.4](https://github.com/lenneTech/nuxt-base-starter/compare/v2.33.3...v2.33.4) (2026-11-03)


### Bug Fixes

* **audit:** lift glob and minimatch across the major in the build tooling ([322a2db](https://github.com/lenneTech/nuxt-base-starter/commit/322a2db475ed12b6751a89904a4f8c61c5f4e1d1))
* **audit:** read unusable-fix declarations in both suppression guards ([682d533](https://github.com/lenneTech/nuxt-base-starter/commit/682d5333b878c075862cd786895183f8fef5b01e))
* **auth:** let password managers pair the email field with the password ([cc50924](https://github.com/lenneTech/nuxt-base-starter/commit/cc50924b3b590b084e348ea70f587ea3ebb8ece3))
* **icons:** keep the browser on the app's own icon endpoint ([8b36927](https://github.com/lenneTech/nuxt-base-starter/commit/8b36927726dea6d59e3df2b36de190015d2f7ee6))


### Documentation

* **migration:** add the 2.33.4 guide ([e3fed8b](https://github.com/lenneTech/nuxt-base-starter/commit/e3fed8b4fa7197edd243cfd37a98e19d72f76a42))


### Build System

* drop standard-version from the repository root ([dd1bd87](https://github.com/lenneTech/nuxt-base-starter/commit/dd1bd87366a1d58d7a23b135ae10fe2935767def))
* give the pre-push hook a test:unit script at the root ([47a375c](https://github.com/lenneTech/nuxt-base-starter/commit/47a375c828a9f2c1f46d02a0b60c621a0d240af5))


### Tests

* **e2e:** cover several passkeys per account ([272470d](https://github.com/lenneTech/nuxt-base-starter/commit/272470d99336ed726907c103d0df1ce2520bd41e))


### Chores

* **deps:** take @lenne.tech/nuxt-extensions 1.21.0 and refresh dependencies ([b5d10fc](https://github.com/lenneTech/nuxt-base-starter/commit/b5d10fc504aeb1ac819d2ecf33acf88da54d6531))
* keep agent memory out of the public repository ([89b531d](https://github.com/lenneTech/nuxt-base-starter/commit/89b531d0836eeb608a5c817cd002745ff75f3958))

### [2.33.3](https://github.com/lenneTech/nuxt-base-starter/compare/v2.33.2...v2.33.3) (2026-10-29)


### Bug Fixes

* **audit:** catch a fix the advisory does not name in check-suppressions ([72ceac3](https://github.com/lenneTech/nuxt-base-starter/commit/72ceac388c067a66ce2662a705e6a83dcefd1366))
* **audit:** port nest-server's registry lookup to check-overrides ([56f07e7](https://github.com/lenneTech/nuxt-base-starter/commit/56f07e7764dc18ce615542433da2debe79429c4c))

### [2.33.2](https://github.com/lenneTech/nuxt-base-starter/compare/v2.33.1...v2.33.2) (2026-10-28)


### Bug Fixes

* **test:** read page routes with forward slashes on Windows ([7af1e7d](https://github.com/lenneTech/nuxt-base-starter/commit/7af1e7d50896e3abadb078cf3a15286a95593fc2))

### [2.33.1](https://github.com/lenneTech/nuxt-base-starter/compare/v2.33.0...v2.33.1) (2026-10-28)


### Bug Fixes

* **a11y:** let screen readers announce toasts again ([a725d2b](https://github.com/lenneTech/nuxt-base-starter/commit/a725d2b5ca452781d12a148c2c8d0d48c38dafd7))
* **auth:** stop the login and register error toasts repeating their title ([597fdab](https://github.com/lenneTech/nuxt-base-starter/commit/597fdabb7765787a5781f7dc47f1b4d1bfc9e6ed))
* **deps:** take nuxt 4.6.3 and node-forge 1.4.2, suppress the deepmerge advisory ([c604758](https://github.com/lenneTech/nuxt-base-starter/commit/c6047588d8505d41cf5d3815d6dd173ff3e45d79))
* **seo:** end the three unhead warnings nuxt dev printed on almost every page ([5371aa5](https://github.com/lenneTech/nuxt-base-starter/commit/5371aa5ce82ded4fd6724a9bb6e39119085c9bdc))

## [2.33.0](https://github.com/lenneTech/nuxt-base-starter/compare/v2.32.2...v2.33.0) (2026-10-27)


### Features

* **template:** better-auth 1.7.12, nuxt-extensions 1.20.0, @nuxtjs/seo 6 and type-aware lint ([8cc8483](https://github.com/lenneTech/nuxt-base-starter/commit/8cc84830747314c1b16adbe9f72ee2fab93510b9))


### Bug Fixes

* **a11y:** lift every form placeholder to WCAG AA contrast ([23f1742](https://github.com/lenneTech/nuxt-base-starter/commit/23f1742da8b74354950e53b3d684e69d77e44c73))
* **dev:** keep the app's own Nitro routes out of the dev API proxy ([a69ae4a](https://github.com/lenneTech/nuxt-base-starter/commit/a69ae4ac23059392ce63e72e6f89282ef748583c))
* **env:** stop the localhost site URL warning on every install ([f8eac28](https://github.com/lenneTech/nuxt-base-starter/commit/f8eac281f2fb9d1c7f62c929ecb99363e0ca7145))
* **layout:** give the settings, AI and admin pages a side gutter ([e44cd7b](https://github.com/lenneTech/nuxt-base-starter/commit/e44cd7b010c77928afe8fe5bf2257cac2b856e43))

### [2.32.2](https://github.com/lenneTech/nuxt-base-starter/compare/v2.32.1...v2.32.2) (2026-10-22)


### Bug Fixes

* **seo:** give the landing page a meta description ([30da1a1](https://github.com/lenneTech/nuxt-base-starter/commit/30da1a12521a2a792468696dd6b096633fe34ede))
* **seo:** switch off nuxt-og-image until a page defines an OG image ([87bb7ad](https://github.com/lenneTech/nuxt-base-starter/commit/87bb7adf6a2cbbbc4f9a2317eaa7c4f0b233d7b1))

### [2.32.1](https://github.com/lenneTech/nuxt-base-starter/compare/v2.32.0...v2.32.1) (2026-10-20)


### Bug Fixes

* **auth:** render the register form's feature flags on the server ([fba9f7d](https://github.com/lenneTech/nuxt-base-starter/commit/fba9f7d9ff038373da6d16276ce42bcf95521c84))
* **template:** drop the stale simple-git patch and raise nuxt-extensions to 1.19.1 ([0482d45](https://github.com/lenneTech/nuxt-base-starter/commit/0482d4536b6112eae58ff69b222dd213d08141b2))

## [2.32.0](https://github.com/lenneTech/nuxt-base-starter/compare/v2.31.8...v2.32.0) (2026-10-12)


### Features

* **template:** uploads through TusFileUpload arrive and report the stored file id ([1e4c6b6](https://github.com/lenneTech/nuxt-base-starter/commit/1e4c6b6d6ac48030a0b4720e82a47b909cdcb32a))

### [2.31.8](https://github.com/lenneTech/nuxt-base-starter/compare/v2.31.7...v2.31.8) (2026-10-11)


### Bug Fixes

* **template:** update nuxt to 4.6.1 and refresh the template lockfile ([c3f2600](https://github.com/lenneTech/nuxt-base-starter/commit/c3f26006f7d0d8548e92e42b177ad299ef2f7c43))

### [2.31.7](https://github.com/lenneTech/nuxt-base-starter/compare/v2.31.6...v2.31.7) (2026-10-11)


### Bug Fixes

* **template:** lint a fresh vendor-mode project without warnings ([49090f0](https://github.com/lenneTech/nuxt-base-starter/commit/49090f0f81abab1b6c5fa3f587c3d63a44da88d5))

### [2.31.6](https://github.com/lenneTech/nuxt-base-starter/compare/v2.31.5...v2.31.6) (2026-10-11)


### Bug Fixes

* **template:** give unit tests headroom when check runs in parallel ([c237ca1](https://github.com/lenneTech/nuxt-base-starter/commit/c237ca18df9f3afbd97e1bef6c243a42cfb7f677))

### [2.31.5](https://github.com/lenneTech/nuxt-base-starter/compare/v2.31.4...v2.31.5) (2026-10-09)


### Bug Fixes

* **template:** measure the provisioned pnpm outside the project ([515c9ca](https://github.com/lenneTech/nuxt-base-starter/commit/515c9caa797d0f3e98fb98071224a7df1f78e006))
* **template:** update [@lenne](https://github.com/lenne).tech/nuxt-extensions to 1.18.6 ([9154f63](https://github.com/lenneTech/nuxt-base-starter/commit/9154f63cfa5cf42ef4d43f9e885f91178b67a5da))

### [2.31.4](https://github.com/lenneTech/nuxt-base-starter/compare/v2.31.3...v2.31.4) (2026-10-09)


### Bug Fixes

* **template:** guard optimizeDeps.include and pre-bundle the better-auth client ([3059808](https://github.com/lenneTech/nuxt-base-starter/commit/3059808e21133b9dde44a46f3ff917a4d26d88b8))
* **template:** let lint:fix cover tests/ like lint ([0ae4560](https://github.com/lenneTech/nuxt-base-starter/commit/0ae4560175ccb6c3c320f0c9cdcbdda72b9ce874))

### [2.31.3](https://github.com/lenneTech/nuxt-base-starter/compare/v2.31.2...v2.31.3) (2026-10-08)


### Bug Fixes

* **template:** stop declaring API date-time fields as Date ([1bc1120](https://github.com/lenneTech/nuxt-base-starter/commit/1bc112073f5dd1f188a9f496d68eeb43a013d66f))

### [2.31.2](https://github.com/lenneTech/nuxt-base-starter/compare/v2.31.1...v2.31.2) (2026-10-08)


### Bug Fixes

* **template:** update [@lenne](https://github.com/lenne).tech/nuxt-extensions to 1.18.5 ([3321a8e](https://github.com/lenneTech/nuxt-base-starter/commit/3321a8e1b2216e42c2d2ae68cce081b766c1d039))

### [2.31.1](https://github.com/lenneTech/nuxt-base-starter/compare/v2.31.0...v2.31.1) (2026-10-07)


### Bug Fixes

* **template:** pre-bundle qrcode and valibot to stop dev reloads after a cold start ([2bfbd1a](https://github.com/lenneTech/nuxt-base-starter/commit/2bfbd1a817074c76dcb2e7e3d7480e58c9844735))

## [2.31.0](https://github.com/lenneTech/nuxt-base-starter/compare/v2.30.0...v2.31.0) (2026-10-07)


### Features

* **template:** remove the dev-only component page and free /docs ([f71ec95](https://github.com/lenneTech/nuxt-base-starter/commit/f71ec95b78a25fecf2b61b6a88de695b4fbdda08))
* update nuxt to 4.6.0 and refresh dependencies ([c7f6a7c](https://github.com/lenneTech/nuxt-base-starter/commit/c7f6a7ce5b88b31ba8c8af1b421f70bd213b549c))

## [2.30.0](https://github.com/lenneTech/nuxt-base-starter/compare/v2.29.1...v2.30.0) (2026-10-06)


### Features

* **check:** add the check:overrides guard from nest-server ([a16cc77](https://github.com/lenneTech/nuxt-base-starter/commit/a16cc77750f746c0e6694b9c0c99163228890a1b))


### Bug Fixes

* **layout:** announce the header logo link with the site name ([41b75f7](https://github.com/lenneTech/nuxt-base-starter/commit/41b75f7d958db7eb7c03a067eda2cf2b62739e62))
* **security:** close the simple-git and postcss-selector-parser advisories ([7fd6910](https://github.com/lenneTech/nuxt-base-starter/commit/7fd6910cc94819bae2079b48f552b07e72db0f0e))

### [2.29.1](https://github.com/lenneTech/nuxt-base-starter/compare/v2.29.0...v2.29.1) (2026-10-04)


### Bug Fixes

* **layout:** give the slim layout a horizontal gutter on phones ([1a5e07c](https://github.com/lenneTech/nuxt-base-starter/commit/1a5e07c9007fed4bb7aae01f61e4bbee4f884d7f))

## [2.29.0](https://github.com/lenneTech/nuxt-base-starter/compare/v2.28.1...v2.29.0) (2026-10-03)


### Features

* update [@lenne](https://github.com/lenne).tech/nuxt-extensions to 1.18.4, pin better-auth 1.7.7 ([74bdbfb](https://github.com/lenneTech/nuxt-base-starter/commit/74bdbfb17a0899ecb4fe0d6f5d602f115dd24b31))


### Bug Fixes

* **a11y:** localize Nuxt UI on app and error page, raise contrast ([d9e8d07](https://github.com/lenneTech/nuxt-base-starter/commit/d9e8d07032b9e2b6e62ad4ad302fd4880fdcdaa9))
* **audit:** suppress the braces advisory, which has no patched release ([c2a73fb](https://github.com/lenneTech/nuxt-base-starter/commit/c2a73fb45a393534a780290ea327bdf508972cd3))

### [2.28.1](https://github.com/lenneTech/nuxt-base-starter/compare/v2.28.0...v2.28.1) (2026-10-02)


### Bug Fixes

* **test:** read the suppression fixtures from the workspace root ([73330b9](https://github.com/lenneTech/nuxt-base-starter/commit/73330b9d8d097125c183bb75af0b2a82b44d076c))

## [2.28.0](https://github.com/lenneTech/nuxt-base-starter/compare/v2.27.1...v2.28.0) (2026-10-02)


### Features

* **check:** re-check audit suppressions on every check ([61396b9](https://github.com/lenneTech/nuxt-base-starter/commit/61396b9278890878f0782a78050496635166fd84))
* update [@lenne](https://github.com/lenne).tech/nuxt-extensions to 1.18.3 ([bc5ac2a](https://github.com/lenneTech/nuxt-base-starter/commit/bc5ac2a9c78530f2c55479b143590477a24674b7))


### Bug Fixes

* **a11y:** allow pinch zoom in the viewport meta (WCAG 1.4.4) ([492700d](https://github.com/lenneTech/nuxt-base-starter/commit/492700d85f2454d8f59fa02ecd3c4a7384954822))
* **audit:** suppress GHSA-86w9-cpqp-85rv until node-forge ships a fix ([7666beb](https://github.com/lenneTech/nuxt-base-starter/commit/7666bebe2630633f9cd9117938bf6e8bcb263e9d))
* **check:** type-check the app against the isolated .nuxt-check build dir ([da4fc05](https://github.com/lenneTech/nuxt-base-starter/commit/da4fc056367cce2f81552ab39cf0b659c9b3dbfe))

### [2.27.1](https://github.com/lenneTech/nuxt-base-starter/compare/v2.27.0...v2.27.1) (2026-09-28)


### Bug Fixes

* **test:** run the server-start fixtures without an inherited NUXT_API_URL ([b1df0e7](https://github.com/lenneTech/nuxt-base-starter/commit/b1df0e7ee493372c88f7c1584b5395574e81c374))

## [2.27.0](https://github.com/lenneTech/nuxt-base-starter/compare/v2.26.0...v2.27.0) (2026-09-27)


### Bug Fixes

* **ui:** meet WCAG AA with the light-mode semantic color tokens ([75076b9](https://github.com/lenneTech/nuxt-base-starter/commit/75076b9d3f5d988349ed6989dbe7bfa7084a601e))

## [2.26.0](https://github.com/lenneTech/nuxt-base-starter/compare/v2.25.1...v2.26.0) (2026-09-27)


### Features

* update [@lenne](https://github.com/lenne).tech/nuxt-extensions to 1.18.2 and refresh dependencies ([08ae93e](https://github.com/lenneTech/nuxt-base-starter/commit/08ae93e1cccc9a5e8e70dd356cc1e98f895e4657))


### Bug Fixes

* **check:** kill the watchdog's process tree via taskkill on Windows ([#21](https://github.com/lenneTech/nuxt-base-starter/issues/21)) ([4b8aaea](https://github.com/lenneTech/nuxt-base-starter/commit/4b8aaead6bf6986d74309ddd4ce94a57b43be3cb))
* **check:** make the Windows CI job green ([6d63f5b](https://github.com/lenneTech/nuxt-base-starter/commit/6d63f5b29c3275dfc873a6b86aa4c4982892d02e))
* **check:** port the server-start step from bash to Node ([#22](https://github.com/lenneTech/nuxt-base-starter/issues/22)) ([8ac2766](https://github.com/lenneTech/nuxt-base-starter/commit/8ac2766a00a9a0d9d24b0ef08ed2c6834825a978))
* **check:** refuse foreign pids in the watchdog's tree kill and guard unit tests against real signals ([25e60d8](https://github.com/lenneTech/nuxt-base-starter/commit/25e60d817fb3b3718d6bdde6dadd0fb98d69348f))
* **lint:** drop --fix-suggestions from the template's auto-fix ([#17](https://github.com/lenneTech/nuxt-base-starter/issues/17)) ([34ae516](https://github.com/lenneTech/nuxt-base-starter/commit/34ae516457f49c2c9246d96f2fe78eb46c17c3da))
* **lint:** rename oxlint.json to .oxlintrc.json so oxlint loads it ([#20](https://github.com/lenneTech/nuxt-base-starter/issues/20)) ([983817c](https://github.com/lenneTech/nuxt-base-starter/commit/983817c2e73988b8a76ec73248c76d6e3884ad1b))
* **lint:** turn no-console off for scripts/ ([397ca6b](https://github.com/lenneTech/nuxt-base-starter/commit/397ca6b74f8ca4524581ba5d241c827f2b959417))
* **seo:** set site.defaultLocale so pages render lang="de" ([6215a72](https://github.com/lenneTech/nuxt-base-starter/commit/6215a727cc0ededa5b459f38c26496b1e1fba9e0))

### [2.25.1](https://github.com/lenneTech/nuxt-base-starter/compare/v2.25.0...v2.25.1) (2026-09-04)

## [2.25.0](https://github.com/lenneTech/nuxt-base-starter/compare/v2.24.0...v2.25.0) (2026-09-02)


### Features

* **auth:** use the client's verification methods and translate every auth error ([8975b2f](https://github.com/lenneTech/nuxt-base-starter/commit/8975b2f4dc63851937053b4802eda8f7d6c9f98f))

## [2.24.0](https://github.com/lenneTech/nuxt-base-starter/compare/v2.23.2...v2.24.0) (2026-09-02)


### Features

* update [@lenne](https://github.com/lenne).tech/nuxt-extensions to 1.16.0 ([52c5ea2](https://github.com/lenneTech/nuxt-base-starter/commit/52c5ea240644b56ebadc217a0d8f9343e6725f88))

### [2.23.2](https://github.com/lenneTech/nuxt-base-starter/compare/v2.23.1...v2.23.2) (2026-09-01)


### Bug Fixes

* close the two HIGH browserslist advisories ([53dd713](https://github.com/lenneTech/nuxt-base-starter/commit/53dd713cf038b4be659063dd0f74819520d01158))

### [2.23.1](https://github.com/lenneTech/nuxt-base-starter/compare/v2.23.0...v2.23.1) (2026-09-01)

## [2.23.0](https://github.com/lenneTech/nuxt-base-starter/compare/v2.22.4...v2.23.0) (2026-09-01)


### Features

* send security headers, and fix Step 9's false premise ([634f9a5](https://github.com/lenneTech/nuxt-base-starter/commit/634f9a5e30aca7721c2d5a568a15f2d1ae6332c4))

### [2.22.4](https://github.com/lenneTech/nuxt-base-starter/compare/v2.22.3...v2.22.4) (2026-09-01)

### [2.22.3](https://github.com/lenneTech/nuxt-base-starter/compare/v2.22.2...v2.22.3) (2026-08-23)

### [2.22.2](https://github.com/lenneTech/nuxt-base-starter/compare/v2.22.1...v2.22.2) (2026-08-23)

### [2.22.1](https://github.com/lenneTech/nuxt-base-starter/compare/v2.22.0...v2.22.1) (2026-08-23)

## [2.22.0](https://github.com/lenneTech/nuxt-base-starter/compare/v2.21.0...v2.22.0) (2026-08-23)


### Features

* run the auth E2E suite in CI against a real API ([f854108](https://github.com/lenneTech/nuxt-base-starter/commit/f8541081c996b8256236ba74a6b7b1aa5d65e1c3))

## [2.21.0](https://github.com/lenneTech/nuxt-base-starter/compare/v2.20.0...v2.21.0) (2026-08-23)


### Features

* update [@lenne](https://github.com/lenne).tech/nuxt-extensions to 1.14.0 and harden the auth e2e suite ([e00d43c](https://github.com/lenneTech/nuxt-base-starter/commit/e00d43c00f8da0df10b96dd1c47627cc89512b0e))

## [2.20.0](https://github.com/lenneTech/nuxt-base-starter/compare/v2.19.0...v2.20.0) (2026-08-23)


### Features

* preserve pre-hydration input and raise better-auth to 1.7.1 ([33979ce](https://github.com/lenneTech/nuxt-base-starter/commit/33979ce3894eaf281a22c0751cafc7c085442b92))

## [2.19.0](https://github.com/lenneTech/nuxt-base-starter/compare/v2.18.5...v2.19.0) (2026-08-22)


### Bug Fixes

* **docs:** correct the vendor-mode `config.public.*` explanation and give existing projects a repair path ([7dc974d](https://github.com/lenneTech/nuxt-base-starter/commit/7dc974dafcf8261fa2f6335daf42a76ba17e8187))

### [2.18.5](https://github.com/lenneTech/nuxt-base-starter/compare/v2.18.4...v2.18.5) (2026-08-22)


### Bug Fixes

* **e2e:** match the masked email the server actually logs ([2783a91](https://github.com/lenneTech/nuxt-base-starter/commit/2783a9136e93b92f7486951bc8683ed3e9a03aac))

### [2.18.4](https://github.com/lenneTech/nuxt-base-starter/compare/v2.18.3...v2.18.4) (2026-08-22)

### [2.18.3](https://github.com/lenneTech/nuxt-base-starter/compare/v2.18.2...v2.18.3) (2026-08-22)


### Bug Fixes

* **auth:** accept a non-string siteUrl, which is what actually arrives ([867e207](https://github.com/lenneTech/nuxt-base-starter/commit/867e207b4ed53bc0e95e535d4e6fd73df9f2171a))

### [2.18.2](https://github.com/lenneTech/nuxt-base-starter/compare/v2.18.1...v2.18.2) (2026-08-22)

### [2.18.1](https://github.com/lenneTech/nuxt-base-starter/compare/v2.18.0...v2.18.1) (2026-08-22)

## [2.18.0](https://github.com/lenneTech/nuxt-base-starter/compare/v2.17.1...v2.18.0) (2026-08-22)


### Features

* **auth:** build absolute redirect URLs and harden the auth pages ([cb3687c](https://github.com/lenneTech/nuxt-base-starter/commit/cb3687c206f5f6e07b7184fbf352abead8eeada1))

### [2.17.1](https://github.com/lenneTech/nuxt-base-starter/compare/v2.17.0...v2.17.1) (2026-08-18)


### Bug Fixes

* **ci:** stop a broken environment from consuming the whole E2E budget ([58f7ccd](https://github.com/lenneTech/nuxt-base-starter/commit/58f7ccd80ecbefc340c90f532aa3f44482f33898))

## [2.17.0](https://github.com/lenneTech/nuxt-base-starter/compare/v2.16.1...v2.17.0) (2026-08-12)


### Features

* report the app's real build commit and consume nuxt-extensions 1.11.2 ([4661b86](https://github.com/lenneTech/nuxt-base-starter/commit/4661b86c5469badc7554e412c2172c5d6c255087))

### [2.16.1](https://github.com/lenneTech/nuxt-base-starter/compare/v2.16.0...v2.16.1) (2026-07-30)


### Bug Fixes

* **security:** align override targets with nuxt-extensions 1.11.1 mirror ([f4a2d25](https://github.com/lenneTech/nuxt-base-starter/commit/f4a2d2527020ae3a0225ae3a08e046b4e8c3a247))

## [2.16.0](https://github.com/lenneTech/nuxt-base-starter/compare/v2.15.1...v2.16.0) (2026-07-30)


### Features

* isolate check/dev build dirs, harden auth redirect, close last advisory ([d75d34d](https://github.com/lenneTech/nuxt-base-starter/commit/d75d34d7ce637f2af7f23150ae86d68cf7d1bdbb))

### [2.15.1](https://github.com/lenneTech/nuxt-base-starter/compare/v2.15.0...v2.15.1) (2026-07-22)


### Bug Fixes

* **security:** close 11 transitive advisories in the template and the release toolchain ([d282ffe](https://github.com/lenneTech/nuxt-base-starter/commit/d282ffec900c24b171ef5f410515e81ddc875596))

## [2.15.0](https://github.com/lenneTech/nuxt-base-starter/compare/v2.14.0...v2.15.0) (2026-07-20)


### Features

* type-check the test suites (tests/unit + tests/e2e) in check + CI ([fba4ee0](https://github.com/lenneTech/nuxt-base-starter/commit/fba4ee0ce409ba39d6215a1f6b9c8cccc760d958))

## [2.14.0](https://github.com/lenneTech/nuxt-base-starter/compare/v2.13.2...v2.14.0) (2026-07-18)


### Features

* **check:** group the Steps report by project (monorepo/api/app) ([b57677d](https://github.com/lenneTech/nuxt-base-starter/commit/b57677d10fe6b51f94aec653cc66379779773cf1))
* update [@lenne](https://github.com/lenne).tech/nuxt-extensions to 1.11.0 and add unhead single-major guard test ([a452aea](https://github.com/lenneTech/nuxt-base-starter/commit/a452aea4368fc557182a8470bf6f6de1342578d9))


### Bug Fixes

* **check:** bring the orchestrator up to family parity (realChain + root-only steps) ([78665a4](https://github.com/lenneTech/nuxt-base-starter/commit/78665a428f80a76f4fda0c2568001110461e9b11))

### [2.13.2](https://github.com/lenneTech/nuxt-base-starter/compare/v2.13.1...v2.13.2) (2026-07-18)

### [2.13.1](https://github.com/lenneTech/nuxt-base-starter/compare/v2.13.0...v2.13.1) (2026-07-18)

## [2.13.0](https://github.com/lenneTech/nuxt-base-starter/compare/v2.12.0...v2.13.0) (2026-07-17)

## [2.12.0](https://github.com/lenneTech/nuxt-base-starter/compare/v2.11.0...v2.12.0) (2026-07-12)


### Features

* make the app template buildable and testable standalone, not just inside the monorepo ([89608a6](https://github.com/lenneTech/nuxt-base-starter/commit/89608a672a0e89566f8ee177a2b75c32bcd4691e))

## [2.11.0](https://github.com/lenneTech/nuxt-base-starter/compare/v2.10.0...v2.11.0) (2026-07-12)

## [2.10.0](https://github.com/lenneTech/nuxt-base-starter/compare/v2.9.1...v2.10.0) (2026-07-04)

### [2.9.1](https://github.com/lenneTech/nuxt-base-starter/compare/v2.9.0...v2.9.1) (2026-06-23)

## [2.9.0](https://github.com/lenneTech/nuxt-base-starter/compare/v2.8.3...v2.9.0) (2026-06-14)


### Features

* **admin:** add system page to detect App/API build drift via commit SHA ([7f5885d](https://github.com/lenneTech/nuxt-base-starter/commit/7f5885d93fe7bd78a8b206c6eee4aa465060b3f7))

### [2.8.3](https://github.com/lenneTech/nuxt-base-starter/compare/v2.8.2...v2.8.3) (2026-06-07)

### [2.8.2](https://github.com/lenneTech/nuxt-base-starter/compare/v2.8.1...v2.8.2) (2026-06-06)

### [2.8.1](https://github.com/lenneTech/nuxt-base-starter/compare/v2.8.0...v2.8.1) (2026-06-03)

## [2.8.0](https://github.com/lenneTech/nuxt-base-starter/compare/v2.7.2...v2.8.0) (2026-06-01)


### Features

* **ai:** AI assistant UI (chat, settings, admin) for the nest-server AI module ([30df8ba](https://github.com/lenneTech/nuxt-base-starter/commit/30df8baff5a50d816de3b44fa37ea1f917a9527a))
* **ai:** admin UI for prompt templates and learned hints ([796d7bc](https://github.com/lenneTech/nuxt-base-starter/commit/796d7bc81a75cd629a0ac01a39b977adaebe8e3f))
* **ai:** let the connection form pick a provider (OpenAI-compatible / Claude CLI) ([1600a0b](https://github.com/lenneTech/nuxt-base-starter/commit/1600a0bf0ca95b7dc9a02d147cb35c1bd53487ac))
* **ai:** token-usage bar + closing-circle context-window indicator in chat ([3672d7c](https://github.com/lenneTech/nuxt-base-starter/commit/3672d7c9aa4e9f2479fc2df5d96b66fb3fc9b9a2))
* **ai:** user-facing prompt snippet picker + Vorlagen settings page ([23c698d](https://github.com/lenneTech/nuxt-base-starter/commit/23c698d2eab6798e15c1c76487279e7f401b611a))
* **ai:** tenant-aware Slots-UI with override/reset + dynamic placeholder helper ([4858fb6](https://github.com/lenneTech/nuxt-base-starter/commit/4858fb681f3a7c4309feb4b53cc2584b96500638))
* **ai:** token bar shows cumulative per-period usage at every scope ([5e514df](https://github.com/lenneTech/nuxt-base-starter/commit/5e514dfd248ce8756fc5db055b8e56225a596a5f))
* **ai:** token bar opens a click-popover with all numbers; "Konversation leeren" moved out of the token group ([b4099dd](https://github.com/lenneTech/nuxt-base-starter/commit/b4099dd7c19a61d7cfbe03de0a454ecbbb918e53))


### Bug Fixes

* **ai:** admin gating via roles array + meaningful usage badge for unlimited users ([6b8bdfc](https://github.com/lenneTech/nuxt-base-starter/commit/6b8bdfc57e96e0e0f4f015e8c0b508022ef7d65b))
* **ai:** badge shows the last request's tokens, bar handles cumulative period usage ([8d09258](https://github.com/lenneTech/nuxt-base-starter/commit/8d09258f6453cbd65e7fc97886bdaea9a082a2f7))
* **ai:** token-bar shows the last request when the limit is the context window ([744fa29](https://github.com/lenneTech/nuxt-base-starter/commit/744fa297f2e115094510eb9f9cdf3dcbc6fb9619))
* **auth:** capture-phase preventDefault closes the login-form hydration race ([8926130](https://github.com/lenneTech/nuxt-base-starter/commit/89261300aa1621acc451d6fe263ad5388f9297f8))
* **deps:** remove unused dayjs-nuxt module (Vite optimizeDeps interop break) ([2dee546](https://github.com/lenneTech/nuxt-base-starter/commit/2dee546f246044a8c53d405a62e16b0b9ab43389))


### Code Refactoring

* **ai:** rename Snippets→Prompts, Prompt-Templates→Slots in UI; drop global scope ([046930f](https://github.com/lenneTech/nuxt-base-starter/commit/046930f9736f580e200d254d27195f0b5de0603f))
* **ai:** apply code-review findings (perf, isAdmin dedup, docs, tests, SSR) ([d390396](https://github.com/lenneTech/nuxt-base-starter/commit/d3903962e4f5a5d6cd00cb1b03e1a0e3a8a2e9e8))


### Dependencies

* bump @lenne.tech/nuxt-extensions to 1.7.1 + routine patch updates (@better-auth 1.6.13, valibot 1.4.1, @nuxt/ui 4.8.1, vue 3.5.35, lint-staged 17.0.7, @hey-api/openapi-ts 0.97.3, @iconify-json/lucide 1.2.111) ([c489fb9](https://github.com/lenneTech/nuxt-base-starter/commit/c489fb988d44dbdec4b5ecd97e55be771e1a6a63))


### Highlights for adopters

* **AI assistant UI.** New chat (`/app/ai`) with SSE streaming, token-bar with click-popover, context-window indicator, prompt picker, placeholder hint sidebar, plus 6 admin pages under `/app/admin/ai/*` (connections, preferences, budgets, audit log, slots, prompt-hints), the user-facing Vorlagen page (`/app/settings/ai-prompts`), and `/app/settings/ai`. Backed by `@lenne.tech/nuxt-extensions` 1.7.x `useLtAi*` composables and the `@lenne.tech/nest-server` 11.26.x AI module.
* **Auth-form hardening.** Capture-phase `preventDefault` on login + register closes a hydration-race credential-leak window. New `tests/e2e/auth-form-hardening.spec.ts` + `tests/e2e/helpers/safe-form-submit.ts`. **Fork-customized auth pages MUST port this patch — see [migration-guides/2.8.0-ai-module.md](migration-guides/2.8.0-ai-module.md).**
* **`isAdminUser` utility.** Canonical dual-shape admin check (`role: string` ∪ `roles: string[]`) extracted to `app/utils/is-admin-user.ts`; auto-imported and used by `admin.global.ts`, `layouts/default.vue`, and `pages/app/settings/ai-prompts.vue`. Guarded by `tests/unit/utils/is-admin-user.test.ts` (6 cases).
* **Migration guide.** Full 2.7 → 2.8 upgrade path at [migration-guides/2.8.0-ai-module.md](migration-guides/2.8.0-ai-module.md).
* **`ltExtensions.ai`** config block (`{ enabled, basePath }`) added to `nuxt.config.ts`. Set `enabled: false` to opt out of the AI module entirely.
* **Layout nav** gains four entries for authenticated users: `KI-Assistent`, `KI-Vorlagen`, `KI-Einstellungen`, plus `Administration` (admins only).

### [2.7.2](https://github.com/lenneTech/nuxt-base-starter/compare/v2.7.1...v2.7.2) (2026-05-24)

### [2.7.1](https://github.com/lenneTech/nuxt-base-starter/compare/v2.7.0...v2.7.1) (2026-05-24)

## [2.7.0](https://github.com/lenneTech/nuxt-base-starter/compare/v2.6.7...v2.7.0) (2026-05-10)


### Features

* **template:** support lt dev multi-project mode via env-aware URLs and configurable auth cookie names ([e9971ee](https://github.com/lenneTech/nuxt-base-starter/commit/e9971eea3661cff59d5b72adf5f026a0ddce09e8))

### [2.6.7](https://github.com/lenneTech/nuxt-base-starter/compare/v2.6.6...v2.6.7) (2026-04-28)

### [2.6.6](https://github.com/lenneTech/nuxt-base-starter/compare/v2.6.5...v2.6.6) (2026-04-28)

### [2.6.5](https://github.com/lenneTech/nuxt-base-starter/compare/v2.6.4...v2.6.5) (2026-04-28)

### Bug Fixes

- **scripts:** pick random free port for check-server-start and guard against ANSI-wrapped output ([d9c3432](https://github.com/lenneTech/nuxt-base-starter/commit/d9c3432fe664ea2ccbecff33b2b2dd7bd2a08de4))

### [2.6.4](https://github.com/lenneTech/nuxt-base-starter/compare/v2.6.3...v2.6.4) (2026-04-23)

### [2.6.3](https://github.com/lenneTech/nuxt-base-starter/compare/v2.6.2...v2.6.3) (2026-04-18)

### [2.6.2](https://github.com/lenneTech/nuxt-base-starter/compare/v2.6.1...v2.6.2) (2026-04-17)

### Bug Fixes

- **deps:** sync pnpm-lock.yaml with pinned overrides ([26cf45d](https://github.com/lenneTech/nuxt-base-starter/commit/26cf45dad735f2ab9ba4f2e9f0870e3cc04c67e7))

### [2.6.1](https://github.com/lenneTech/nuxt-base-starter/compare/v2.6.0...v2.6.1) (2026-04-17)

## [2.6.0](https://github.com/lenneTech/nuxt-base-starter/compare/v2.5.3...v2.6.0) (2026-04-17)

### Features

- **template:** harden check script with server-start verification and document vendor-mode workflow ([6521650](https://github.com/lenneTech/nuxt-base-starter/commit/65216500261c846a87c66f0cb7a1170a3d0ed2b9))

### [2.5.3](https://github.com/lenneTech/nuxt-base-starter/compare/v2.5.2...v2.5.3) (2026-04-06)

### [2.5.2](https://github.com/lenneTech/nuxt-base-starter/compare/v2.5.1...v2.5.2) (2026-04-04)

### [2.5.1](https://github.com/lenneTech/nuxt-base-starter/compare/v2.5.0...v2.5.1) (2026-03-16)

### Bug Fixes

- prevent build-time baked API URLs by defaulting to empty strings resolved at runtimeOC ([e577648](https://github.com/lenneTech/nuxt-base-starter/commit/e577648a287e18a76c72564d68bacc277b04a500))

## [2.5.0](https://github.com/lenneTech/nuxt-base-starter/compare/v2.3.1...v2.5.0) (2026-03-16)

### Features

- add production default dockerfile ([e338c93](https://github.com/lenneTech/nuxt-base-starter/commit/e338c9363a348c1a63d40a71301240c8e8478835))

## [2.4.0](https://github.com/lenneTech/nuxt-base-starter/compare/v2.3.1...v2.4.0) (2026-03-16)

### Features

- add production default dockerfile ([e338c93](https://github.com/lenneTech/nuxt-base-starter/commit/e338c9363a348c1a63d40a71301240c8e8478835))

### [2.3.1](https://github.com/lenneTech/nuxt-base-starter/compare/v2.3.0...v2.3.1) (2026-03-15)

## [2.3.0](https://github.com/lenneTech/nuxt-base-starter/compare/v2.2.8...v2.3.0) (2026-03-09)

### [2.2.8](https://github.com/lenneTech/nuxt-base-starter/compare/v2.2.7...v2.2.8) (2026-03-08)

### [2.2.5](https://github.com/lenneTech/nuxt-base-starter/compare/v2.2.4...v2.2.5) (2026-02-10)

### [2.2.4](https://github.com/lenneTech/nuxt-base-starter/compare/v2.2.3...v2.2.4) (2026-02-05)

### Bug Fixes

- fix changelog markdown, clear npmrc overrides, and force single worker for Playwright tests ([d90fab4](https://github.com/lenneTech/nuxt-base-starter/commit/d90fab4af78dea6ec5192bad0ca4095f21bef9b8))

### [2.2.3](https://github.com/lenneTech/nuxt-base-starter/compare/v2.2.2...v2.2.3) (2026-02-05)

### Bug Fixes

- fixes TypeScript errors ([8375d69](https://github.com/lenneTech/nuxt-base-starter/commit/8375d69dcfda5c334185843d08f0ff43dd0c501a))

### [2.2.2](https://github.com/lenneTech/nuxt-base-starter/compare/v2.2.1...v2.2.2) (2026-02-04)

### [2.2.1](https://github.com/lenneTech/nuxt-base-starter/compare/v2.2.0...v2.2.1) (2026-02-04)

### Bug Fixes

- bundle lucide loader-circle icon to prevent runtime loading failure ([afc7ae7](https://github.com/lenneTech/nuxt-base-starter/commit/afc7ae79d70db283fe4b2042c624feaf6b6e65cc))

## [2.2.0](https://github.com/lenneTech/nuxt-base-starter/compare/v2.1.4...v2.2.0) (2026-02-04)

### Features

- improve registration and login with email verification, terms checkbox, and TS fixes ([dee6b95](https://github.com/lenneTech/nuxt-base-starter/commit/dee6b95b29890bdccf09570192f869397694b61f))

### [2.1.4](https://github.com/lenneTech/nuxt-base-starter/compare/v2.1.3...v2.1.4) (2026-01-26)

### Bug Fixes

- generate QR code locally as SVG for password manager compatibility ([f4256e9](https://github.com/lenneTech/nuxt-base-starter/commit/f4256e94baf839b800cd5420c49ad9ed14a50f01))

### [2.1.3](https://github.com/lenneTech/nuxt-base-starter/compare/v2.1.2...v2.1.3) (2026-01-26)

### Bug Fixes

- remove trust device feature from 2FA authentication flow ([c631c83](https://github.com/lenneTech/nuxt-base-starter/commit/c631c839a1ae8ee902a7ab3678e034d99840972a))

### [2.1.2](https://github.com/lenneTech/nuxt-base-starter/compare/v2.1.1...v2.1.2) (2026-01-24)

### Bug Fixes

- **forms:** restore UForm/UAuthForm with Valibot schema validation ([aa5e93c](https://github.com/lenneTech/nuxt-base-starter/commit/aa5e93cdd19193cc4dd1153fc4f629407b0273f0))

### [2.1.1](https://github.com/lenneTech/nuxt-base-starter/compare/v2.1.0...v2.1.1) (2026-01-24)

### Bug Fixes

- update packages ([c5c733a](https://github.com/lenneTech/nuxt-base-starter/commit/c5c733ad07b6d5cee248b2f78d65a69b3b4369d4))

## [2.1.0](https://github.com/lenneTech/nuxt-base-starter/compare/v2.0.0...v2.1.0) (2026-01-24)

### Features

- **tests, i18n:** add test infrastructure and error translation integration ([f8aff01](https://github.com/lenneTech/nuxt-base-starter/commit/f8aff01b5c763ea54cee270e10a1a29e2bece867))

## [2.0.0](https://github.com/lenneTech/nuxt-base-starter/compare/v1.2.0...v2.0.0) (2026-01-24)

### ⚠ BREAKING CHANGES

- Local auth, upload, and utility files replaced by package

Migration to @lenne.tech/nuxt-extensions v1.0.1:

- Remove local composables (use-better-auth, use-tus-upload, use-file, use-share, use-tw)
- Remove local lib files (auth-client, auth-state)
- Remove local plugins (auth-interceptor.client)
- Remove local utils (crypto)
- Remove local interfaces (upload.interface)
- Remove local Transition components (now provided by package as Lt\* prefix)
- Simplify user.interface.ts to re-export LtUser from package
- Update all imports to use auto-imported composables (useLtAuth, useLtTusUpload, etc.)
- Update package.json to use npm package instead of yalc

All authentication features now provided by the package:

- Cookie/JWT dual-mode authentication
- Passkey/WebAuthn support
- 2FA/TOTP support
- Auto-logout on 401

Co-Authored-By: Claude Opus 4.5 <noreply@anthropic.com>

### Bug Fixes

- use exact version 1.0.1 for [@lenne](https://github.com/lenne).tech/nuxt-extensions ([fe8d4c2](https://github.com/lenneTech/nuxt-base-starter/commit/fe8d4c21575977bd093a304adc2e18c7edc61110))

- migrate to [@lenne](https://github.com/lenne).tech/nuxt-extensions package ([4c8b732](https://github.com/lenneTech/nuxt-base-starter/commit/4c8b732b9d017a0ff7fb21ef09136dcd7fff81f0))

## [1.2.0](https://github.com/lenneTech/nuxt-base-starter/compare/v1.1.2...v1.2.0) (2026-01-22)

### Features

- **auth:** add Cookie/JWT dual-mode authentication with automatic fallback ([8005425](https://github.com/lenneTech/nuxt-base-starter/commit/800542585dc22c1710f8bf587ee8371458454c79))

### [1.1.2](https://github.com/lenneTech/nuxt-base-starter/compare/v1.1.1...v1.1.2) (2026-01-22)

### [1.1.1](https://github.com/lenneTech/nuxt-base-starter/compare/v1.1.0...v1.1.1) (2026-01-20)

### Bug Fixes

- **auth:** auto-login after registration and improved passkey handling ([625128b](https://github.com/lenneTech/nuxt-base-starter/commit/625128b18fe812c141859946c196f8efb0738dca))
- **auth:** improve 2FA UX and document dev-mode proxy requirements ([4c4b1f4](https://github.com/lenneTech/nuxt-base-starter/commit/4c4b1f4d8b77fa93469ccc1a31d4f3292cc7c724))

## [1.1.0](https://github.com/lenneTech/nuxt-base-starter/compare/v1.0.3...v1.1.0) (2026-01-20)

### Features

- add complete Better-Auth integration with Passkey support and comprehensive documentation ([e0d470c](https://github.com/lenneTech/nuxt-base-starter/commit/e0d470c8229c37bed2948d929676620f344f4878))

## [1.2.0](https://github.com/lenneTech/nuxt-base-starter/compare/v1.0.3...v1.2.0) (2026-01-20)

### Features

- add complete Better-Auth integration with Passkey support and comprehensive documentation ([70fbec1](https://github.com/lenneTech/nuxt-base-starter/commit/70fbec14e38673c5185195fe05f0cd82bf72a800))

## [1.1.0](https://github.com/lenneTech/nuxt-base-starter/compare/v1.0.3...v1.1.0) (2026-01-20)

### [1.0.3](https://github.com/lenneTech/nuxt-base-starter/compare/v1.0.2...v1.0.3) (2026-01-12)

### [1.0.2](https://github.com/lenneTech/nuxt-base-starter/compare/v1.0.1...v1.0.2) (2026-01-12)

### Bug Fixes

- add repository field in package.json ([1f43eae](https://github.com/lenneTech/nuxt-base-starter/commit/1f43eae4445b2f8a54cf4442c79be1bd55cf711c))

### [1.0.1](https://github.com/lenneTech/nuxt-base-starter/compare/v1.0.0...v1.0.1) (2026-01-12)

## [1.0.0](https://github.com/lenneTech/nuxt-base-starter/compare/v0.3.17...v1.0.0) (2026-01-12)

### Bug Fixes

- **DEV-609:** removed duplicate public folder inside app ([#10](https://github.com/lenneTech/nuxt-base-starter/issues/10)) ([25fe0fe](https://github.com/lenneTech/nuxt-base-starter/commit/25fe0fe3c53bc3400373d9c3f0a4b6705952171b))

### [0.3.17](https://github.com/lenneTech/nuxt-base-starter/compare/v0.3.16...v0.3.17) (2025-10-17)

### [0.3.16](https://github.com/lenneTech/nuxt-base-starter/compare/v0.3.15...v0.3.16) (2025-09-05)

### Bug Fixes

- Update environment variable for bug feature toggle ([d875b3e](https://github.com/lenneTech/nuxt-base-starter/commit/d875b3eb586368499b9e628cdabd2f971e7cce7f))

### [0.3.15](https://github.com/lenneTech/nuxt-base-starter/compare/v0.3.14...v0.3.15) (2025-09-05)

### Features

- Add Linear API configuration and update dependencies ([291adfd](https://github.com/lenneTech/nuxt-base-starter/commit/291adfd8ee6e2c464c4b7c74e4c27531bda3892e))

### [0.3.14](https://github.com/lenneTech/nuxt-base-starter/compare/v0.3.13...v0.3.14) (2025-08-01)

### Bug Fixes

- **DEV-446:** Replace pnpm with npm for dependency installation and project commands ([8274c25](https://github.com/lenneTech/nuxt-base-starter/commit/8274c255384b841862d2d70a12c19ea30ecbb9d8))

### [0.3.13](https://github.com/lenneTech/nuxt-base-starter/compare/v0.3.12...v0.3.13) (2025-07-24)

### Bug Fixes

- Update [@lenne](https://github.com/lenne).tech/nuxt-base dependency to latest version ([71dd666](https://github.com/lenneTech/nuxt-base-starter/commit/71dd6669fd9ec25671a102b4d2ad294ac88daa10))

### [0.3.12](https://github.com/lenneTech/nuxt-base-starter/compare/v0.3.11...v0.3.12) (2025-07-24)

### [0.3.11](https://github.com/lenneTech/nuxt-base-starter/compare/v0.3.10...v0.3.11) (2025-05-15)

### Bug Fixes

- Update dependencies and upgrade prettier to 3.5.3 ([90bdc13](https://github.com/lenneTech/nuxt-base-starter/commit/90bdc13942b222431d624ae8fda5ba3b35fe5edc))
- Update dependencies to latest versions ([6f0dd69](https://github.com/lenneTech/nuxt-base-starter/commit/6f0dd696965642324e2fb4e00b2ce66ae371c833))

### [0.3.10](https://github.com/lenneTech/nuxt-base-starter/compare/v0.3.9...v0.3.10) (2025-02-20)

### Bug Fixes

- Fix tailwind error, build error and add dayjs and seo modules ([b1cf768](https://github.com/lenneTech/nuxt-base-starter/commit/b1cf7688091d02a09619c9524376481d286b5b5b))

### [0.3.9](https://github.com/lenneTech/nuxt-base-starter/compare/v0.3.8...v0.3.9) (2025-02-17)

### Bug Fixes

- add missing .npmrc ([47f9bab](https://github.com/lenneTech/nuxt-base-starter/commit/47f9bab4920153fb711ac0fdba43811295e33d82))

### [0.3.8](https://github.com/lenneTech/nuxt-base-starter/compare/v0.3.7...v0.3.8) (2025-02-17)

### Features

- update packages ([786c54c](https://github.com/lenneTech/nuxt-base-starter/commit/786c54c26a074d8cef31805fe5d7737f2a966d35))

### [0.3.7](https://github.com/lenneTech/nuxt-base-starter/compare/v0.3.6...v0.3.7) (2025-02-17)

### Bug Fixes

- change commands from npm to pnpm ([0e513ee](https://github.com/lenneTech/nuxt-base-starter/commit/0e513eeb14c122cdbeb76fb2344ac60dd731d8bd))

### [0.3.6](https://github.com/lenneTech/nuxt-base-starter/compare/v0.3.5...v0.3.6) (2025-02-17)

### Bug Fixes

- **DEV-55:** Add remote .gitignore and custom messages ([cd8ca5c](https://github.com/lenneTech/nuxt-base-starter/commit/cd8ca5c92905c87c794703434c4b555c3cbd60e5))
- **DEV-56:** Postbuild hook stopping process ([ee93a71](https://github.com/lenneTech/nuxt-base-starter/commit/ee93a7146c08cb4c4e70f2454e56bfcb3e1435ed))

### [0.3.5](https://github.com/lenneTech/nuxt-base-starter/compare/v0.3.4...v0.3.5) (2025-02-06)

### Bug Fixes

- **TEC-46:** Ensure .gitignore is copied during setup ([f579ce0](https://github.com/lenneTech/nuxt-base-starter/commit/f579ce0d59c7ffc2da8e4c50c3405fefaf181ede))

### [0.3.4](https://github.com/lenneTech/nuxt-base-starter/compare/v0.3.3...v0.3.4) (2025-02-06)

### Bug Fixes

- fix build command in action ([aad99db](https://github.com/lenneTech/nuxt-base-starter/commit/aad99dbd0381ab22b952d1238e5590124c2f212e))

### [0.3.3](https://github.com/lenneTech/nuxt-base-starter/compare/v0.3.2...v0.3.3) (2025-02-06)

### Bug Fixes

- fix build command in action ([090f190](https://github.com/lenneTech/nuxt-base-starter/commit/090f19019331e9d5b00754c8d0d502dfa60b765c))

### [0.3.2](https://github.com/lenneTech/nuxt-base-starter/compare/v0.3.1...v0.3.2) (2025-02-06)

### Bug Fixes

- adjust github action versions ([fd59c6d](https://github.com/lenneTech/nuxt-base-starter/commit/fd59c6d024196045f1c561cfd6d97ec78d5b2ff3))

### [0.3.1](https://github.com/lenneTech/nuxt-base-starter/compare/v0.3.0...v0.3.1) (2025-02-06)

### Features

- Update to tailwind v4 and change from npm to pnpm ([7457db9](https://github.com/lenneTech/nuxt-base-starter/commit/7457db9ac296ace89e39b4e7e916ee8d25c2eda7))

## [0.3.0](https://github.com/lenneTech/nuxt-base-starter/compare/v0.2.10...v0.3.0) (2025-01-29)

### Features

- **TEC-33:** Bump eslint/vue to 1.0.3 ([#4](https://github.com/lenneTech/nuxt-base-starter/issues/4)) ([28ad752](https://github.com/lenneTech/nuxt-base-starter/commit/28ad752737318593327370cded573e0060d4571e))

### Bug Fixes

- **TEC-20:** fix scripts not working on windows ([#3](https://github.com/lenneTech/nuxt-base-starter/issues/3)) ([c2f4676](https://github.com/lenneTech/nuxt-base-starter/commit/c2f467682be7eb136e158c0820fbb7f33c04559b))

### [0.2.10](https://github.com/lenneTech/nuxt-base-starter/compare/v0.2.9...v0.2.10) (2024-10-22)

### Bug Fixes

- fix wrong variables and update packages ([a78a8d6](https://github.com/lenneTech/nuxt-base-starter/commit/a78a8d60c47718684781844f5a6a32765c3dca6f))

### [0.2.9](https://github.com/lenneTech/nuxt-base-starter/compare/v0.2.8...v0.2.9) (2024-10-18)

### Bug Fixes

- fix e2e test handling and update packages ([54237a9](https://github.com/lenneTech/nuxt-base-starter/commit/54237a9a3d3cac617fc36de1a2f47dfb50ca9ba9))
- fix wrong env variable in plugin ([c0f9716](https://github.com/lenneTech/nuxt-base-starter/commit/c0f9716ceb366d0e196ddd30adf2468d887284e7))

### [0.2.8](https://github.com/lenneTech/nuxt-base-starter/compare/v0.2.7...v0.2.8) (2024-09-30)

### Bug Fixes

- fix e2e test handling and update packages ([71a4d67](https://github.com/lenneTech/nuxt-base-starter/commit/71a4d67c2ed5394ae4d9ed5b2171207bcc1ed972))

### [0.2.7](https://github.com/lenneTech/nuxt-base-starter/compare/v0.2.6...v0.2.7) (2024-09-05)

### Features

- update packages ([cc016ed](https://github.com/lenneTech/nuxt-base-starter/commit/cc016ed1e492cc0209f657ff58cdd0bdb8f22c58))

### [0.2.6](https://github.com/lenneTech/nuxt-base-starter/compare/v0.2.5...v0.2.6) (2024-09-02)

### Features

- update packages ([282e866](https://github.com/lenneTech/nuxt-base-starter/commit/282e866e323999eeb58be7edcd8d2f4b560da612))

### [0.2.5](https://github.com/lenneTech/nuxt-base-starter/compare/v0.2.4...v0.2.5) (2024-07-01)

### Features

- add useFormHelper ([af4323d](https://github.com/lenneTech/nuxt-base-starter/commit/af4323d821df736d016ac34b5d7f0fd4072e8092))
- update packages ([b4cf384](https://github.com/lenneTech/nuxt-base-starter/commit/b4cf38415e5471ac100eba0eb05054dce2c9bd4d))

### [0.2.4](https://github.com/lenneTech/nuxt-base-starter/compare/v0.2.3...v0.2.4) (2024-05-29)

### [0.2.3](https://github.com/lenneTech/nuxt-base-starter/compare/v0.2.2...v0.2.3) (2024-02-20)

### Features

- Remove components because of new cli components command ([6380979](https://github.com/lenneTech/nuxt-base-starter/commit/6380979ba7ca46ce6058f4e1dea4e511d1d0ea9d))

### Bug Fixes

- fix scripts ([107aa14](https://github.com/lenneTech/nuxt-base-starter/commit/107aa1459f327543bfad03b236f9dc6cdbbc52f6))

### [0.2.2](https://github.com/lenneTech/nuxt-base-starter/compare/v0.2.1...v0.2.2) (2024-02-19)

### Features

- update packages ([442eb2d](https://github.com/lenneTech/nuxt-base-starter/commit/442eb2d83ba0c01159440685d7dbcc63aefb08e6))

### Bug Fixes

- fix missing div before layout to prevent errors ([626dc2b](https://github.com/lenneTech/nuxt-base-starter/commit/626dc2b82e7c955eda57572ec59b14a5049b4bd5))

### [0.2.1](https://github.com/lenneTech/nuxt-base-starter/compare/v0.2.0...v0.2.1) (2024-02-02)

## [0.2.0](https://github.com/lenneTech/nuxt-base-starter/compare/v0.1.23...v0.2.0) (2024-02-02)

### [0.1.23](https://github.com/lenneTech/nuxt-base-starter/compare/v0.1.22...v0.1.23) (2023-10-21)

### [0.1.22](https://github.com/lenneTech/nuxt-base-starter/compare/v0.1.21...v0.1.22) (2023-10-21)

### [0.1.21](https://github.com/lenneTech/nuxt-base-starter/compare/v0.1.20...v0.1.21) (2023-10-19)

### [0.1.20](https://github.com/lenneTech/nuxt-base-starter/compare/v0.1.19...v0.1.20) (2023-07-03)

### Features

- Add package-lock and remove auto-start ([500a7ee](https://github.com/lenneTech/nuxt-base-starter/commit/500a7eeca81de331929d314e7dfebeb19fc0b0c4))

### [0.1.19](https://github.com/lenneTech/nuxt-base-starter/compare/v0.1.18...v0.1.19) (2023-07-02)

### Features

- added eslint-config ([d0f9146](https://github.com/lenneTech/nuxt-base-starter/commit/d0f9146eba44a72c839be8996357a9f2a55e8737))
- updated eslint-config version ([2f1ef56](https://github.com/lenneTech/nuxt-base-starter/commit/2f1ef56b67eb4866908753f67e9b27b98a174543))

### [0.1.18](https://github.com/lenneTech/nuxt-base-starter/compare/v0.1.17...v0.1.18) (2023-06-26)

### Features

- add init command ([defa0a4](https://github.com/lenneTech/nuxt-base-starter/commit/defa0a46b4d9d0fa0448afddcb2db25d41252159))

### [0.1.17](https://github.com/lenneTech/nuxt-base-starter/compare/v0.1.16...v0.1.17) (2023-06-26)

### [0.1.16](https://github.com/lenneTech/nuxt-base-starter/compare/v0.1.15...v0.1.16) (2023-06-12)

### Bug Fixes

- fix vueuse integration ([0fdc1ee](https://github.com/lenneTech/nuxt-base-starter/commit/0fdc1ee1365bade6157620c307c7efe6080a4f4f))

### [0.1.15](https://github.com/lenneTech/nuxt-base-starter/compare/v0.1.14...v0.1.15) (2023-06-12)

### Bug Fixes

- fix install ([8159d1c](https://github.com/lenneTech/nuxt-base-starter/commit/8159d1cfb7c7ad03ac563d2744857c6a21e9fda5))

### [0.1.14](https://github.com/lenneTech/nuxt-base-starter/compare/v0.1.13...v0.1.14) (2023-06-12)

### Features

- remove storybook and add updates ([af33d31](https://github.com/lenneTech/nuxt-base-starter/commit/af33d317717ee0c3109b1730708ebd863293485a))

### [0.1.13](https://github.com/lenneTech/nuxt-base-starter/compare/v0.1.12...v0.1.13) (2023-04-23)

### [0.1.12](https://github.com/lenneTech/nuxt-base-starter/compare/v0.1.11...v0.1.12) (2023-04-01)

### Features

- Add some usefull scripts ([05102f9](https://github.com/lenneTech/nuxt-base-starter/commit/05102f91fcf098aef211db9c15b583bb7fd0aacf))
- Set nuxt-base watch prop default to false ([48189ea](https://github.com/lenneTech/nuxt-base-starter/commit/48189ea30501b698e2edb7d4cdfc56006964839f))

### [0.1.11](https://github.com/lenneTech/nuxt-base-starter/compare/v0.1.10...v0.1.11) (2023-04-01)

### Features

- Add default formatter in vscode ([b9a98b5](https://github.com/lenneTech/nuxt-base-starter/commit/b9a98b58ddd6f08136e3c46a1cfe4a6f7ec1e0e0))

### [0.1.10](https://github.com/lenneTech/nuxt-base-starter/compare/v0.1.9...v0.1.10) (2023-04-01)

### Bug Fixes

- fix package.json ([d277732](https://github.com/lenneTech/nuxt-base-starter/commit/d277732b5c2af1c8dd6d5eed7f10875016ddebe2))

### [0.1.9](https://github.com/lenneTech/nuxt-base-starter/compare/v0.1.8...v0.1.9) (2023-04-01)

### Features

- Add pinia ([230246a](https://github.com/lenneTech/nuxt-base-starter/commit/230246ab16c16122255ad697dfc506fc417a2649))

### [0.1.8](https://github.com/lenneTech/nuxt-base-starter/compare/v0.1.7...v0.1.8) (2023-03-31)

### Features

- Add version check ([fe85709](https://github.com/lenneTech/nuxt-base-starter/commit/fe857099af96fa3fda0e06faecbd483e59f279fd))
- Remove package-lock.json ([149a88a](https://github.com/lenneTech/nuxt-base-starter/commit/149a88ab9917a9738ed5916a3604dd50557405d8))

### [0.1.7](https://github.com/lenneTech/nuxt-base-starter/compare/v0.1.6...v0.1.7) (2023-03-31)

### Features

- Add webhook url secret ([5719919](https://github.com/lenneTech/nuxt-base-starter/commit/57199194d95aa15783d1f04a2216db1580f493d4))

### [0.1.6](https://github.com/lenneTech/nuxt-base-starter/compare/v0.1.5...v0.1.6) (2023-03-31)

### Features

- Change default host ([b026fed](https://github.com/lenneTech/nuxt-base-starter/commit/b026fed7eaf8c5964bac5cc4a5c37074878a8d30))

### [0.1.5](https://github.com/lenneTech/nuxt-base-starter/compare/v0.1.4...v0.1.5) (2023-03-31)

### Features

- Add release workflow ([fd3720c](https://github.com/lenneTech/nuxt-base-starter/commit/fd3720c62454cd16ca92b8614e9225af2149b547))

### [0.1.4](https://github.com/lenneTech/nuxt-base-starter/compare/v0.1.3...v0.1.4) (2023-03-31)

### [0.1.3](https://github.com/lenneTech/nuxt-base-starter/compare/v0.1.2...v0.1.3) (2023-03-31)

### Features

- Add standard version ([08ec915](https://github.com/lenneTech/nuxt-base-starter/commit/08ec9159dd831a76714a7677500dce20ce4347fa))
