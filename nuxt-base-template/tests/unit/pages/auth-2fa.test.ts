/**
 * Mounts the real app/pages/auth/2fa.vue and pins how it completes the second factor.
 *
 * WHAT IT PINS
 *
 * nest-server 12.6.0 answers the second factor with `{ token, user }`, and `token` is Better Auth's
 * opaque session token: the credential the httpOnly session cookie keeps away from scripts. Up to
 * 2.38.0 the page stored it in `jwtToken`, the script-readable cookie `lt-jwt-token`. 2.38.1 made the
 * page store only a JWT; 2.38.2 hands the whole sign-in to the helpers of nuxt-extensions 1.26.0,
 * `useLtAuth().twoFactor.verifyTotp` and `verifyBackupCode`, which apply that rule themselves (their
 * own tests are in nuxt-extensions). The page now only verifies the code and navigates: it gets no
 * `jwtToken`, no `setUser` and no raw client from `useLtAuth()`, so it cannot store a token at all.
 *
 * It also pins the error text: a message with an error code is translated, Better Auth's English
 * messages ("Invalid code") are replaced by the page's German text.
 *
 * And it pins the code by e-mail (nest-server 12.20.1 with `betterAuth.twoFactor.otp`, nuxt-extensions
 * 4.1.3): the page offers it only while the sign-in answer named `otp` for this user
 * (`useLtAuth().twoFactorMethods`), never from what the API offers at all, because a user with an
 * authenticator app gets no mail. It sends the code on a click and finishes the sign-in with
 * `twoFactor.verifyOtp`. For a code by e-mail, too many attempts and an expired code mean "send a new
 * code", not "sign in again" as for the authenticator app: verify-otp counts per code.
 *
 * The round trip against a real API is step 5 of `tests/e2e/auth-lifecycle.spec.ts`.
 *
 * HOW
 *
 * There is no Nuxt environment in this suite, so the auto-imports the page relies on are provided
 * as globals, `useLtAuth()` is a fake that offers only the two-factor helpers and lists, and the Nuxt UI
 * components are stubs. The UForm stub validates with the page's own schema before it emits `submit`.
 */
import * as v from 'valibot';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { computed, createApp, defineComponent, h, nextTick, onMounted, reactive, ref, type PropType } from 'vue';

import TwoFactorPage from '~/pages/auth/2fa.vue';
import { errorText } from '~/utils/error-text';
import { forgetPendingTwoFactor, recallPendingTwoFactor, rememberOtpRequested, rememberPendingTwoFactor } from '~/utils/two-factor-memory';
import { signInTwoFactorMethods } from '~/utils/two-factor-methods';
import { socialSignInMarks } from '~/utils/social-sign-in';

/** Better Auth's opaque session token, as nest-server 12.6.0 puts it into the 2FA answer. */
const SESSION_TOKEN = 'Xq3RkV8mT2pLw9sJ4nYc7bDf1gHa6eZu';
const USER = { email: 'max@test.com', id: 'u1', name: 'Max' };
const PASSWORD_WRONG_DE = 'Das Passwort ist falsch.';

async function settle(): Promise<void> {
  for (let i = 0; i < 3; i++) {
    await new Promise((resolve) => setTimeout(resolve));
    await nextTick();
  }
}

interface MountOptions {
  /** `features.value.twoFactorMethods`: what the API offers at all. */
  apiMethods?: string[];
  /** `useLtAuth().twoFactorMethods`: what the sign-in answer named for this user. */
  methods?: string[];
  /** What `twoFactor.sendOtp()` answers. */
  sendAnswer?: unknown;
}

