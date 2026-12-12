import type { BrowserContext, Page, Request, Route } from '@playwright/test';

import type { Features } from './helpers/auth-backend';

import { expect, test } from '@nuxt/test-utils/playwright';
import { fillInput, generateTestUser, gotoAndWaitForHydration, waitForHydration, waitForURLAndHydration } from '@lenne.tech/nuxt-extensions/testing';

import { API_BASE, DEFAULT_FEATURES, parseFeatures, resetTestData, waitForVerificationToken } from './helpers/auth-backend';

/**
 * "Abmelden" while the page's JWT fetch is still on its way: the late JWT is not stored, and nobody is signed back in.
 *
 * nuxt-extensions 4.0.9 drops a get-session answer or a JWT that arrives after `signOut()` (`getLtSignOutEpoch()`,
 * unit-tested there in `test/sign-out-race.test.ts`); up to 4.0.8 such a late answer wrote the user or the JWT back.
 * ng-base-starter's counterpart of this spec is red on ng-base 22.1.5, where the late get-session answer is applied.
 *
 * This app does not reach that order through its own pages. Measured 2026-12-01 against nuxt-extensions 4.0.8:
 * - better-auth aborts its pending session fetch on sign-out: every held get-session ended with net::ERR_ABORTED, so
 *   a late session answer never reaches the page here;
 * - a JWT the API issued before the sign-out does reach the page afterwards, but it lands in the `useLtAuth()` of the
 *   default layout (`validateSession()` runs there), and "Abmelden" has taken the visitor to the login page, whose
 *   layout is `slim`. That instance's cookie watcher is gone, so nothing is written.
 *
 * So this spec passes against 4.0.8 too. It holds what the visitor sees, whatever the library version and however the
 * layouts change: the late JWT reaches the page, and the auth-state cookie, the JWT cookie and the server's guest guard
 * all stay signed out.
 */

const JWT_FETCH = '**/iam/token**';

/** The value of the app's JWT cookie (`<prefix>-jwt-token`), or null without one. */
async function jwtCookie(context: BrowserContext): Promise<null | string> {
  const token = (await context.cookies()).find((cookie) => cookie.name.endsWith('-jwt-token'));
  return token?.value ? decodeURIComponent(token.value) : null;
}

/** The user in the app's auth-state cookie (`<prefix>-auth-state`), or null without one. */
async function authStateUser(context: BrowserContext): Promise<null | { email?: string }> {
  const state = (await context.cookies()).find((cookie) => cookie.name.endsWith('-auth-state'));
  if (!state) {
    return null;
  }
  try {
    return (JSON.parse(decodeURIComponent(state.value)) as { user?: { email?: string } | null }).user ?? null;
  } catch {
    return null;
  }
}

async function loginWithEmail(page: Page, email: string, password: string): Promise<void> {
  await gotoAndWaitForHydration(page, '/auth/login');
  await page.locator('input[name="email"]').waitFor({ state: 'visible', timeout: 10000 });
  await fillInput(page, 'input[name="email"]', email);
  await fillInput(page, 'input[name="password"]', password);
  await page.getByRole('button', { name: 'Anmelden', exact: true }).click();
  await waitForURLAndHydration(page, /\/app/, { timeout: 15000 });
}

/** Register through the UI and end signed in on /app, whatever the backend scenario. */
async function registerUser(page: Page, user: { email: string; name: string; password: string }, features: Features): Promise<void> {
  await gotoAndWaitForHydration(page, '/auth/register');
  await page.locator('input[name="name"]').waitFor({ state: 'visible', timeout: 10000 });
  await fillInput(page, 'input[name="name"]', user.name);
  await fillInput(page, 'input[name="email"]', user.email);
  await fillInput(page, 'input[name="password"]', user.password);
  await fillInput(page, 'input[name="confirmPassword"]', user.password);
  if (features.signUpChecks) {
    await page.getByRole('checkbox', { name: /akzeptiere die AGB/i }).check();
  }
  await page.getByRole('button', { name: 'Konto erstellen' }).click();

  if (features.emailVerification) {
    await waitForURLAndHydration(page, /\/auth\/verify-email/, { timeout: 15000 });
    const token = await waitForVerificationToken(user.email);
    expect(token, 'Verification token not found in server logs').not.toBeNull();
    await gotoAndWaitForHydration(page, `/auth/verify-email?token=${token}`);
    await expect(page.getByRole('heading', { name: 'E-Mail bestätigt' })).toBeVisible({ timeout: 15000 });
    await loginWithEmail(page, user.email, user.password);
  } else {
    await page.getByRole('button', { name: 'Später einrichten' }).click();
    await waitForURLAndHydration(page, /\/app/, { timeout: 15000 });
  }
}

