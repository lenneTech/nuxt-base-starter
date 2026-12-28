/**
 * The project's name and repository link. The name is the default browser title and the site name
 * ("<page> | <site>", `site.name` in nuxt.config.ts), which the header uses for its home link. The
 * repository link is behind the GitHub buttons in header, footer and start page. Change them here
 * for a project.
 *
 * `lt fullstack init` and `lt frontend nuxt` rewrite `SITE_NAME` (project name) and `SITE_REPO_URL`
 * (`null`) in place, so both stay single-line literals of exactly this form
 * (`tests/unit/site-contract.test.ts`).
 */
export const SITE_NAME = 'Nuxt Base Starter';

/** The project's source repository; `null` hides every GitHub link. */
export const SITE_REPO_URL: null | string = 'https://github.com/lenneTech/nuxt-base-starter';

/**
 * What the site is, one sentence: the description of every page without its own (`site.description`
 * in nuxt.config.ts), and what `/llms.txt` and `/.well-known/ard.json` tell AI assistants. Replace it
 * per project.
 */
export const SITE_DESCRIPTION = 'Nuxt-4-Anwendung auf Basis des lenne.Tech-Stacks.';