async function mountPage(
  answer: unknown = { data: { token: SESSION_TOKEN, user: USER } },
  { apiMethods, methods = ['totp'], sendAnswer = { data: { status: true }, error: null } }: MountOptions = {},
) {
  const verifyTotp = vi.fn(async () => answer);
  const verifyOtp = vi.fn(async () => answer);
  const verifyBackupCode = vi.fn(async () => answer);
  const sendOtp = vi.fn(async () => sendAnswer);
  const navigateTo = vi.fn(async () => {});
  const toasts: Array<{ color: string; description: string; title: string }> = [];
  const submits: Array<(data: Record<string, string>) => Promise<void>> = [];

  vi.stubGlobal('ref', ref);
  vi.stubGlobal('computed', computed);
  vi.stubGlobal('reactive', reactive);
  vi.stubGlobal('onMounted', onMounted);
  vi.stubGlobal('useHead', vi.fn());
  vi.stubGlobal('definePageMeta', vi.fn());
  vi.stubGlobal('navigateTo', navigateTo);
  vi.stubGlobal('useRoute', () => ({ query: {} }));
  vi.stubGlobal('safeRedirectTarget', () => '/app');
  vi.stubGlobal('errorText', errorText);
  vi.stubGlobal('socialSignInMarks', socialSignInMarks);
  vi.stubGlobal('useToast', () => ({ add: (toast: { color: string; description: string; title: string }) => toasts.push(toast) }));
  // As nuxt-extensions: a coded message comes back translated, anything else unchanged.
  vi.stubGlobal('useLtErrorTranslation', () => ({ translateError: (message: string) => (message.startsWith('#LTNS_0002:') ? PASSWORD_WRONG_DE : message) }));
  // Only the helpers: a page that reached for `jwtToken`, `setUser` or the raw client would fail here.
  vi.stubGlobal('useLtAuth', () => ({
    features: ref(apiMethods ? { twoFactorMethods: apiMethods } : {}),
    twoFactor: { sendOtp, verifyBackupCode, verifyOtp, verifyTotp },
    twoFactorMethods: computed(() => methods),
  }));
  vi.stubGlobal('signInTwoFactorMethods', signInTwoFactorMethods);
  vi.stubGlobal('rememberPendingTwoFactor', rememberPendingTwoFactor);
  vi.stubGlobal('rememberOtpRequested', rememberOtpRequested);
  vi.stubGlobal('recallPendingTwoFactor', recallPendingTwoFactor);
  vi.stubGlobal('forgetPendingTwoFactor', forgetPendingTwoFactor);
  vi.stubGlobal('useLtAuthClient', () => {
    throw new Error('the 2FA page must verify through useLtAuth().twoFactor, not the raw client');
  });

  const app = createApp(TwoFactorPage);
  const slotted = (tag: string) =>
    defineComponent({
      setup:
        (_, { slots }) =>
        () =>
          h(tag, slots.default?.()),
    });
  app.component('UPageCard', slotted('section'));
  app.component(
    'UFormField',
    defineComponent({
      props: { label: { default: '', type: String } },
      setup:
        (props, { slots }) =>
        () =>
          h('label', [props.label, slots.default?.()]),
    }),
  );
  app.component('UIcon', defineComponent({ render: () => null }));
  app.component('UInput', defineComponent({ render: () => h('input') }));
  app.component('ULink', slotted('a'));
  app.component(
    'UButton',
    defineComponent({
      setup:
        (_, { slots }) =>
        () =>
          h('button', slots.default?.()),
    }),
  );
  app.component(
    'UForm',
    defineComponent({
      emits: ['submit'],
      props: { schema: { required: true, type: Object as PropType<v.GenericSchema> } },
      setup(props, { emit, slots }) {
        submits.push(async (data) => {
          const result = v.safeParse(props.schema, data);
          if (result.success) {
            emit('submit', { data: result.output });
          }
          await settle();
        });
        return () => h('form', slots.default?.());
      },
    }),
  );
  const errors: unknown[] = [];
  app.config.errorHandler = (err) => errors.push(err);

  const root = document.createElement('div');
  app.mount(root);
  await settle();

  const buttons = (): string[] => [...root.querySelectorAll('button')].map((button) => button.textContent?.trim() ?? '');
  const click = async (label: string): Promise<void> => {
    const button = [...root.querySelectorAll('button')].find((candidate) => candidate.textContent?.trim() === label);
    if (!button) {
      throw new Error(`no button "${label}" (buttons: ${buttons().join(', ')})`);
    }
    button.click();
    await settle();
  };

  return {
    buttons,
    click,
    errors,
    /** Whether the code field is on the page. */
    hasCodeField: () => root.querySelector('input') !== null,
    navigateTo,
    root,
    sendOtp,
    submit: (code = '123456') => submits.at(-1)!({ code }),
    text: () => root.textContent ?? '',
    toasts,
    unmount: () => app.unmount(),
    useBackupCode: () => click('Backup-Code verwenden'),
    verifyBackupCode,
    verifyOtp,
    verifyTotp,
  };
}

afterEach(() => {
  vi.unstubAllGlobals();
  sessionStorage.clear();
});

