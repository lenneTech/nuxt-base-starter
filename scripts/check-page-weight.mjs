#!/usr/bin/env node
/**
 * Holds the weight of the template's start page: what a browser loads before the page can be used.
 *
 * Every generated project starts with this bundle, so a module that slips into it costs all of them,
 * and nothing else notices: build, tests and types stay green. bug.lt is the measured case (300 KB of
 * JavaScript, minified). It is a build choice (`bug.enabled` in nuxt.config.ts) and must never reach
 * a production build.
 *
 * Starts the server the template's `check` has just built, fetches `/` and weighs the HTML plus the
 * JavaScript and CSS it names, gzipped, so the result does not depend on how the server compresses.
 *
 * Also asks for a few answers as a browser does and compares their `Content-Encoding`: public pages and
 * the built files are compressed (nuxt-extensions, `ltExtensions.htmlCompression`), and an answer that
 * belongs to a visitor is not, because the size of a compressed answer can reveal its content (BREACH).
 *
 * Lives in the repository root on purpose: `lt fullstack init` copies only `nuxt-base-template/`, and
 * a project's start page may weigh more than the template's.
 *
 * A build made with a local `.env` that names another environment than production contains bug.lt by
 * design. It is not weighed, and the output says so; CI has no `.env` and always weighs. A production
 * build that contains bug.lt fails. The compression is checked in every build.
 *
 * Exit code: 1 over a limit, with a wrong encoding or with bug.lt in a production build, 0 otherwise.
 */
import { spawn } from 'node:child_process';
import { existsSync, realpathSync } from 'node:fs';
import { createServer } from 'node:net';
import { fileURLToPath } from 'node:url';
import { runInNewContext } from 'node:vm';
import { gzipSync } from 'node:zlib';

/**
 * Upper limits in KB (gzip), about 10 % above what the template weighed on 2026-12-27. Over a limit,
 * first find what joined the start page. Raise the number only for something every project needs there.
 */
export const LIMITS_KB = Object.freeze({ css: 34, html: 11, js: 231 });

/** nuxt-extensions leaves a page below this size alone, so a smaller answer says nothing about the rules. */
const MIN_COMPRESSED_BYTES = 1024;

const ENTRY = fileURLToPath(new URL('../nuxt-base-template/.output/server/index.mjs', import.meta.url));
const BOOT_TIMEOUT_MS = 60_000;

/** The same-origin JavaScript and CSS files the HTML loads at once. `prefetch` comes later and does not count. */
export function startFiles(html) {
  const files = { css: new Set(), js: new Set() };
  for (const [tag] of html.matchAll(/<(?:link|script)\b[^>]*>/g)) {
    const rel = /\brel="([^"]*)"/.exec(tag)?.[1];
    const url = /\b(?:href|src)="(\/(?!\/)[^"]*)"/.exec(tag)?.[1];
    if (!url) continue;
    if (rel === 'stylesheet') files.css.add(url);
    else if (rel === 'modulepreload' || tag.startsWith('<script')) files.js.add(url);
  }
  return { css: [...files.css], js: [...files.js] };
}

/**
 * The public runtime config a page carries. Nuxt writes it as code, not as JSON, and replaces a value
 * that occurs twice by a variable (`appEnv:h`), so it is run rather than searched.
 */
export function publicConfig(html) {
  const code = [...html.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/g)].map((match) => match[1]).find((source) => source.includes('window.__NUXT__='));
  if (!code) throw new Error('found no runtime config in the HTML of /');
  const window = {};
  runInNewContext(code, { window });
  return window.__NUXT__.config.public;
}

/** Whether bug.lt is in this build, and whether it may be. */
export function bugReporter({ appEnv, bugLt }) {
  if (!bugLt) return 'absent';
  return appEnv && appEnv !== 'production' ? 'allowed' : 'forbidden';
}

/** One message per limit the page exceeds. */
export function overLimit(weightKb, limits = LIMITS_KB) {
  return Object.entries(limits)
    .filter(([kind, limit]) => weightKb[kind] > limit)
    .map(([kind, limit]) => `${kind.toUpperCase()} weighs ${weightKb[kind].toFixed(1)} KB (gzip), the limit is ${limit} KB`);
}

/** Answers to compare: `encoding` is the expected `Content-Encoding`, `undefined` for full size. */
export function deliveries(files) {
  const accept = { 'accept-encoding': 'br, gzip' };
  // What a signed-in browser sends. The app reads the user from it, so /app answers with its page.
  const state = { user: { email: 'admin@example.com', id: '000000000000000000000000', role: 'admin', roles: ['admin'] } };
  const signedIn = { ...accept, cookie: `lt-auth-state=${encodeURIComponent(JSON.stringify(state))}` };
  return [
    { encoding: 'br', headers: accept, path: '/' },
    { encoding: 'gzip', headers: { 'accept-encoding': 'gzip' }, path: '/' },
    ...[files.css[0], files.js[0]].map((path) => ({ encoding: 'br', headers: accept, path })),
    { encoding: undefined, headers: signedIn, path: '/' },
    { encoding: undefined, headers: accept, path: '/?token=secret' },
    { encoding: undefined, headers: accept, path: '/auth/login' },
    { encoding: undefined, headers: signedIn, path: '/app' },
    { encoding: undefined, headers: signedIn, path: '/app/admin' },
  ];
}

