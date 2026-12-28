/** The parts of check-page-weight.mjs that need no build, and its place in the check chain. */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

import { bugReporter, deliveries, deliveryProblem, overLimit, publicConfig, startFiles } from './check-page-weight.mjs';

const { scripts } = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8'));

test('counts what the page loads at once, each file once', () => {
  const html = `
    <link rel="stylesheet" href="/_nuxt/entry.css" crossorigin>
    <link rel="modulepreload" as="script" crossorigin href="/_nuxt/a.js">
    <link rel="modulepreload" as="script" crossorigin href="/_nuxt/b.js">
    <link rel="prefetch" as="script" crossorigin href="/_nuxt/later.js">
    <link rel="icon" href="/favicon.ico">
    <script type="module" src="/_nuxt/a.js" crossorigin></script>
    <script src="//example.com/foreign.js"></script>
    <script>window.inline = true</script>`;
  assert.deepEqual(startFiles(html), { css: ['/_nuxt/entry.css'], js: ['/_nuxt/a.js', '/_nuxt/b.js'] });
});

test('reads the runtime config, values Nuxt replaced by a variable included', () => {
  const html = '<script>window.other=1</script><script>window.__NUXT__=(function(a){return {data:{},config:{public:{appEnv:a,site:{env:a}}}}}("development"))</script>';
  assert.equal(publicConfig(html).appEnv, 'development');
  assert.throws(() => publicConfig('<script>window.other=1</script>'), /no runtime config/);
});

test('allows the bug reporter only in a build for another environment than production', () => {
  assert.equal(bugReporter({ appEnv: 'production' }), 'absent');
  assert.equal(bugReporter({ appEnv: 'develop', bugLt: {} }), 'allowed');
  assert.equal(bugReporter({ appEnv: 'production', bugLt: {} }), 'forbidden');
  assert.equal(bugReporter({ bugLt: {} }), 'forbidden');
});

test('names each kind above its limit, and nothing at the limit', () => {
  const limits = { css: 10, html: 5, js: 100 };
  assert.deepEqual(overLimit({ css: 10, html: 5, js: 100 }, limits), []);
  assert.deepEqual(overLimit({ css: 9, html: 5.2, js: 120 }, limits), ['HTML weighs 5.2 KB (gzip), the limit is 5 KB', 'JS weighs 120.0 KB (gzip), the limit is 100 KB']);
});

test('expects public answers compressed and answers with a secret at full size', () => {
  const list = deliveries({ css: ['/_nuxt/entry.css'], js: ['/_nuxt/a.js', '/_nuxt/b.js'] });
  const expected = (path, headers = {}) => list.find((entry) => entry.path === path && Object.entries(headers).every(([name, value]) => entry.headers[name] === value))?.encoding;
  assert.equal(expected('/', { 'accept-encoding': 'br, gzip' }), 'br');
  assert.equal(expected('/', { 'accept-encoding': 'gzip' }), 'gzip');
  assert.equal(expected('/_nuxt/entry.css'), 'br');
  assert.equal(expected('/_nuxt/a.js'), 'br');
  const secret = list.filter((entry) => entry.encoding === undefined).map((entry) => entry.path);
  for (const path of ['/', '/?token=secret', '/auth/login', '/app', '/app/admin']) assert.ok(secret.includes(path), path);
  // Asked for without `Accept-Encoding`, every answer is uncompressed and the check proves nothing.
  assert.ok(list.every((entry) => entry.headers['accept-encoding']));
});

test('names an answer with the wrong encoding, and one that proves nothing', () => {
  const page = { encoding: 'br', headers: {}, path: '/' };
  const secret = { encoding: undefined, headers: {}, path: '/auth/login' };
  assert.equal(deliveryProblem(page, { bytes: 9000, encoding: 'br', status: 200 }), undefined);
  assert.equal(deliveryProblem(secret, { bytes: 9000, encoding: undefined, status: 200 }), undefined);
  assert.match(deliveryProblem(page, { bytes: 9000, encoding: undefined, status: 200 }), /^\/ .*not compressed, expected br/);
  assert.match(deliveryProblem(secret, { bytes: 9000, encoding: 'br', status: 200 }), /compressed with br.*BREACH/);
  // A redirect, an error page or a page under 1 KB is never compressed, whatever the rules say.
  assert.match(deliveryProblem(secret, { bytes: 9000, encoding: undefined, status: 302 }), /HTTP 302/);
  assert.match(deliveryProblem(secret, { bytes: 200, encoding: undefined, status: 200 }), /200 bytes/);
});

test('every check of the root weighs the page after the template built it', () => {
  for (const [name, template] of [
    ['check', 'pnpm run check'],
    ['check:fix', 'pnpm run check:fix'],
    ['check:naf', 'pnpm run check:naf'],
  ]) {
    assert.ok(scripts[name].endsWith(`cd nuxt-base-template && ${template} && cd .. && node scripts/check-page-weight.mjs`), name);
  }
  assert.ok(scripts['test:scripts'].includes('scripts/check-page-weight.test.mjs'));
});