describe('2fa page completes the sign-in through the helpers', () => {
  it('verifies a TOTP code through useLtAuth().twoFactor and navigates, whatever token the answer carries', async () => {
    const page = await mountPage();

    await page.submit('123456');

    expect(page.errors).toEqual([]);
    expect(page.verifyTotp).toHaveBeenCalledWith({ code: '123456' });
    expect(page.navigateTo).toHaveBeenCalledWith('/app');
    page.unmount();
  });

  it('verifies a backup code through the backup-code helper', async () => {
    const page = await mountPage();
    await page.useBackupCode();

    await page.submit('backup-code-1');

    expect(page.errors).toEqual([]);
    expect(page.verifyBackupCode).toHaveBeenCalledWith({ code: 'backup-code-1' });
    expect(page.verifyTotp).not.toHaveBeenCalled();
    expect(page.navigateTo).toHaveBeenCalledWith('/app');
    page.unmount();
  });
});

describe('2fa page error texts', () => {
  it('shows German text for an English message of Better Auth, and stays on the page', async () => {
    const page = await mountPage({ error: { message: 'Invalid code' } });

    await page.submit();

    expect(page.toasts.at(-1)).toEqual({ color: 'error', description: 'Code ungültig', title: 'Bestätigung fehlgeschlagen' });
    expect(page.navigateTo).not.toHaveBeenCalled();
    page.unmount();
  });

  it('shows the backup-code text for a refused backup code', async () => {
    const page = await mountPage({ error: { message: 'Invalid backup code' } });
    await page.useBackupCode();

    await page.submit('backup-code-1');

    expect(page.toasts.at(-1)?.description).toBe('Backup-Code ungültig');
    page.unmount();
  });

  // Better Auth's refusals that are not a wrong code. They carry no `#…_0000:` marker, so a plain
  // fallback turned each into "Code ungültig", and the user retried a code that could never work.
  it.each([
    ['an expired challenge', 'INVALID_TWO_FACTOR_COOKIE', 'Invalid two factor cookie', 'abgelaufen', true],
    ['too many attempts on one challenge', 'TOO_MANY_ATTEMPTS_REQUEST_NEW_CODE', 'Too many attempts. Please request a new code.', 'Zu viele Versuche', true],
    ['a locked account', 'ACCOUNT_TEMPORARILY_LOCKED', 'Too many failed verification attempts. Your account is temporarily locked.', 'gesperrt', false],
  ])('says what happened for %s instead of "Code ungültig"', async (_label, code, message, says, restart) => {
    const page = await mountPage({ error: { code, message } });

    await page.submit();

    expect(page.toasts.at(-1)?.description).toContain(says);
    expect(page.toasts.at(-1)?.description).not.toBe('Code ungültig');
    if (restart) {
      expect(page.navigateTo).toHaveBeenCalledWith({ path: '/auth/login', query: { redirect: '/app' } });
    } else {
      expect(page.navigateTo).not.toHaveBeenCalled();
    }
    page.unmount();
  });

  it('translates a message with an error code', async () => {
    const page = await mountPage({ error: { message: '#LTNS_0002: Invalid password' } });

    await page.submit();

    expect(page.toasts.at(-1)?.description).toBe(PASSWORD_WRONG_DE);
    page.unmount();
  });
});

describe('2fa page and the marks of the silent sign-in', () => {
  // The second factor completes a sign-in, so a later visit after the session expired may try the
  // silent sign-in through a social provider again (app/utils/social-sign-in.ts).
  beforeEach(() => {
    window.sessionStorage.clear();
    window.localStorage.clear();
  });

  it('clears them once the code is accepted', async () => {
    socialSignInMarks.markSilentAttempt();
    socialSignInMarks.markSignedOut();
    const page = await mountPage();

    await page.submit('123456');

    expect(page.navigateTo).toHaveBeenCalledWith('/app');
    expect(socialSignInMarks.maySignInSilently()).toBe(true);
    page.unmount();
  });

  it('keeps them when the code is refused', async () => {
    socialSignInMarks.markSignedOut();
    const page = await mountPage({ error: { message: 'Invalid code' } });

    await page.submit('123456');

    expect(socialSignInMarks.maySignInSilently()).toBe(false);
    page.unmount();
  });
});