let features: Features = { ...DEFAULT_FEATURES };

test.beforeAll(async ({ request }) => {
  features = parseFeatures(await (await request.get(`${API_BASE}/iam/features`)).json());
});

test.describe('Abmelden during a session check', () => {
  const user = generateTestUser('sign-out-race');

  test.afterAll(async () => {
    await resetTestData(user.email);
  });

  test('a JWT the API issued before the sign-out is not stored after it', async ({ context, page }) => {
    // JWT mode only: without the JWT plugin (`/iam/features` reports `jwt: false` or nothing) the API issues no JWT,
    // so there is no late token to race against. Measured 2026-12-09 against a JWT-less API: the hold sees no token.
    test.skip(!features.jwt, 'The API issues no JWT (/iam/features reports jwt: false)');
    await resetTestData(user.email);
    await registerUser(page, user, features);

    // Hold every JWT fetch the next page load starts: fetched from the API at once, while the session lives, and handed
    // to the page only on release. The session check itself passes: the JWT is fetched only after validateSession() has
    // its answer, and a held get-session never reaches the page late anyway, because better-auth aborts its pending
    // session fetch on sign-out (measured: net::ERR_ABORTED on every held check).
    let release!: () => void;
    const released = new Promise<void>((resolve) => (release = resolve));
    const held = new Set<Request>();
    // Held fetches the API answered with a JWT. One of them may belong to the document before `page.goto`: nuxt-extensions
    // 4.1.0 asks `/iam/features` before `/iam/token`, so the sign-in page's JWT fetch can start after the hold is in
    // place, and the navigation aborts it. Only a fetch that is still open belongs to the page the test signs out from.
    const tokenAnswered = new Set<Request>();
    const finished = new Set<Request>();
    const ended = new Set<Request>();
    page.on('requestfinished', (request) => {
      finished.add(request);
      ended.add(request);
    });
    page.on('requestfailed', (request) => ended.add(request));
    let signingOut = false;
    const hold = async (route: Route): Promise<void> => {
      if (signingOut) {
        await route.continue();
        return;
      }
      held.add(route.request());
      const response = await route.fetch();
      const body = await response.text();
      if (/"token":"[^"]+"/.test(body)) {
        tokenAnswered.add(route.request());
      }
      await released;
      // The page may have aborted the request meanwhile; then there is nothing to deliver.
      await route.fulfill({ body, response }).catch(() => undefined);
    };
    await page.route(JWT_FETCH, hold);

    await page.goto('/app');
    await waitForHydration(page);
    await expect
      .poll(() => [...tokenAnswered].some((request) => !ended.has(request)), { message: 'the API issues a JWT to a held fetch of this page while the session lives' })
      .toBe(true);

    signingOut = true;
    await page.getByLabel('Abmelden', { exact: true }).first().click();
    await page.waitForURL(/\/auth\/login/, { timeout: 10_000 });
    await waitForHydration(page);
    expect(await authStateUser(context), 'signed out: no user in the auth-state cookie').toBeNull();
    expect(await jwtCookie(context), 'signed out: no JWT cookie').toBeNull();

    // Hand the old answers to the page and let the app read them: each held request ends with `requestfinished` (or
    // `requestfailed` when the page had aborted it), and one task later the app has applied the answer or dropped it.
    release();
    await expect.poll(() => [...held].every((request) => ended.has(request)), { message: 'every held JWT fetch has ended', timeout: 10_000 }).toBe(true);
    expect(
      [...held].some((request) => finished.has(request)),
      'at least one held JWT fetch delivered its late answer to the page',
    ).toBe(true);
    await page.evaluate(() => new Promise((resolve) => setTimeout(resolve, 250)));

    expect(await authStateUser(context), 'a late session check must not put the user back into the auth-state cookie').toBeNull();
    expect(await jwtCookie(context), 'a late JWT must not be stored for the session that ended').toBeNull();
    await gotoAndWaitForHydration(page, '/auth/login');
    expect(new URL(page.url()).pathname, 'the server must not take the visitor for signed in').toBe('/auth/login');
    await expect(page.locator('input[name="email"]')).toBeVisible();
  });
});
