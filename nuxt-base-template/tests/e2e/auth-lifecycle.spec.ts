/**
 * Auth E2E — prerequisites, the five backend configuration scenarios and how to run them all:
 * see `docs/e2e-auth.md`. The suite detects the live configuration via GET /iam/features and
 * skips whatever does not apply.
 */

import { expect, test } from '@nuxt/test-utils/playwright';
import type { APIRequestContext, BrowserContext, CDPSession, Page } from '@playwright/test';
import {
  extractTOTPSecret,
  fillInput,
  generateTestUser,
  generateTOTP,
  gotoAndWaitForHydration,
  waitForHydration,
  waitForURLAndHydration,
} from '@lenne.tech/nuxt-extensions/testing';

import {
  API_BASE,
  DEFAULT_FEATURES,
  FRONTEND_BASE,
  parseFeatures,
  resetTestData,
  totpEnableButtonName,
  waitForPasswordResetToken,
  waitForVerificationToken,
  type Features,
} from './helpers/auth-backend';
import { runLog } from './helpers/run-log';

// =============================================================================
// UI Helpers
// =============================================================================

async function loginWithEmail(page: Page, email: string, password: string): Promise<void> {
  await gotoAndWaitForHydration(page, '/auth/login');
  await page.locator('input[name="email"]').waitFor({ state: 'visible', timeout: 10000 });
  await fillInput(page, 'input[name="email"]', email);
  await fillInput(page, 'input[name="password"]', password);
  await page.getByRole('button', { name: 'Anmelden', exact: true }).click();
}

async function loginWith2FA(page: Page, email: string, password: string, totpSecret: string): Promise<void> {
  await loginWithEmail(page, email, password);
  await waitForURLAndHydration(page, /\/auth\/2fa/, { timeout: 10000 });

  const totpCode = generateTOTP(totpSecret);
  await page.locator('input').fill(totpCode);
  await page.getByRole('button', { name: /verifizieren|bestätigen/i }).click();
  await waitForURLAndHydration(page, /\/app/, { timeout: 15000 });
}

async function logout(page: Page): Promise<void> {
  const logoutButton = page.getByLabel('Abmelden', { exact: true });
  await logoutButton.waitFor({ state: 'visible', timeout: 5000 });
  await logoutButton.click();
  await page.waitForURL(/\/auth\/login/, { timeout: 5000 });
  await waitForHydration(page);
}

async function setupVirtualAuthenticator(context: BrowserContext, page: Page) {
  const cdpSession = await context.newCDPSession(page);
  await cdpSession.send('WebAuthn.enable');
  const { authenticatorId } = await cdpSession.send('WebAuthn.addVirtualAuthenticator', {
    options: {
      protocol: 'ctap2',
      transport: 'internal',
      hasResidentKey: true,
      hasUserVerification: true,
      isUserVerified: true,
    },
  });
  return { cdpSession, authenticatorId };
}

async function cleanupAuthenticator(cdpSession: CDPSession, authenticatorId: string): Promise<void> {
  try {
    await cdpSession.send('WebAuthn.removeVirtualAuthenticator', { authenticatorId });
    await cdpSession.send('WebAuthn.disable');
  } catch {
    // Ignore cleanup errors
  }
}

/**
 * The auth mode this run expects, from `E2E_EXPECT_AUTH_MODE` (`cookie` or `jwt`).
 *
 * `GET /iam/features` cannot tell: its `jwt` reports the JWT plugin, which nest-server 12.16.0 and
 * later switch on in the JWT mode and leave off in the cookie mode unless `betterAuth.jwt: true` opts
 * in (before 12.16.0 it was on in both). Neither can the app's `lt-auth-state`: with JWTs switched on,
 * `switchToJwtMode()` sets its `authMode` to `jwt` in the cookie mode too, as soon as `/iam/token`
 * hands out a JWT. The mode is the top-level `cookies` of
 * the nest-server config (`NSC__COOKIES=false` for the JWT mode), and the one sign it leaves in the
 * browser is the API's httpOnly session cookie: the password sign-in sets it in the cookie mode and
 * sets no cookie at all in the JWT mode (measured on nest-server 12.6.0). Unset, the run prints the
 * mode it saw and checks nothing.
 */