describe('2fa page and the code by e-mail', () => {
  it('offers no e-mail code to a user the sign-in named for the authenticator app alone', async () => {
    // The API offers both, but sends this user no mail (nest-server keeps users with an app on the app).
    const page = await mountPage(undefined, { apiMethods: ['otp', 'totp'], methods: ['totp'] });

    expect(page.buttons()).not.toContain('Code per E-Mail senden');
    expect(page.hasCodeField()).toBe(true);
    expect(page.sendOtp).not.toHaveBeenCalled();
    page.unmount();
  });

  it('sends the code on a click when the e-mail code is the only factor, and finishes with verifyOtp', async () => {
    const page = await mountPage(undefined, { methods: ['otp'] });

    // Nothing is mailed before the user asks, and there is no field for a code that was never sent.
    expect(page.sendOtp).not.toHaveBeenCalled();
    expect(page.hasCodeField()).toBe(false);
    expect(page.buttons()).not.toContain('Authenticator-Code verwenden');

    await page.click('Code per E-Mail senden');
    expect(page.sendOtp).toHaveBeenCalledTimes(1);
    expect(page.toasts.at(-1)).toMatchObject({ color: 'success', title: 'Code angefordert' });
    expect(page.hasCodeField()).toBe(true);
    expect(page.text()).toContain('E-Mail-Code');

    await page.submit('482913');

    expect(page.errors).toEqual([]);
    expect(page.verifyOtp).toHaveBeenCalledWith({ code: '482913' });
    expect(page.verifyTotp).not.toHaveBeenCalled();
    expect(page.navigateTo).toHaveBeenCalledWith('/app');
    page.unmount();
  });

  it('starts on the authenticator app where both are named, and switches to the e-mail code on a click', async () => {
    const page = await mountPage(undefined, { methods: ['otp', 'totp'] });
    expect(page.hasCodeField()).toBe(true);

    await page.click('Code per E-Mail senden');
    expect(page.sendOtp).toHaveBeenCalledTimes(1);
    await page.submit('482913');
    expect(page.verifyOtp).toHaveBeenCalledWith({ code: '482913' });

    await page.click('Authenticator-Code verwenden');
    await page.submit('123456');
    expect(page.verifyTotp).toHaveBeenCalledWith({ code: '123456' });
    page.unmount();
  });

  it('sends a new code on request', async () => {
    const page = await mountPage(undefined, { methods: ['otp'] });
    await page.click('Code per E-Mail senden');

    await page.click('Code erneut senden');

    expect(page.sendOtp).toHaveBeenCalledTimes(2);
    expect(page.toasts.at(-1)).toMatchObject({ color: 'success', title: 'Neuer Code angefordert' });
    page.unmount();
  });

  it('keeps the backup code within reach', async () => {
    const page = await mountPage(undefined, { methods: ['otp'] });

    await page.useBackupCode();
    await page.submit('backup-code-1');

    expect(page.verifyBackupCode).toHaveBeenCalledWith({ code: 'backup-code-1' });
    await page.click('E-Mail-Code verwenden');
    expect(page.buttons()).toContain('Code per E-Mail senden');
    page.unmount();
  });

  // A reload of the 2FA page empties the list the login page's sign-in filled.
  it('falls back to the authenticator app after a reload where the API offers both', async () => {
    const page = await mountPage(undefined, { apiMethods: ['otp', 'totp'], methods: [] });

    expect(page.buttons()).not.toContain('Code per E-Mail senden');
    expect(page.hasCodeField()).toBe(true);
    page.unmount();
  });

  it('offers the e-mail code after a reload where the API offers nothing else', async () => {
    const page = await mountPage(undefined, { apiMethods: ['otp'], methods: [] });

    expect(page.buttons()).toContain('Code per E-Mail senden');
    page.unmount();
  });
});

