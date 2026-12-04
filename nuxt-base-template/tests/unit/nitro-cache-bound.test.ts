// @vitest-environment node
/**
 * The app server's cache has an upper bound.
 *
 * @nuxt/icon serves `/_nuxt_icon/<collection>.json?icons=…` publicly and caches every answer with
 * `defineCachedEventHandler` (swr, a week), keyed by the `icons` list in the URL. A production build mounts
 * nothing under Nitro's `cache` storage, so the answers land in unstorage's in-memory store, which never evicts:
 * every new combination of icon names stays in the heap. Measured 2026-12-01 on a production build of this
 * template, 18,000 requests with 150 real lucide names each (42 KB answers): without a bound the server grew
 * from 89 to 719 MB and kept growing; with the bound below it stayed between 282 and 320 MB. Anybody can send
 * such requests, signed in or not, until the process runs out of memory.
 *
 * `nitro.storage.cache` in nuxt.config.ts puts an LRU store there, bounded by entries and by bytes. The driver
 * comes with unstorage (its `lru-cache` dependency), so it needs no package of its own. `nuxt dev` mounts its own
 * file cache over it. Read as text, like the other config contracts, and then run through the unstorage copy the
 * production server bundles (the one nitropack resolves).
 */
import { readFileSync, realpathSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

interface Storage {
  getItem(key: string): Promise<unknown>;
  getKeys(): Promise<string[]>;
  setItem(key: string, value: string): Promise<void>;
}

type DriverFactory = (options: { max: number; maxSize: number }) => unknown;

const ROOT = join(import.meta.dirname, '..', '..');
const config = readFileSync(join(ROOT, 'nuxt.config.ts'), 'utf8').replace(/^\s*\/\/.*$/gm, '');

/** The cache options in `nitro.storage`, or null without an LRU cache there. */
function cacheOptions(): null | { max: number; maxSize: number } {
  const match = /storage:\s*\{\s*cache:\s*\{\s*driver:\s*'lru-cache',\s*max:\s*([\d_]+),\s*maxSize:\s*([\d_\s*]+?),?\s*\}/.exec(config);
  if (!match?.[1] || !match[2]) {
    return null;
  }
  const maxSize = match[2]
    .split('*')
    .map((factor) => Number(factor.replace(/[_\s]/g, '')))
    .reduce((product, factor) => product * factor, 1);
  return { max: Number(match[1].replace(/_/g, '')), maxSize };
}

/** unstorage as the production server bundles it: the copy nitropack resolves. */
const nitroRequire = createRequire(createRequire(realpathSync(join(ROOT, 'node_modules/nuxt/package.json'))).resolve('nitropack/package.json'));
const { createStorage } = nitroRequire('unstorage') as { createStorage: (options: { driver: unknown }) => Storage };
const lruCacheDriver = nitroRequire('unstorage/drivers/lru-cache') as DriverFactory | { default: DriverFactory };
const driverFactory: DriverFactory = typeof lruCacheDriver === 'function' ? lruCacheDriver : lruCacheDriver.default;

describe('the server cache (public icon endpoint)', () => {
  it('is an LRU store with a limit on entries and on bytes', () => {
    const options = cacheOptions();
    expect(options, 'nitro.storage.cache with the lru-cache driver, max and maxSize').not.toBeNull();
    expect(options!.max).toBeGreaterThan(0);
    expect(options!.maxSize).toBeGreaterThan(0);
    expect(options!.maxSize, 'at most 64 MiB of cached answers').toBeLessThanOrEqual(64 * 1024 * 1024);
  });

  it('keeps entries and bytes under the limit however many different answers come in', async () => {
    const options = cacheOptions()!;
    const storage = createStorage({ driver: driverFactory(options) });
    const answer = 'x'.repeat(100 * 1024);

    for (let i = 0; i < options.max + 200; i++) {
      await storage.setItem(`nitro:handlers:_:icon-${i}`, answer);
    }

    const keys = await storage.getKeys();
    expect(keys.length).toBeLessThanOrEqual(options.max);
    expect(keys.length * answer.length).toBeLessThanOrEqual(options.maxSize);
    // The newest answer is kept, the oldest went first.
    expect(await storage.getItem(`nitro:handlers:_:icon-${options.max + 199}`)).toBe(answer);
    expect(await storage.getItem('nitro:handlers:_:icon-0')).toBeNull();
  });
});
