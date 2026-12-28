/**
 * `/llms.txt` and `/.well-known/ard.json`, the two files AI assistants read, and the list of public
 * pages they share with the sitemap (`PUBLIC_PAGES`).
 *
 * What goes wrong here goes wrong silently: a stage that offers its test data to assistants, links
 * to `undefined/…`, or a public page that is in one file and missing in the others. So the pure half
 * is tested, both routes run with their real wiring, and the list is held against `app/pages/`.
 */
import { readdirSync, readFileSync } from 'node:fs';
import { join, relative, sep } from 'node:path';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { SITE_DESCRIPTION, SITE_NAME } from '../../../app/utils/site';
import { agentFilesOrigin, buildArdManifest, buildLlmsTxt } from '../../../server/utils/agent-files';
import { PUBLIC_PAGES } from '../../../server/utils/public-pages';

const ROOT = join(import.meta.dirname, '..', '..', '..');
const PAGES = join(ROOT, 'app', 'pages');
const config = readFileSync(join(ROOT, 'nuxt.config.ts'), 'utf8').replace(/^\s*\/\/.*$/gm, '');
const LIVE = { appEnv: 'production', siteIndexable: true, siteUrl: 'https://example.com/path' };

/** Whether `routeRules` marks a path `robots: false`, by its own rule (`/thanks`) or an area's (`/app/**`). */
function noindexRules(source: string): (path: string) => boolean {
  const rules = [...source.matchAll(/'(\/[^'*]*?)(\/\*\*)?':\s*\{(?:[^{}]|\{[^{}]*\})*?robots:\s*false/g)].map((match) => ({ area: Boolean(match[2]), path: match[1] ?? '' }));
  return (path) => rules.some((rule) => path === rule.path || (rule.area && path.startsWith(`${rule.path}/`)));
}

/** The address of a page file; a route group (`(marketing)/`) is not part of it. */
function routeOf(file: string): string {
  const path = file
    .replace(/\.vue$/, '')
    .split('/')
    .filter((segment) => !/^\(.*\)$/.test(segment))
    .join('/');
  return `/${path.replace(/(^|\/)index$/, '')}`;
}

describe('agentFilesOrigin: where the files exist', () => {
  it('answers with the origin of the site URL in production', () => {
    expect(agentFilesOrigin(LIVE)).toBe('https://example.com');
    expect(agentFilesOrigin({ ...LIVE, appEnv: undefined })).toBe('https://example.com');
  });

  it.each([
    ['a stage', { appEnv: 'test' }],
    ['a stage that opted into the index', { appEnv: 'develop', siteIndexable: true }],
    ['a production site taken out of the index', { siteIndexable: false }],
    ['no site URL', { siteUrl: '' }],
    ['an undeclared site URL', { siteUrl: undefined }],
    ['an invalid site URL', { siteUrl: 'keine-url' }],
    ['a site URL without a host', { siteUrl: 'mailto:info@example.com' }],
  ])('is empty for %s', (_case, change) => {
    expect(agentFilesOrigin({ ...LIVE, ...change })).toBe('');
  });
});

describe('the contents', () => {
  it('llms.txt names the site and links every public page absolutely', () => {
    const text = buildLlmsTxt('https://example.com');
    expect(text.startsWith(`# ${SITE_NAME}\n\n> ${SITE_DESCRIPTION}\n`)).toBe(true);
    for (const page of PUBLIC_PAGES) {
      expect(text).toContain(`- [${page.title}](https://example.com${page.path}): ${page.description}\n`);
    }
  });

  it('ard.json points to llms.txt, as the plain text it is', () => {
    expect(buildArdManifest('https://example.com')).toMatchObject({
      entries: [{ description: SITE_DESCRIPTION, displayName: SITE_NAME, identifier: 'urn:air:example.com:overview', type: 'text/plain', url: 'https://example.com/llms.txt' }],
      specVersion: '1.0',
    });
  });
});