const EXPECTED_AUTH_MODE = ((): 'cookie' | 'jwt' | null => {
  const declared = process.env.E2E_EXPECT_AUTH_MODE?.trim().toLowerCase();
  if (!declared) return null;
  if (declared === 'cookie' || declared === 'jwt') return declared;
  throw new Error(`E2E_EXPECT_AUTH_MODE must be "cookie" or "jwt", got "${process.env.E2E_EXPECT_AUTH_MODE}"`);
})();

function getConfigScenarioName(features: Features): string {
  const mode = EXPECTED_AUTH_MODE ?? 'cookie';
  const assumed = EXPECTED_AUTH_MODE ? '' : ' (Modus angenommen)';
  // Scenario 5 (docs/e2e-auth.md): the cookie with JWTs switched on, the opt-in of nest-server 12.16.0 and later.
  if (mode === 'cookie' && features.jwt && features.emailVerification && features.signUpChecks) return `Szenario 5: Cookies mit JWT (Opt-in)${assumed}`;
  if (mode === 'cookie' && features.emailVerification && features.signUpChecks) return `Szenario 1: Zero Config (alles aktiviert, Cookies)${assumed}`;
  if (mode === 'cookie' && !features.emailVerification && !features.signUpChecks) return `Szenario 2: Cookies, ohne EmailVerification/SignUpChecks${assumed}`;
  if (mode === 'jwt' && features.emailVerification && features.signUpChecks) return 'Szenario 3: JWT, alles aktiviert';
  if (mode === 'jwt' && !features.emailVerification && !features.signUpChecks) return 'Szenario 4: JWT, ohne EmailVerification/SignUpChecks';
  return `Custom Config (mode=${mode}, emailVerification=${features.emailVerification}, signUpChecks=${features.signUpChecks})`;
}

/**
 * After a password sign-in: the mode the API signed in with, read from its httpOnly session cookie
 * (present in the cookie mode, absent in the JWT mode), checked against the declared one.
 */
async function expectAuthMode(page: Page): Promise<void> {
  const sessionCookie = (await page.context().cookies()).some((cookie) => cookie.name.endsWith('session_token'));
  const mode = sessionCookie ? 'cookie' : 'jwt';
  runLog(`  Auth mode after sign-in: ${mode} (API session cookie ${sessionCookie ? 'set' : 'not set'})`);
  if (EXPECTED_AUTH_MODE) {
    expect(mode, `E2E_EXPECT_AUTH_MODE=${EXPECTED_AUTH_MODE}, but the API signed in with the ${mode} mode`).toBe(EXPECTED_AUTH_MODE);
  }
}

/**
 * The session of the signed-in user, asked the way the app's own API requests ask.
 *
 * In the JWT mode only with the bearer the app holds in its token cookie (`lt-jwt-token` by default),
 * from Playwright's `request` fixture: a request context of its own, without the browser's cookies.
 * The Better-Auth routes the
 * API forwards (`two-factor/verify-totp`, `two-factor/disable`, …) set a session cookie in the JWT
 * mode too, and a request through the browser context (`page.request`, `context.request`) would be
 * answered through that cookie, so a dead JWT went unnoticed. Since nest-server 12.11.0 a JWT is
 * bound to its session, and switching 2FA on or off replaces the session: this is the check that
 * the app holds the JWT of the new one (nuxt-extensions 4.0.5 with nest-server 12.11.1; against
 * nest-server 12.11.0 the step after switching 2FA off fails here). The cookie mode asks with the
 * browser's session cookie, which is the transport there.
 */