/** What is wrong with an answer, `undefined` when it went out as expected. */
export function deliveryProblem({ encoding, headers, path }, answer) {
  const name = headers.cookie ? `${path} (signed in)` : path;
  if (answer.status !== 200) return `${name} answered HTTP ${answer.status}, so its compression cannot be judged`;
  if (answer.bytes < MIN_COMPRESSED_BYTES) return `${name} has only ${answer.bytes} bytes, so its compression cannot be judged`;
  if (answer.encoding === encoding) return undefined;
  if (encoding) return `${name} is ${answer.encoding ? `compressed with ${answer.encoding}` : 'not compressed'}, expected ${encoding}`;
  return `${name} is compressed with ${answer.encoding}, although it belongs to a visitor (BREACH)`;
}

function freePort() {
  return new Promise((done, fail) => {
    const probe = createServer().once('error', fail);
    probe.listen(0, '127.0.0.1', () => {
      const { port } = probe.address();
      probe.close(() => done(port));
    });
  });
}

async function fetchBody(url) {
  const answer = await fetch(url, { signal: AbortSignal.timeout(30_000) });
  const body = Buffer.from(await answer.arrayBuffer());
  if (!answer.ok) throw new Error(`${url} answered HTTP ${answer.status}`);
  return body;
}

async function deliver(origin, { headers, path }) {
  const answer = await fetch(origin + path, { headers, redirect: 'manual', signal: AbortSignal.timeout(30_000) });
  const bytes = (await answer.arrayBuffer()).byteLength;
  return { bytes, encoding: answer.headers.get('content-encoding') ?? undefined, status: answer.status };
}

async function waitForServer(origin, server) {
  const deadline = Date.now() + BOOT_TIMEOUT_MS;
  while (Date.now() < deadline) {
    if (server.exitCode !== null) throw new Error(`the server exited with code ${server.exitCode}`);
    try {
      // robots.txt needs no API and no render.
      await fetch(`${origin}/robots.txt`, { signal: AbortSignal.timeout(2_000) });
      return;
    } catch {
      await new Promise((done) => setTimeout(done, 100));
    }
  }
  throw new Error(`the server did not answer within ${BOOT_TIMEOUT_MS / 1000} s`);
}

export async function main() {
  if (!existsSync(ENTRY)) throw new Error('no build in nuxt-base-template/.output, run the check of the template first');
  const port = await freePort();
  // Nothing listens there: the built server reads no `.env`, and a refused request fails fast.
  const api = `http://127.0.0.1:${await freePort()}`;
  const origin = `http://127.0.0.1:${port}`;
  const env = { ...process.env, HOST: '127.0.0.1', NITRO_HOST: '127.0.0.1', NITRO_PORT: String(port), NODE_ENV: 'production', NUXT_API_URL: api, NUXT_PUBLIC_API_URL: api };
  // The environment the build was made for decides, not one the shell exports for the server.
  delete env.NUXT_PUBLIC_APP_ENV;
  const server = spawn(process.execPath, [ENTRY], { env, stdio: 'ignore' });
  try {
    await waitForServer(origin, server);
    const page = await fetchBody(`${origin}/`);
    const html = page.toString('utf8');
    const reporter = bugReporter(publicConfig(html));
    if (reporter === 'forbidden') throw new Error('bug.lt is in a production build, see `bug.enabled` in nuxt-base-template/nuxt.config.ts');
    const files = startFiles(html);
    // An empty list means the HTML changed its shape, not that the page weighs nothing.
    if (files.js.length === 0 || files.css.length === 0) throw new Error('found no JavaScript or no CSS in the HTML of /');
    const expected = deliveries(files);
    const wrong = [];
    for (const delivery of expected) {
      const problem = deliveryProblem(delivery, await deliver(origin, delivery));
      if (problem) wrong.push(problem);
    }
    for (const problem of wrong) console.error(`compression: ${problem}`);
    if (wrong.length === 0) console.info(`compression: ${expected.length} answers as expected, public ones compressed, a visitor's own at full size`);
    if (reporter === 'allowed') {
      console.info('page weight: NOT weighed. This build contains bug.lt (NUXT_PUBLIC_APP_ENV is not production, see nuxt-base-template/.env).');
      return wrong.length === 0 ? 0 : 1;
    }
    const weigh = async (urls) => {
      const bodies = await Promise.all(urls.map((url) => fetchBody(origin + url)));
      return bodies.reduce((sum, body) => sum + gzipSync(body).length, 0) / 1024;
    };
    const weightKb = { css: await weigh(files.css), html: gzipSync(page).length / 1024, js: await weigh(files.js) };
    const summary = Object.entries(weightKb).map(([kind, kb]) => `${kind.toUpperCase()} ${kb.toFixed(1)}/${LIMITS_KB[kind]} KB`);
    console.info(`page weight of / (gzip): ${summary.join(', ')}`);
    const heavy = overLimit(weightKb);
    for (const problem of heavy) console.error(`page weight: ${problem}`);
    return heavy.length === 0 && wrong.length === 0 ? 0 : 1;
  } finally {
    server.kill('SIGKILL');
  }
}

if (process.argv[1] && realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    process.exitCode = await main();
  } catch (error) {
    console.error(`page weight: ${error.message}`);
    process.exitCode = 1;
  }
}