describe('the routes', () => {
  afterEach(() => vi.unstubAllGlobals());

  /** Runs a route with Nitro's auto-imports as globals; answers status, content type and body. */
  async function answer(route: 'ard' | 'llms', stage: { appEnv?: string; indexable?: boolean; siteUrl?: string }): Promise<{ body: unknown; status: number; type: string }> {
    const result = { body: undefined as unknown, status: 200, type: '' };
    vi.stubGlobal('defineEventHandler', (handler: unknown) => handler);
    vi.stubGlobal('useRuntimeConfig', () => ({ public: { appEnv: stage.appEnv, siteUrl: stage.siteUrl } }));
    vi.stubGlobal('getSiteIndexable', () => stage.indexable ?? true);
    vi.stubGlobal('setResponseStatus', (_event: unknown, status: number) => (result.status = status));
    vi.stubGlobal('setResponseHeader', (_event: unknown, _name: string, value: string) => (result.type = value));
    vi.stubGlobal('agentFilesOrigin', agentFilesOrigin);
    vi.stubGlobal('buildArdManifest', buildArdManifest);
    vi.stubGlobal('buildLlmsTxt', buildLlmsTxt);
    const { default: handler } = route === 'llms' ? await import('../../../server/routes/llms.txt') : await import('../../../server/routes/.well-known/ard.json');
    result.body = await (handler as unknown as (event: unknown) => unknown)({});
    return result;
  }

  it('serve both files in production', async () => {
    const stage = { appEnv: 'production', siteUrl: 'https://example.com' };
    expect(await answer('llms', stage)).toEqual({ body: buildLlmsTxt('https://example.com'), status: 200, type: 'text/plain; charset=utf-8' });
    expect(await answer('ard', stage)).toEqual({ body: buildArdManifest('https://example.com'), status: 200, type: 'application/json; charset=utf-8' });
  });

  it.each([
    ['on a stage', { appEnv: 'develop', siteUrl: 'https://dev.example.com' }],
    ['on a site taken out of the index', { appEnv: 'production', indexable: false, siteUrl: 'https://example.com' }],
    ['without a site URL', { appEnv: 'production', siteUrl: '' }],
  ])('answer 404 %s', async (_case, stage) => {
    expect(await answer('llms', stage)).toMatchObject({ body: 'Not Found', status: 404 });
    expect(await answer('ard', stage)).toMatchObject({ body: { error: 'Not Found' }, status: 404 });
  });
});

describe('PUBLIC_PAGES, the one list', () => {
  /** Route prefixes the config marks `robots: false`: `/auth` from `'/auth/**': { robots: false }`. */
  const isPrivate = noindexRules(config);

  /** Routes of the page files; `relative` answers with backslashes on Windows. */
  const routes = readdirSync(PAGES, { recursive: true, withFileTypes: true })
    .filter((entry) => entry.isFile() && entry.name.endsWith('.vue'))
    .map((entry) => routeOf(relative(PAGES, join(entry.parentPath, entry.name)).split(sep).join('/')));

  it('reads the rules and page folders a project may add', () => {
    const rules = noindexRules(`'/thanks': { robots: false }, '/portal/**': { headers: { 'x-a': 'b' }, robots: false }, '/open': { headers: { 'x-a': 'b' } }, '/': { swr: 60 }`);
    expect(['/thanks', '/portal', '/portal/a'].map(rules)).toEqual([true, true, true]);
    expect(['/', '/open', '/thanks/a', '/portals'].map(rules)).toEqual([false, false, false, false]);
    expect(['index.vue', 'blog/index.vue', '(marketing)/prices.vue', '(marketing)/index.vue'].map(routeOf)).toEqual(['/', '/blog', '/prices', '/']);
  });

  it('names every public page under app/pages/', () => {
    // A route with a parameter (`/blog/[slug]`) has no fixed address: its pages reach the sitemap through `sitemap.sources`.
    const publicRoutes = routes.filter((route) => !route.includes('[') && !isPrivate(route));
    expect(publicRoutes).toContain('/');
    const listed = PUBLIC_PAGES.map((page) => page.path);
    expect(
      publicRoutes.filter((route) => !listed.includes(route)),
      'add these pages to PUBLIC_PAGES in server/utils/public-pages.ts, or give them `robots: false` in routeRules',
    ).toEqual([]);
  });

  it('names no private page, and says something about each one', () => {
    expect(['/app', '/auth'].map(isPrivate)).toEqual([true, true]);
    for (const page of PUBLIC_PAGES) {
      expect(isPrivate(page.path), `${page.path} is noindex`).toBe(false);
      expect(page.path).toMatch(/^\//);
      expect(page.title.trim()).not.toBe('');
      expect(page.description.trim()).not.toBe('');
    }
  });

  it('is where the sitemap takes its pages from', () => {
    const sitemap = /^ {2}sitemap: \{[\s\S]*?^ {2}\},/m.exec(config)?.[0] ?? '';
    expect(sitemap).toMatch(/excludeAppSources: \['nuxt:pages'\]/);
    expect(sitemap).toMatch(/urls: PUBLIC_PAGES\.map\(/);
  });
});