async function expectSessionAsTheAppAsks(page: Page, request: APIRequestContext, email: string): Promise<void> {
  const cookies = await page.context().cookies();
  let response;
  if (EXPECTED_AUTH_MODE === 'jwt') {
    // The cookie name as nuxt-extensions' `getLtAuthCookieNames()` derives it: a configured
    // `ltExtensions.auth.cookieNames.token`, else `<NUXT_PUBLIC_COOKIE_PREFIX>-jwt-token`, else
    // `lt-jwt-token`. Read from the running app's public runtime config.
    const tokenCookieName = await page.evaluate(() => {
      type PublicConfig = { cookiePrefix?: unknown; ltExtensions?: { auth?: { cookieNames?: { token?: string } } } };
      const pub = (window as unknown as { __NUXT__?: { config?: { public?: PublicConfig } } }).__NUXT__?.config?.public;
      const configured = pub?.ltExtensions?.auth?.cookieNames?.token;
      if (configured && configured !== 'lt-jwt-token') return configured;
      const prefix = typeof pub?.cookiePrefix === 'string' ? pub.cookiePrefix.trim().replace(/[^A-Za-z0-9._-]/g, '') : '';
      return prefix ? `${prefix}-jwt-token` : 'lt-jwt-token';
    });
    // Read as the app reads it (`getLtJwtToken`): the sign-in stores the JWT as is,
    // `setLtJwtToken` (after 2FA) as a JSON string, both URL-encoded.
    const raw = decodeURIComponent(cookies.find((cookie) => cookie.name === tokenCookieName)?.value ?? '');
    const jwt = raw.startsWith('"') && raw.endsWith('"') ? (JSON.parse(raw) as string) : raw;
    expect(jwt, `the app holds no JWT in ${tokenCookieName}`).toMatch(/^eyJ[^.]*\.[^.]*\.[^.]*$/);
    response = await request.get(`${API_BASE}/iam/get-session`, { headers: { Authorization: `Bearer ${jwt}` } });
  } else {
    response = await page.context().request.get(`${API_BASE}/iam/get-session`);
  }
  const body = (await response.json().catch(() => null)) as { user?: { email?: string } } | null;
  expect(
    body?.user?.email,
    `GET /iam/get-session (${EXPECTED_AUTH_MODE === 'jwt' ? 'bearer only' : 'session cookie'}) answered ${response.status()} without the signed-in user`,
  ).toBe(email);
}

// =============================================================================
// Tests
// =============================================================================

let apiAvailable = false;
let features: Features | null = null;

test.beforeAll(async ({ request }) => {
  // Check API and Frontend availability
  let frontendAvailable = false;

  try {
    const apiResponse = await request.get(`${API_BASE}/`);
    apiAvailable = apiResponse.ok();
  } catch {
    apiAvailable = false;
  }

  try {
    const frontendResponse = await request.get(`${FRONTEND_BASE}/`);
    frontendAvailable = frontendResponse.ok();
  } catch {
    frontendAvailable = false;
  }

  if (!apiAvailable || !frontendAvailable) {
    console.error('');
    console.error('╔══════════════════════════════════════════════════════════════════╗');
    console.error('║  COMPREHENSIVE E2E TESTS REQUIRE RUNNING SERVERS                ║');
    console.error('╠══════════════════════════════════════════════════════════════════╣');
    console.error(`║  ${apiAvailable ? '✓' : '✗'} API Server (localhost:3000) - ${apiAvailable ? 'Running' : 'NOT RUNNING'}                   ║`);
    console.error(`║  ${frontendAvailable ? '✓' : '✗'} Frontend (localhost:3001) - ${frontendAvailable ? 'Running' : 'NOT RUNNING'}                    ║`);
    console.error('╠══════════════════════════════════════════════════════════════════╣');
    console.error('║  Start servers:                                                  ║');
    console.error('║  API: cd nest-server-starter && npm run start:local              ║');
    console.error('║  APP: cd nuxt-base-template && npm run dev                       ║');
    console.error('╚══════════════════════════════════════════════════════════════════╝');
    apiAvailable = false;
    return;
  }

  apiAvailable = true;

  // Fetch features to detect configuration
  try {
    const featuresResponse = await request.get(`${API_BASE}/iam/features`);
    expect(featuresResponse.ok(), `GET ${API_BASE}/iam/features failed with ${featuresResponse.status()}`).toBeTruthy();
    features = parseFeatures(await featuresResponse.json());
  } catch {
    console.error('Could not fetch /iam/features - assuming zero config (defaults)');
    features = { ...DEFAULT_FEATURES };
  }

  // Print configuration banner
  runLog('');
  runLog('╔══════════════════════════════════════════════════════════════════╗');
  runLog('║  BETTER-AUTH E2E TEST CONFIGURATION                             ║');
  runLog('╠══════════════════════════════════════════════════════════════════╣');
  runLog(`║  ${getConfigScenarioName(features).padEnd(62)}║`);
  runLog('╠══════════════════════════════════════════════════════════════════╣');
  runLog(`║  Auth Mode:           ${String(EXPECTED_AUTH_MODE ?? 'not declared').padEnd(40)}║`);
  runLog(`║  JWT Plugin:          ${String(features.jwt).padEnd(40)}║`);
  runLog(`║  Email Verification:  ${String(features.emailVerification).padEnd(40)}║`);
  runLog(`║  Sign-Up Checks:      ${String(features.signUpChecks).padEnd(40)}║`);
  runLog(`║  Two-Factor:          ${String(features.twoFactor).padEnd(40)}║`);
  runLog(`║  Passkey:             ${String(features.passkey).padEnd(40)}║`);
  runLog('╚══════════════════════════════════════════════════════════════════╝');
  runLog('');
});