describe('2fa page error texts for the code by e-mail', () => {
  // verify-otp counts per code: after five wrong tries, or once the code expired, a new code works within
  // the same sign-in. Sending the user back to the login (as for the authenticator app) would be wrong.
  it.each([
    ['too many attempts on one code', 'TOO_MANY_ATTEMPTS_REQUEST_NEW_CODE', 'Too many attempts. Please request a new code.'],
    ['an expired code', 'OTP_HAS_EXPIRED', 'OTP has expired'],
  ])('asks for a new code after %s and stays on the page', async (_label, code, message) => {
    const page = await mountPage({ error: { code, message } }, { methods: ['otp'] });
    await page.click('Code per E-Mail senden');

    await page.submit();

    expect(page.toasts.at(-1)?.description).toContain('neuen Code');
    expect(page.navigateTo).not.toHaveBeenCalled();
    expect(page.buttons()).toContain('Code erneut senden');
    page.unmount();
  });

  it('says "Code ungültig" for a wrong code', async () => {
    const page = await mountPage({ error: { code: 'INVALID_CODE', message: 'Invalid code' } }, { methods: ['otp'] });
    await page.click('Code per E-Mail senden');

    await page.submit();

    expect(page.toasts.at(-1)).toEqual({ color: 'error', description: 'Code ungültig', title: 'Bestätigung fehlgeschlagen' });
    page.unmount();
  });

  it('sends the user back to the login when the sign-in itself expired before the code was sent', async () => {
    const page = await mountPage(undefined, { methods: ['otp'], sendAnswer: { data: null, error: { code: 'INVALID_TWO_FACTOR_COOKIE', message: 'Invalid two factor cookie' } } });

    await page.click('Code per E-Mail senden');

    expect(page.toasts.at(-1)?.description).toContain('abgelaufen');
    expect(page.navigateTo).toHaveBeenCalledWith({ path: '/auth/login', query: { redirect: '/app' } });
    expect(page.hasCodeField()).toBe(false);
    page.unmount();
  });

  it('shows German text when the code could not be sent for another reason', async () => {
    const page = await mountPage(undefined, { methods: ['otp'], sendAnswer: { data: null, error: { message: 'Too many requests. Please try again later.' } } });

    await page.click('Code per E-Mail senden');

    expect(page.toasts.at(-1)).toMatchObject({ color: 'error', title: 'Code nicht gesendet' });
    expect(page.toasts.at(-1)?.description).not.toContain('Too many');
    expect(page.navigateTo).not.toHaveBeenCalled();
    page.unmount();
  });

  it('says that an e-mail-code account has no backup codes', async () => {
    // `two-factor/enable` with `method: 'otp'` writes no backup codes (better-auth 1.7), so
    // verify-backup-code answers BACKUP_CODES_NOT_ENABLED for such a user.
    const page = await mountPage({ error: { code: 'BACKUP_CODES_NOT_ENABLED', message: 'Backup codes are not enabled' } }, { methods: ['otp'] });
    await page.useBackupCode();

    await page.submit('backup-code-1');

    expect(page.toasts.at(-1)?.description).toContain('keine Backup-Codes');
    expect(page.navigateTo).not.toHaveBeenCalled();
    page.unmount();
  });
});

// A reload empties `useLtAuth().twoFactorMethods`, and a phone browser reloads a tab it dropped while its
// user read the mail. `methods: []` is that second mount.
describe('2fa page after a reload', () => {
  const API = { apiMethods: ['otp', 'totp'] };

  it('takes the mailed code without requesting another one', async () => {
    const before = await mountPage(undefined, { ...API, methods: ['otp'] });
    await before.click('Code per E-Mail senden');
    before.unmount();

    const page = await mountPage(undefined, { ...API, methods: [] });

    expect(page.hasCodeField()).toBe(true);
    expect(page.text()).toContain('Gib den Code aus der E-Mail ein');
    expect(page.sendOtp).not.toHaveBeenCalled();
    await page.submit('482913');
    expect(page.verifyOtp).toHaveBeenCalledWith({ code: '482913' });
    expect(page.verifyTotp).not.toHaveBeenCalled();
    page.unmount();
  });

  it('offers to send the code where none was requested yet', async () => {
    (await mountPage(undefined, { ...API, methods: ['otp'] })).unmount();

    const page = await mountPage(undefined, { ...API, methods: [] });

    expect(page.hasCodeField()).toBe(false);
    expect(page.buttons()).toContain('Code per E-Mail senden');
    page.unmount();
  });

  it('keeps a user with an authenticator app on it', async () => {
    (await mountPage(undefined, { ...API, methods: ['totp'] })).unmount();

    const page = await mountPage(undefined, { ...API, methods: [] });

    expect(page.buttons()).not.toContain('Code per E-Mail senden');
    await page.submit('123456');
    expect(page.verifyTotp).toHaveBeenCalledWith({ code: '123456' });
    page.unmount();
  });

  it('remembers nothing once the sign-in is finished', async () => {
    const page = await mountPage(undefined, { ...API, methods: ['otp'] });
    await page.click('Code per E-Mail senden');
    expect(recallPendingTwoFactor()).toEqual({ methods: ['otp'], otpRequested: true });

    await page.submit('482913');

    expect(recallPendingTwoFactor()).toBeNull();
    page.unmount();
  });

  it('remembers nothing once only a new sign-in helps, but does after a wrong code', async () => {
    const wrong = await mountPage({ error: { code: 'INVALID_CODE', message: 'Invalid code' } }, { ...API, methods: ['otp'] });
    await wrong.click('Code per E-Mail senden');
    await wrong.submit('111111');
    expect(recallPendingTwoFactor()).toEqual({ methods: ['otp'], otpRequested: true });
    wrong.unmount();

    const expired = await mountPage({ error: { code: 'INVALID_TWO_FACTOR_COOKIE', message: 'Invalid two factor cookie' } }, { ...API, methods: [] });
    await expired.submit('482913');
    expect(recallPendingTwoFactor()).toBeNull();
    expired.unmount();
  });
});
