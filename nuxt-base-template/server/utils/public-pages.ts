import { SITE_DESCRIPTION } from '../../app/utils/site';

/** A public page as the sitemap, `/llms.txt` and, through it, `/.well-known/ard.json` know it. */
export interface PublicPage {
  /** What a visitor finds there, one sentence (llms.txt). */
  description: string;
  path: string;
  title: string;
}

/**
 * The public, indexable pages. The sitemap (`sitemap.urls` in nuxt.config.ts) and `/llms.txt` list
 * exactly these, so a project adds its own public pages here and nowhere else.
 * `tests/unit/server/agent-files.test.ts` fails while a public page under `app/pages/` is missing.
 */
export const PUBLIC_PAGES: readonly PublicPage[] = [{ description: SITE_DESCRIPTION, path: '/', title: 'Startseite' }];
