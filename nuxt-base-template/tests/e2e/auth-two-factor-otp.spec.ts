/**
 * Auth E2E: the second factor by e-mail (nest-server 12.20.1+ with `betterAuth.twoFactor.otp`,
 * nuxt-extensions 4.1.3+).
 *
 * Runs only against an API that lists `otp` in the `twoFactorMethods` of `GET /iam/features`, for
 * example one started with `NSC__BETTER_AUTH__TWO_FACTOR__OTP__ENABLED=true`, and skips otherwise.
 * The codes come from the API log (`[TWO-FACTOR CODE] … Code: <code>`, printed by a local API without
 * SMTP; `NEST_SERVER_LOG` names the file, see `docs/e2e-auth.md`).
 *
 * What it walks: a user turns 2FA on with the code by e-mail on `/app/settings/security` and gets backup
 * codes (nest-server 12.20.1 writes them for this method too), signs out, signs in, has the code sent on
 * `/auth/2fa`, is refused with a wrong code and signed in with the right one, then signs in with one of
 * the backup codes. A user with an authenticator app is not offered the e-mail code (nest-server sends
 * them none).
 * The page logic for every answer is pinned in `tests/unit/pages/auth-2fa.test.ts` and
 * `tests/unit/pages/settings-security-features.test.ts`.
 */

import { expect, test } from '@nuxt/test-utils/playwright';
import type { Page } from '@playwright/test';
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
  findTwoFactorCodes,
  FRONTEND_BASE,
  parseFeatures,
  readServerLog,
  resetTestData,
  totpEnableButtonName,
  waitForTwoFactorCode,
  waitForVerificationToken,
  type Features,
} from './helpers/auth-backend';
import { runLog } from './helpers/run-log';

let features: Features = { ...DEFAULT_FEATURES };
let ready = false;

/** Why the suite does not run, or `null` when it does. */
function skipReason(): null | string {
  if (!ready) {
    return 'Servers not running';
  }
  if (!features.twoFactor || !features.emailAndPassword) {
    return 'The API offers no two-factor sign-in with a password';
  }
  if (!features.twoFactorMethods.includes('otp')) {
    return 'The API sends no sign-in codes by e-mail (NSC__BETTER_AUTH__TWO_FACTOR__OTP__ENABLED)';
  }
  return null;
}

async function loginWithEmail(page: Page, email: string, password: string): Promise<void> {
  await gotoAndWaitForHydration(page, '/auth/login');
  await page.locator('input[name="email"]').waitFor({ state: 'visible', timeout: 10000 });
  await fillInput(page, 'input[name="email"]', email);
  await fillInput(page, 'input[name="password"]', password);
  await page.getByRole('button', { name: 'Anmelden', exact: true }).click();
}

async function logout(page: Page): Promise<void> {
  const logoutButton = page.getByLabel('Abmelden', { exact: true });
  await logoutButton.waitFor({ state: 'visible', timeout: 5000 });
  await logoutButton.click();
  await page.waitForURL(/\/auth\/login/, { timeout: 5000 });
  await waitForHydration(page);
}

/** Registers through the UI and ends signed in on `/app`, with or without the e-mail verification. */
async function registerUser(page: Page, user: { email: string; name: string; password: string }): Promise<void> {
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
    await page.getByRole('button', { name: 'Später einrichten' }).click({ timeout: 10000 });
  }
  await waitForURLAndHydration(page, /\/app/, { timeout: 15000 });
}

test.beforeAll(async ({ request }) => {
  try {
    ready = (await request.get(`${API_BASE}/`)).ok() && (await request.get(`${FRONTEND_BASE}/`)).ok();
  } catch {
    ready = false;
  }
  if (!ready) {
    return;
  }
  const featuresResponse = await request.get(`${API_BASE}/iam/features`);
  expect(featuresResponse.ok(), `GET ${API_BASE}/iam/features failed with ${featuresResponse.status()}`).toBeTruthy();
  features = parseFeatures(await featuresResponse.json());
});

