/**
 * The pre-commit hook works in this repository, not only in the projects generated from the template.
 *
 * `nuxt-base-template/package.json` installs the hook (`simple-git-hooks`, `pre-commit: npx lint-staged`)
 * into the git repository it sits in. In a generated project that is the template's own root. Here it is
 * this repository, so git runs the hook from this root, and two things went wrong (measured 2026-12-01,
 * lint-staged 17.6.3):
 *
 * - The root had no lint-staged, so every commit had npx download the newest release from the registry,
 *   past the lockfile and pnpm's `minimumReleaseAge`.
 * - lint-staged found one configuration, the template's. With a single configuration it matches the
 *   patterns against paths relative to its working directory, this root (`lib/runAll.js`: "Use actual
 *   cwd if it's specified, or there's only a single config file"). `app/**` never matched
 *   `nuxt-base-template/app/…`, so no commit was linted or formatted ("lint-staged could not find any
 *   staged files matching configured tasks"). With a configuration here as well, each one runs in its
 *   own directory, and the template's patterns match its files again.
 *
 * Root-only: `lt fullstack init` copies only `nuxt-base-template/`, so nothing here reaches a project.
 */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

const root = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8'));
const template = JSON.parse(readFileSync(new URL('../nuxt-base-template/package.json', import.meta.url), 'utf8'));

test('the hook the template installs is the one this root is set up for', () => {
  assert.equal(template['simple-git-hooks']?.['pre-commit'], 'npx lint-staged');
});

test('the root pins the same lint-staged as the template, so npx finds it here instead of downloading it', () => {
  assert.match(root.devDependencies?.['lint-staged'] ?? '', /^\d+\.\d+\.\d+$/);
  assert.equal(root.devDependencies['lint-staged'], template.devDependencies?.['lint-staged']);
});

test("the root has a lint-staged configuration of its own, so the template's runs in its own directory", () => {
  assert.ok(root['lint-staged'] && Object.keys(root['lint-staged']).length > 0);
  assert.ok(template['lint-staged'] && Object.keys(template['lint-staged']).length > 0);
});
