# Build number: `<Major>.<Minor>.<Build>` next to the commit

Starter-only change, number not known yet (see the root `CLAUDE.md`, "Versioning").

## What changes

Every image carries a second build value next to the commit: the build number, the project's CI
pipeline counter, as the Docker build arg `APP_VERSION_BUILD`. The cluster deploy pipeline passes
it, the lt-monorepo CI on TurboOps too. The commit stays what machines compare; the build number
is for people:

- `/app/admin/system` shows the App version as `<Major>.<Minor>.<Build>` (e.g. `4.0.1875`).
- `GET /api/build-identity` answers `{ build, commit, version }`.
- Major.Minor come from `package.json` and are raised by hand; the patch digit is replaced.
- Without a build number (local dev) the `package.json` version is shown, as before.

The API does the same from `@lenne.tech/nest-server` 12.14.0 (`getBuild`, `composeVersion`;
`GET /meta` and `/health-check` report `build`).

Why: projects needed a readable, increasing version for testers and customers. The only one that
had it (via semantic-release) paid with a bot commit after every merge, which broke promotions and
needed a token with write access. The build number needs no commit, no tag and no token, and a
promotion dev -> test -> main carries it along with the image.

## Migrating a project

1. `Dockerfile` (runner stage, next to `APP_VERSION_COMMIT`):
   ```dockerfile
   ARG APP_VERSION_BUILD=
   ENV NUXT_PUBLIC_APP_BUILD=$APP_VERSION_BUILD
   ENV APP_VERSION_BUILD=$APP_VERSION_BUILD
   ```
2. `nuxt.config.ts`: `const appBuild = process.env.APP_VERSION_BUILD || '';` and `appBuild` in
   `runtimeConfig.public`.
3. Take over `shared/utils/build-version.ts`, `resolveBuildNumber()` in
   `server/utils/build-commit.ts`, `server/api/build-identity.get.ts`, `app/composables/useSystem.ts`
   and the `#shared` alias in `vitest.config.ts`, with their tests. `resolveBuildNumber()` needs
   `import { normalizeBuildNumber } from '#shared/utils/build-version';` at the top of
   `build-commit.ts`: Nitro and the typecheck auto-import it, but vitest does not, so without the
   line `tests/unit/server/build-identity.test.ts` fails with `normalizeBuildNumber is not defined`.
4. CI: on the cluster nothing to do, its deploy pipeline passes the build arg. With docker compose (TurboOps), pass
   `APP_VERSION_BUILD: ${BUILD_NUMBER:-}` as build arg and set `BUILD_NUMBER: $CI_PIPELINE_IID` in
   the build job (lt-monorepo does both).
5. Set Major.Minor in `package.json` deliberately (e.g. `1.0.0` for a new project instead of the
   starter version it was generated from).