test.describe.serial('Sign-in with a code by e-mail', () => {
  const testUser = generateTestUser('2fa-otp');
  /** The backup codes the answer of `two-factor/enable` carried. */
  let backupCodes: string[] = [];

  test.afterAll(async () => {
    await resetTestData(testUser.email);
  });

  test('turns 2FA on with the code by e-mail', async ({ page }) => {
    const reason = skipReason();
    test.skip(reason !== null, reason ?? '');

    await registerUser(page, testUser);
    await gotoAndWaitForHydration(page, '/app/settings/security');

    // With the authenticator app on the API as well, the page offers both ways; without it, one button.
    const label = features.twoFactorMethods.includes('totp') ? 'Per E-Mail-Code aktivieren' : '2FA aktivieren';
    const enableButton = page.getByRole('button', { name: label });
    await enableButton.waitFor({ state: 'visible', timeout: 10000 });
    await fillInput(page, 'input[type="password"]', testUser.password);

    const answer = page.waitForResponse((response) => response.url().includes('/two-factor/enable'), { timeout: 10000 });
    await enableButton.click();
    const body = await (await answer).json();
    const enabled = body.data ?? body;
    expect(enabled.method, 'two-factor/enable should answer method otp').toBe('otp');
    // nest-server 12.20.1 writes backup codes for the code by e-mail too, so a lost mailbox is no lockout
    expect(Array.isArray(enabled.backupCodes) && enabled.backupCodes.length > 0, 'two-factor/enable should answer backup codes').toBe(true);
    backupCodes = enabled.backupCodes;

    // On at once, without a QR code or a code to confirm; the backup codes of the answer are shown
    const dialog = page.getByRole('dialog', { name: 'Backup-Codes' });
    await expect(dialog).toBeVisible({ timeout: 10000 });
    await expect(dialog.getByText(enabled.backupCodes[0])).toBeVisible();
    await expect(page.getByRole('img', { name: 'QR-Code für die Authenticator-App' })).toHaveCount(0);
    await page.keyboard.press('Escape');
    await expect(page.getByText('2FA ist aktiviert')).toBeVisible({ timeout: 10000 });
    runLog('  2FA by e-mail code switched on');

    await logout(page);
  });

  test('signs in with the code from the mail, after a wrong one', async ({ page }) => {
    const reason = skipReason();
    test.skip(reason !== null, reason ?? '');

    await loginWithEmail(page, testUser.email, testUser.password);
    await waitForURLAndHydration(page, /\/auth\/2fa/, { timeout: 10000 });

    // Nothing is mailed before the user asks, and this user has no authenticator app to switch to
    const sendButton = page.getByRole('button', { name: 'Code per E-Mail senden' });
    await expect(sendButton).toBeVisible({ timeout: 10000 });
    await expect(page.getByRole('button', { name: 'Authenticator-Code verwenden' })).toHaveCount(0);

    const known = findTwoFactorCodes(readServerLog(), testUser.email).length;
    await sendButton.click();
    const code = await waitForTwoFactorCode(testUser.email, known);
    expect(code, 'Two-factor code not found in server logs').not.toBeNull();

    // A phone browser drops the tab while its user reads the mail. The reloaded page takes the code
    // already mailed instead of asking for one from an authenticator app
    await page.reload();
    await waitForHydration(page);
    await expect(page.getByText('Gib den Code aus der E-Mail ein')).toBeVisible({ timeout: 10000 });
    expect(findTwoFactorCodes(readServerLog(), testUser.email).length, 'the reload must not request another code').toBe(known + 1);

    // A wrong code first: refused, the page stays
    const wrong = code!.startsWith('0') ? `1${code!.slice(1)}` : `0${code!.slice(1)}`;
    // `fill`, not `fillInput`: the second entry has to replace the first, as a user corrects a typo
    const codeField = page.locator('input[autocomplete="one-time-code"]');
    await codeField.fill(wrong);
    await page.getByRole('button', { name: 'Verifizieren' }).click();
    // The toast text also sits in a hidden screen-reader announcer, so only the visible copy counts.
    await expect(page.getByText('Code ungültig').filter({ visible: true }).first()).toBeVisible({ timeout: 10000 });
    await expect(page).toHaveURL(/\/auth\/2fa/);

    await codeField.fill(code!);
    await page.getByRole('button', { name: 'Verifizieren' }).click();
    await waitForURLAndHydration(page, /\/app/, { timeout: 15000 });
    runLog('  Signed in with the e-mail code');
    await logout(page);
  });

  test('signs in with a backup code instead', async ({ page }) => {
    const reason = skipReason();
    test.skip(reason !== null, reason ?? '');
    expect(backupCodes.length, 'the first test should have kept the backup codes').toBeGreaterThan(0);

    await loginWithEmail(page, testUser.email, testUser.password);
    await waitForURLAndHydration(page, /\/auth\/2fa/, { timeout: 10000 });
    await page.getByRole('button', { name: 'Backup-Code verwenden' }).click();
    await page.locator('input[autocomplete="one-time-code"]').fill(backupCodes[0]!);
    await page.getByRole('button', { name: 'Verifizieren' }).click();
    await waitForURLAndHydration(page, /\/app/, { timeout: 15000 });
    runLog('  Signed in with a backup code');
  });
});

test.describe.serial('A user with an authenticator app', () => {
  const testUser = generateTestUser('2fa-otp-totp');

  test.afterAll(async () => {
    await resetTestData(testUser.email);
  });

  test('is not offered the code by e-mail', async ({ page }) => {
    const reason = skipReason();
    test.skip(reason !== null, reason ?? '');
    test.skip(!features.twoFactorMethods.includes('totp'), 'The API offers no authenticator app (betterAuth.twoFactor.totp: false)');

    await registerUser(page, testUser);
    await gotoAndWaitForHydration(page, '/app/settings/security');

    const enableButton = page.getByRole('button', { name: totpEnableButtonName(features) });
    await enableButton.waitFor({ state: 'visible', timeout: 10000 });
    await fillInput(page, 'input[type="password"]', testUser.password);
    const answer = page.waitForResponse((response) => response.url().includes('/two-factor/enable') && response.status() === 200, { timeout: 10000 });
    await enableButton.click();
    const body = await (await answer).json();
    const secret = extractTOTPSecret(body.totpURI ?? body.data?.totpURI);
    expect(secret, 'TOTP secret should be extractable from the answer').not.toBeNull();

    await fillInput(page, 'input[placeholder="000000"]', generateTOTP(secret!));
    await page.getByRole('button', { name: 'Verifizieren' }).click();
    await expect(page.getByRole('heading', { name: 'Backup-Codes' })).toBeVisible({ timeout: 10000 });
    await page.keyboard.press('Escape');
    await expect(page.getByText('2FA ist aktiviert')).toBeVisible({ timeout: 5000 });
    await logout(page);

    // The sign-in names `totp` alone for this user: the page asks for the app's code and offers no mail
    await loginWithEmail(page, testUser.email, testUser.password);
    await waitForURLAndHydration(page, /\/auth\/2fa/, { timeout: 10000 });
    await expect(page.getByText('Gib den 6-stelligen Code aus deiner Authenticator-App ein')).toBeVisible({ timeout: 10000 });
    await expect(page.getByRole('button', { name: 'Code per E-Mail senden' })).toHaveCount(0);
  });
});