// =============================================================================
// Comprehensive Better-Auth Flow
// =============================================================================

test.describe.serial('Comprehensive Better-Auth E2E Flow', () => {
  const testUser = generateTestUser('comprehensive');
  let totpSecret: string | null = null;

  // =========================================================================
  // Step 0: Full Reset
  // =========================================================================

  test('Step 0: Full Reset (Database + Browser)', async ({ page }) => {
    test.skip(!apiAvailable, 'Servers not running');

    // Reset database for this test user
    await resetTestData(testUser.email);

    // Clear browser state
    await page.context().clearCookies();

    runLog(`  Test user: ${testUser.email}`);
    runLog(`  Database reset complete`);
  });

  // =========================================================================
  // Step 1: Registration
  // =========================================================================

  test('Step 1: Register new user', async ({ page }) => {
    test.skip(!apiAvailable, 'Servers not running');

    await gotoAndWaitForHydration(page, '/auth/register');
    await page.locator('input[name="name"]').waitFor({ state: 'visible', timeout: 10000 });

    // Fill registration form
    await fillInput(page, 'input[name="name"]', testUser.name);
    await fillInput(page, 'input[name="email"]', testUser.email);
    await fillInput(page, 'input[name="password"]', testUser.password);
    await fillInput(page, 'input[name="confirmPassword"]', testUser.password);

    // Accept terms if signUpChecks is enabled
    if (features?.signUpChecks) {
      // NuxtUI UCheckbox renders both a button[role=checkbox] and a hidden input
      // Use the aria-label to target the visible checkbox button specifically
      const termsCheckbox = page.getByRole('checkbox', { name: /akzeptiere die AGB/i });
      await termsCheckbox.waitFor({ state: 'visible', timeout: 5000 });
      await termsCheckbox.check();
      runLog('  Terms checkbox checked (signUpChecks enabled)');
    }

    // Submit form
    await page.getByRole('button', { name: 'Konto erstellen' }).click();

    if (features?.emailVerification) {
      // Should redirect to verify-email page
      await waitForURLAndHydration(page, /\/auth\/verify-email/, { timeout: 15000 });
      await expect(page.getByText('E-Mail bestätigen')).toBeVisible({ timeout: 5000 });
      // Without SMTP a local API only logs the link, so a local app (`appEnv` local) says where it is;
      // every other stage shows nothing. The states are pinned in tests/unit/pages/auth-verify-email.test.ts.
      const appEnv = await page.evaluate(() => (window as unknown as { __NUXT__?: { config?: { public?: { appEnv?: string } } } }).__NUXT__?.config?.public?.appEnv);
      await expect(page.getByText('Lokal ohne SMTP')).toHaveCount(appEnv === 'local' ? 1 : 0);
      runLog(`  Redirected to email verification (emailVerification enabled, appEnv ${appEnv ?? 'unknown'})`);
    } else {
      // Should show passkey prompt, skip it
      const laterButton = page.getByRole('button', { name: 'Später einrichten' });
      await laterButton.waitFor({ state: 'visible', timeout: 10000 });
      await laterButton.click();

      await waitForURLAndHydration(page, /\/app/, { timeout: 15000 });
      runLog('  Registered and logged in (no email verification)');
    }

    runLog(`  Registered: ${testUser.email}`);
  });

  // =========================================================================
  // Step 2: Email Verification (conditional)
  // =========================================================================

  test('Step 2: Verify email address', async ({ page }) => {
    test.skip(!apiAvailable, 'Servers not running');
    test.skip(!features?.emailVerification, 'Email verification disabled in current config');

    // Fetch verification token from backend server logs
    // The nest-server logs: [EMAIL VERIFICATION] User: <email>, URL: ...?token=<jwt>
    const token = await waitForVerificationToken(testUser.email);
    expect(token, 'Verification token not found in server logs. Ensure backend logs to /tmp/nest-server.log or set NEST_SERVER_LOG').not.toBeNull();

    // Navigate to verify-email with token
    await gotoAndWaitForHydration(page, `/auth/verify-email?token=${token}`);

    // Wait for verification success (use heading to avoid ambiguity with toast notification)
    await expect(page.getByRole('heading', { name: 'E-Mail bestätigt' })).toBeVisible({ timeout: 15000 });
    runLog('  Email verified successfully');

    // Click "Jetzt anmelden" to go to login
    await page.getByRole('link', { name: 'Jetzt anmelden' }).click();
    await waitForURLAndHydration(page, /\/auth\/login/, { timeout: 10000 });
    runLog('  Redirected to login page');
  });

  // =========================================================================
  // Step 3: Passkey Activation + Login via Passkey
  // =========================================================================

  test('Step 3: Activate Passkey and login via Passkey', async ({ page, context }) => {
    test.skip(!apiAvailable, 'Servers not running');

    // Login with email/password first
    await loginWithEmail(page, testUser.email, testUser.password);

    // Handle passkey prompt after login (if coming from registration without email verification)
    // or direct to /app
    try {
      await waitForURLAndHydration(page, /\/app/, { timeout: 15000 });
    } catch {
      // May still be on passkey prompt
      const laterButton = page.getByRole('button', { name: 'Später einrichten' });
      if (await laterButton.isVisible()) {
        await laterButton.click();
        await waitForURLAndHydration(page, /\/app/, { timeout: 10000 });
      }
    }

    // Setup virtual authenticator
    const { cdpSession, authenticatorId } = await setupVirtualAuthenticator(context, page);

    try {
      // Navigate to security settings
      await gotoAndWaitForHydration(page, '/app/settings/security');

      // Add passkey
      await page.getByRole('button', { name: 'Passkey hinzufügen' }).click();
      await page.getByPlaceholder('Name für den Passkey').fill('E2E-Fingerprint');
      await page.getByRole('button', { name: 'Hinzufügen' }).click();

      // Verify passkey appears in list
      await expect(page.getByText('E2E-Fingerprint')).toBeVisible({ timeout: 15000 });
      runLog('  Passkey "E2E-Fingerprint" registered');

      // Logout
      await logout(page);
      runLog('  Logged out');

      // Login with passkey
      await gotoAndWaitForHydration(page, '/auth/login');
      await page.getByRole('button', { name: 'Mit Passkey anmelden' }).click();
      await waitForURLAndHydration(page, /\/app/, { timeout: 15000 });
      runLog('  Logged in via Passkey');

      // Logout for next test
      await logout(page);
    } finally {
      await cleanupAuthenticator(cdpSession, authenticatorId);
    }
  });

  // =========================================================================
  // Step 4: 2FA Activation
  // =========================================================================

  test('Step 4: Activate 2FA', async ({ page, request }) => {
    test.skip(!apiAvailable, 'Servers not running');

    // Login with email/password
    await loginWithEmail(page, testUser.email, testUser.password);
    await waitForURLAndHydration(page, /\/app/, { timeout: 15000 });

    // Navigate to security settings
    await gotoAndWaitForHydration(page, '/app/settings/security');

    // Wait for 2FA section
    const enableButton = page.getByRole('button', { name: totpEnableButtonName(features) });
    await enableButton.waitFor({ state: 'visible', timeout: 10000 });

    // Submit the empty field with Enter first, so the form shows its error the way a hurried user meets it
    const passwordInput = page.locator('input[type="password"]');
    await passwordInput.click();
    await page.keyboard.press('Enter');
    await expect(page.getByText('Passwort ist erforderlich')).toBeVisible({ timeout: 10000 });
    await page.keyboard.type(testUser.password, { delay: 5 });

    // Intercept the 2FA enable response to extract TOTP URI
    const responsePromise = page.waitForResponse((resp) => resp.url().includes('/two-factor/enable') && resp.status() === 200, { timeout: 10000 });

    // ONE click has to start the setup. With validation on blur, the blur of this mousedown removed the error line,
    // the button moved up before mouseup, and the click landed beside it (app/app.vue, `validateOn`).
    await enableButton.click();

    // Extract TOTP secret from API response
    const response = await responsePromise;
    const responseBody = await response.json();
    const totpUri = responseBody.totpURI || responseBody.data?.totpURI;
    expect(totpUri, '2FA enable response should contain totpURI').toBeTruthy();

    const secret = extractTOTPSecret(totpUri);
    expect(secret, 'TOTP secret should be extractable from URI').not.toBeNull();
    totpSecret = secret;

    // The QR code has a name for screen readers, and its key stands under it as text
    await expect(page.getByRole('img', { name: 'QR-Code für die Authenticator-App' })).toBeVisible({ timeout: 10000 });
    // Within its paragraph: under `nuxt dev` the devtools overlay brings a `<code>` of its own.
    const shownKey = ((await page.getByText('Scannen nicht möglich?').locator('code').textContent()) ?? '').replace(/\s+/g, '').toUpperCase();
    expect(shownKey, 'the key shown as text should be the secret of the QR code').toBe(secret);

    // Enrol with the key as shown, as somebody does who cannot scan the QR code
    const totpCode = generateTOTP(shownKey);
    await fillInput(page, 'input[placeholder="000000"]', totpCode);
    await page.getByRole('button', { name: 'Verifizieren' }).click();

    // Wait for backup codes modal and dismiss
    await expect(page.getByRole('heading', { name: 'Backup-Codes' })).toBeVisible({ timeout: 10000 });
    await page.keyboard.press('Escape');

    // Verify 2FA is now active
    await expect(page.getByText('2FA ist aktiviert')).toBeVisible({ timeout: 5000 });
    runLog('  2FA activated, TOTP secret stored');

    // Switching 2FA on replaced the session; the app must still be signed in the way it asks.
    await expectSessionAsTheAppAsks(page, request, testUser.email);

    // Logout
    await logout(page);
  });

  // =========================================================================
  // Step 5: Login with 2FA
  // =========================================================================

  test('Step 5: Login with 2FA', async ({ page }) => {
    test.skip(!apiAvailable, 'Servers not running');
    test.skip(!totpSecret, 'TOTP secret not available (2FA activation failed)');

    // Login with email/password → should redirect to 2FA
    await loginWithEmail(page, testUser.email, testUser.password);
    await waitForURLAndHydration(page, /\/auth\/2fa/, { timeout: 10000 });

    // Enter TOTP code
    const totpCode = generateTOTP(totpSecret!);
    await page.locator('input').fill(totpCode);
    await page.getByRole('button', { name: /verifizieren|bestätigen/i }).click();

    // Should redirect to app
    await waitForURLAndHydration(page, /\/app/, { timeout: 15000 });
    await expect(page.getByText(testUser.email).first()).toBeVisible({ timeout: 5000 });
    runLog('  Logged in with 2FA');

    // The JS-readable token cookie holds a JWT or nothing, never the session token. nest-server
    // answers the second factor with `{ token, user }`, and `token` is the session token the
    // httpOnly cookie protects; 2fa.vue used to store it there, readable by any script.
    const cookies = await page.context().cookies();
    const sessionToken = decodeURIComponent(cookies.find((cookie) => cookie.name.endsWith('session_token'))?.value ?? '').split('.')[0];
    for (const cookie of cookies.filter((candidate) => candidate.name.endsWith('jwt-token'))) {
      expect(cookie.value, `${cookie.name} must hold a JWT, not the session token`).toMatch(/^eyJ[\w-]*\.[\w-]+\.[\w-]+$/);
      expect(cookie.value).not.toBe(sessionToken);
    }

    // Logout
    await logout(page);
  });

  // =========================================================================
  // Step 6: Delete Passkey
  // =========================================================================

  test('Step 6: Delete Passkey, generate new backup codes', async ({ page }) => {
    test.skip(!apiAvailable, 'Servers not running');
    test.skip(!totpSecret, 'TOTP secret not available (2FA required for login)');

    // Login with 2FA
    await loginWith2FA(page, testUser.email, testUser.password, totpSecret!);

    // Navigate to security settings
    await gotoAndWaitForHydration(page, '/app/settings/security');

    // Find and delete the passkey
    await expect(page.getByText('E2E-Fingerprint')).toBeVisible({ timeout: 10000 });

    // Find the passkey row container that has both the name and delete button
    // Structure: div.py-3 > [name div] + UButton(Löschen)
    const passkeyRow = page.locator('div.py-3').filter({ hasText: 'E2E-Fingerprint' });
    await passkeyRow.getByRole('button', { name: 'Löschen' }).click();
    await page.getByRole('alertdialog', { name: 'E2E-Fingerprint löschen?' }).getByRole('button', { name: 'Löschen' }).click();

    // The row, not the name anywhere on the page: the closing dialog still shows it for a moment
    await expect(passkeyRow).toHaveCount(0, { timeout: 10000 });
    runLog('  Passkey "E2E-Fingerprint" deleted');

    // New backup codes, with the password. The dialog's form once had no state: UForm validated
    // `undefined`, the submit never fired, and the button did nothing (no request, no message).
    await page.getByRole('button', { name: 'Backup-Codes anzeigen' }).click();
    const dialog = page.getByRole('dialog', { name: 'Backup-Codes' });
    await expect(dialog).toBeVisible({ timeout: 10000 });
    await fillInput(page, '[role="dialog"] input[name="password"]', testUser.password);
    const generated = page.waitForResponse((resp) => resp.url().includes('/two-factor/generate-backup-codes'), { timeout: 15000 });
    await dialog.getByRole('button', { name: 'Neue Backup-Codes generieren' }).click();
    expect((await generated).status(), 'POST /two-factor/generate-backup-codes').toBe(200);
    // Codes like `AbCd1-EfGh2`, one per cell of the grid.
    await expect(dialog.locator('.font-mono > span')).toHaveCount(10, { timeout: 10000 });
    // The footer button; the header's X carries the same name.
    await dialog.getByRole('button', { name: 'Schließen' }).last().click();
    await expect(dialog).not.toBeVisible({ timeout: 5000 });
    runLog('  10 new backup codes generated');

    // Logout
    await logout(page);
  });

  // =========================================================================
  // Step 7: Deactivate 2FA
  // =========================================================================

  test('Step 7: Deactivate 2FA', async ({ page, request }) => {
    test.skip(!apiAvailable, 'Servers not running');
    test.skip(!totpSecret, 'TOTP secret not available (2FA required for login)');

    // Login with 2FA
    await loginWith2FA(page, testUser.email, testUser.password, totpSecret!);

    // Navigate to security settings
    await gotoAndWaitForHydration(page, '/app/settings/security');

    // Verify 2FA is currently active
    await expect(page.getByText('2FA ist aktiviert')).toBeVisible({ timeout: 5000 });

    // Click deactivate button
    await page.getByRole('button', { name: '2FA deaktivieren' }).first().click();

    // Fill password in the deactivation form
    const passwordInput = page.locator('input[type="password"]');
    await passwordInput.waitFor({ state: 'visible', timeout: 5000 });
    await passwordInput.click();
    await page.keyboard.type(testUser.password, { delay: 5 });

    // Click the red deactivate confirmation button
    const confirmButton = page.getByRole('button', { name: '2FA deaktivieren' }).last();
    await confirmButton.click();

    // Verify 2FA is now deactivated
    await expect(page.getByText('2FA ist deaktiviert')).toBeVisible({ timeout: 10000 });
    runLog('  2FA deactivated');

    // Switching 2FA off replaced the session as well (nest-server 12.11.1 sends its JWT along).
    await expectSessionAsTheAppAsks(page, request, testUser.email);

    // Clear TOTP secret since 2FA is disabled
    totpSecret = null;

    // Logout
    await logout(page);
  });

  // =========================================================================
  // Step 8: Login without 2FA
  // =========================================================================

  test('Step 8: Login without 2FA', async ({ page }) => {
    test.skip(!apiAvailable, 'Servers not running');

    // Login with email/password
    await loginWithEmail(page, testUser.email, testUser.password);

    // Should redirect DIRECTLY to /app (no 2FA redirect)
    await waitForURLAndHydration(page, /\/app/, { timeout: 15000 });

    // Verify we are NOT on the 2FA page
    expect(page.url()).not.toContain('/auth/2fa');

    // Verify user is logged in
    await expect(page.getByText(testUser.email).first()).toBeVisible({ timeout: 5000 });
    runLog('  Logged in without 2FA - direct to /app');
    await expectAuthMode(page);
  });

  test('Step 9: Reset password via the mailed link and sign in with the new one', async ({ page }) => {
    test.skip(!apiAvailable, 'Servers not running');

    // The one half of the reset flow no other layer can see. nest-server covers
    // redeeming a token against the API; auth-password-reset.spec.ts covers the
    // request the app sends. Between them sits the browser path — token out of the
    // query string, form, and whether the new password actually works afterwards —
    // and it was uncovered until this step existed.
    const newPassword = `${testUser.password}-Reset1`;

    // No logout needed, and adding one breaks the step: every test in this file gets
    // a FRESH page, which is why each step starts by signing in again. The visitor
    // here is already a guest, so `guest.global` never fires — and a `logout()` call
    // waits 5s for a Logout button that is not on a login page.
    await gotoAndWaitForHydration(page, '/auth/forgot-password');
    await fillInput(page, 'input[name="email"]', testUser.email);
    await page.getByRole('button', { name: 'Link anfordern' }).click();

    // The token is opaque and the log line masks the address, so it is read per user
    // from the verification document rather than out of the server log.
    const token = await waitForPasswordResetToken(testUser.email);
    expect(token, 'No password-reset token was issued for the test user').not.toBeNull();

    await gotoAndWaitForHydration(page, `/auth/reset-password?token=${token}`);
    await fillInput(page, 'input[name="password"]', newPassword);
    await fillInput(page, 'input[name="confirmPassword"]', newPassword);
    await page.getByRole('button', { name: 'Passwort speichern' }).click();

    await expect(page.getByRole('heading', { name: 'Passwort zurückgesetzt' })).toBeVisible({ timeout: 15000 });
    runLog('  Password reset accepted');

    // The assertion that carries the step: a success screen proves the request was
    // accepted, not that the credential changed. Only signing in does.
    await loginWithEmail(page, testUser.email, newPassword);
    await waitForURLAndHydration(page, /\/app/, { timeout: 15000 });
    await expect(page.getByText(testUser.email).first()).toBeVisible({ timeout: 5000 });
    runLog('  Logged in with the new password');

    // Later steps and the cleanup address this user by password.
    testUser.password = newPassword;
  });

  // =========================================================================
  // Cleanup
  // =========================================================================

  test.afterAll(async () => {
    // Clean up test data from database
    try {
      await resetTestData(testUser.email);
      runLog(`  Cleanup: test user ${testUser.email} removed from database`);
    } catch (error) {
      console.error(`  Cleanup failed: ${error instanceof Error ? error.message : String(error)}`);
    }
  });
});
