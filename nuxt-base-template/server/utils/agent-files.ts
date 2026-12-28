import { SITE_DESCRIPTION, SITE_NAME } from '../../app/utils/site';
import { PUBLIC_PAGES } from './public-pages';
import { isProductionAppEnv } from './site-indexing';

/**
 * The two files AI assistants read: `/llms.txt` (https://llmstxt.org, an overview with links) and
 * `/.well-known/ard.json` (the catalog that names it). Counterpart of ng-base-starter's
 * `src/server/seo-routes.ts`; the routes are in `server/routes/`.
 *
 * Built per request, because the site URL reaches the container only at runtime. This is not
 * nuxt-ai-ready (`aiReady: false` in nuxt.config.ts), which does more than serve files.
 */

/**
 * The origin both files link to; empty where they must not exist: outside production, on a site
 * that is not indexable, and without a valid site URL. A stage that sets `NUXT_SITE_INDEXABLE`
 * still gets none: its content is not what an assistant should quote.
 */
export function agentFilesOrigin(options: { appEnv: unknown; siteIndexable: boolean; siteUrl: string | undefined }): string {
  if (!options.siteIndexable || !isProductionAppEnv(options.appEnv)) {
    return '';
  }
  const url = URL.parse(options.siteUrl ?? '');
  return url && /^https?:$/.test(url.protocol) ? url.origin : '';
}

/** The `/llms.txt` body: name, description and the public pages. */
export function buildLlmsTxt(origin: string): string {
  const links = PUBLIC_PAGES.map((page) => `- [${page.title}](${origin}${page.path}): ${page.description}`);
  return [`# ${SITE_NAME}`, '', `> ${SITE_DESCRIPTION}`, '', '## Seiten', '', ...links, ''].join('\n');
}

/** The `/.well-known/ard.json` catalog. `text/plain` is what llms.txt is; Lighthouse's "Low" note on it is fine. */
export function buildArdManifest(origin: string) {
  return {
    entries: [
      {
        description: SITE_DESCRIPTION,
        displayName: SITE_NAME,
        identifier: `urn:air:${new URL(origin).hostname}:overview`,
        representativeQueries: [`Was ist ${SITE_NAME}?`, `Welche Seiten hat ${SITE_NAME}?`],
        type: 'text/plain',
        url: `${origin}/llms.txt`,
      },
    ],
    specVersion: '1.0',
  };
}
