/**
 * The version people read: `<Major>.<Minor>.<Build>`.
 *
 * Every image carries two build values, both from the CI (lt-ship 1.3+ on the cluster, the
 * lt-monorepo CI on TurboOps), neither from the repository:
 *
 * - the commit (`APP_VERSION_COMMIT`): what machines compare, see `server/utils/build-commit.ts`;
 * - the build number (`APP_VERSION_BUILD`): the project's CI pipeline counter, always increasing.
 *
 * Major.Minor come from `package.json` and are raised by hand; the build number takes the patch
 * position. A promotion dev -> test -> main reuses the image, so every stage shows the same
 * version. Without a build number (local dev, a build outside the lt pipelines) the
 * `package.json` version is shown unchanged. The API composes its version the same way
 * (`composeVersion` in `@lenne.tech/nest-server`).
 *
 * Shared by the app (`useSystem`) and the server (`/api/build-identity`).
 */

/**
 * The build number as a plain digit string, or `''` when there is none.
 *
 * Takes `unknown` on purpose: Nitro applies `NUXT_PUBLIC_*` through `destr()`, so
 * `NUXT_PUBLIC_APP_BUILD=1875` arrives as the NUMBER 1875, and a blanked variable as `''`.
 */
export function normalizeBuildNumber(value: unknown): string {
  const text = typeof value === 'number' ? String(value) : typeof value === 'string' ? value.trim() : '';
  return /^\d+$/.test(text) ? text : '';
}

/**
 * `<Major>.<Minor>.<Build>` from the package version and the build number. Returns the package
 * version unchanged without a usable build number or when it is not a `<major>.<minor>…` version.
 */
export function composeVersion(version: unknown, build: unknown): string {
  const base = typeof version === 'string' && version.trim() ? version.trim() : '0.0.0';
  const buildNumber = normalizeBuildNumber(build);
  const match = /^(\d+)\.(\d+)/.exec(base);
  return match && buildNumber ? `${match[1]}.${match[2]}.${buildNumber}` : base;
}
