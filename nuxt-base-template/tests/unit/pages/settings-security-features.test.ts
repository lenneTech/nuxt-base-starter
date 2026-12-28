/**
 * Mounts the real app/pages/app/settings/security.vue with the answers `/iam/features` can give.
 *
 * WHAT IT PINS
 *
 * The page offers two-factor authentication and passkeys only while the API supports them. nest-server
 * 12.11.0+ reports `twoFactor: false` and `passkey: false` when the plugin is off, by default for an API
 * that signs in through providers alone (`emailAndPassword: false`). The endpoints answer 404 there, so a
 * section shown anyway fails on every click ("2FA aktivieren", "Passkey hinzufügen"), and loading the
 * passkey list logs an error on every visit. Only an explicit `false` hides a section: an older API that
 * reports neither field keeps both. With neither factor left, the page says why instead of showing the
 * account card alone.
 *
 * The provider-only case cannot run against a real API in E2E: nobody can sign in there without a real
 * provider round trip. The page with both factors on is walked by `tests/e2e/auth-comprehensive.spec.ts`.
 *
 * It also pins that the 2FA setup works without scanning: the QR code has a name for screen readers, and
 * the key stands under it as text (`app/utils/two-factor-setup.ts`), for whoever cannot scan it. Step 4 of
 * `tests/e2e/auth-lifecycle.spec.ts` checks the same against a real API. And it pins that "Abbrechen" in
 * the "2FA deaktivieren" form forgets the typed password, which is the check that the account holder is
 * the one disabling 2FA.
 *
 * And it pins the code by e-mail (nest-server 12.20.1 with `betterAuth.twoFactor.otp`, nuxt-extensions
 * 4.1.3): while `/iam/features` lists `otp` in `twoFactorMethods`, the page offers to turn 2FA on with
 * it, through `useLtAuth().twoFactor.enable({ method: 'otp' })`, which stores the user with 2FA on.
 * Without `totp` in the list (`betterAuth.twoFactor.totp: false`) the authenticator app is not offered.
 * nest-server 12.20.1 answers the backup codes too, which the dialog shows; an answer without them gets
 * no dialog.
 *
 * HOW
 *
 * There is no Nuxt environment in this suite, so the auto-imports the page relies on are provided as
 * globals, and the Nuxt UI components by stubs that render what the assertions read. The page awaits the
 * features during SSR (`import.meta.server`, never true here), which makes its setup asynchronous: as in
 * Nuxt, it renders inside <Suspense>.
 */
import { afterEach, describe, expect, it, vi } from 'vitest';
import { computed, createApp, defineComponent, h, nextTick, onMounted, reactive, ref, Suspense, type Component } from 'vue';

import SecurityPage from '~/pages/app/settings/security.vue';
import { errorText } from '~/utils/error-text';
import { apiOffersTwoFactorMethod } from '~/utils/two-factor-methods';
import { totpSecretOf } from '~/utils/two-factor-setup';

/** The shape of Better Auth's `totpURI`, with the key every test reads back. */
const TOTP_URI = 'otpauth://totp/Starter:user%40test.com?secret=JBSWY3DPEHPK3PXPJBSWY3DPEHPK3PXP&issuer=Starter';

async function settle(): Promise<void> {
  for (let i = 0; i < 3; i++) {
    await new Promise((resolve) => setTimeout(resolve));
    await nextTick();
  }
}

async function mountPage(
  features: Record<string, unknown>,
  enableAnswer: unknown = { data: null, error: null },
  { otpEnableAnswer = { data: { backupCodes: ['otp-backup-1', 'otp-backup-2'], method: 'otp' }, error: null } as unknown, twoFactorEnabled = false } = {},
) {
  const errors: unknown[] = [];
  const listUserPasskeys = vi.fn(async () => ({ data: [], error: null }));
  const enable = vi.fn(async () => enableAnswer);
  const enableWithAuth = vi.fn(async () => otpEnableAnswer);
  const createOverlay = vi.fn((_component: unknown, _options?: unknown) => ({ open: vi.fn(async () => {}) }));
  const toasts: Array<{ color: string; description: string; title: string }> = [];
  const submits: Array<(data: Record<string, string>) => void> = [];

  vi.stubGlobal('ref', ref);
  vi.stubGlobal('reactive', reactive);
  vi.stubGlobal('computed', computed);
  vi.stubGlobal('onMounted', onMounted);
  vi.stubGlobal('useToast', () => ({ add: (toast: { color: string; description: string; title: string }) => toasts.push(toast) }));
  vi.stubGlobal('useLtConfirm', () => vi.fn(async () => true));
  vi.stubGlobal('useOverlay', () => ({ create: createOverlay }));
  vi.stubGlobal('useLtErrorTranslation', () => ({ translateError: (message: string) => message }));
  vi.stubGlobal('useLtAuth', () => ({
    features: ref(features),
    fetchFeatures: vi.fn(async () => {}),
    is2FAEnabled: computed(() => twoFactorEnabled),
    registerPasskey: vi.fn(),
    setUser: vi.fn(),
    twoFactor: { enable: enableWithAuth },
    user: ref({ email: 'user@test.com', emailVerified: true, name: 'User' }),
  }));
  vi.stubGlobal('useLtAuthClient', () => ({ passkey: { deletePasskey: vi.fn(), listUserPasskeys }, twoFactor: { enable } }));
  vi.stubGlobal('totpSecretOf', totpSecretOf);
  vi.stubGlobal('apiOffersTwoFactorMethod', apiOffersTwoFactorMethod);
  vi.stubGlobal('errorText', errorText);

  const passthrough = (tag: string) =>
    defineComponent({
      setup:
        (_, { slots }) =>
        () =>
          h(tag, [slots.header?.(), slots.default?.()]),
    });
  const suspended = defineComponent({ render: () => h(Suspense, null, { default: () => h(SecurityPage as Component) }) });
  const app = createApp(suspended);
  app.component('UCard', passthrough('section'));
  app.component(
    'UForm',
    defineComponent({
      emits: ['submit'],
      setup(_, { emit, slots }) {
        submits.push((data) => emit('submit', { data }));
        return () => h('form', slots.default?.());
      },
    }),
  );
  app.component('UFormField', passthrough('div'));
  app.component('UBadge', passthrough('span'));
  app.component('UButton', passthrough('button'));
  app.component(
    'UInput',
    defineComponent({
      emits: ['update:modelValue'],
      props: { modelValue: { default: '', type: String } },
      setup:
        (props, { emit }) =>
        () =>
          h('input', { onInput: (event: Event) => emit('update:modelValue', (event.target as HTMLInputElement).value), value: props.modelValue }),
    }),
  );
  app.component('UIcon', defineComponent({ render: () => null }));
  app.component(
    'UAlert',
    defineComponent({
      props: { description: { default: undefined, type: String }, title: { default: undefined, type: String } },
      setup: (props) => () => h('div', { 'data-alert': '' }, [props.title, ' ', props.description]),
    }),
  );
  app.config.errorHandler = (err) => errors.push(err);

  const root = document.createElement('div');
  app.mount(root);
  await settle();

  const headings = (): string[] => [...root.querySelectorAll('h2')].map((el) => el.textContent?.trim() ?? '');
  return {
    alert: () => root.querySelector('[data-alert]')?.textContent ?? null,
    button: (label: string) => [...root.querySelectorAll('button')].find((el) => el.textContent?.trim() === label),
    buttons: (): string[] => [...root.querySelectorAll('button')].map((el) => el.textContent?.trim() ?? ''),
    createOverlay,
    enable,
    enableWithAuth,
    /** Submits the form mounted last, as UForm does after its schema passed. */
    submit: async (data: Record<string, string>) => {
      submits.at(-1)!(data);
      await settle();
    },
    errors,
    headings,
    listUserPasskeys,
    root,
    settle,
    text: () => root.textContent ?? '',
    toasts,
    unmount: () => app.unmount(),
  };
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('security settings follow /iam/features', () => {
  it('offers two-factor authentication and passkeys while the API supports both', async () => {
    const page = await mountPage({ emailAndPassword: true, passkey: true, twoFactor: true });

    expect(page.headings()).toEqual(['Zwei-Faktor-Authentifizierung', 'Passkeys', 'Kontoinformationen']);
    expect(page.text()).toContain('2FA aktivieren');
    expect(page.text()).toContain('Passkey hinzufügen');
    expect(page.alert()).toBeNull();
    expect(page.listUserPasskeys).toHaveBeenCalledTimes(1);
    expect(page.errors).toEqual([]);
    page.unmount();
  });

  it('keeps both sections for an API that reports neither field', async () => {
    const page = await mountPage({});

    expect(page.headings()).toEqual(['Zwei-Faktor-Authentifizierung', 'Passkeys', 'Kontoinformationen']);
    expect(page.listUserPasskeys).toHaveBeenCalledTimes(1);
    page.unmount();
  });

  it('leaves out what the API reports off, and does not ask for passkeys it does not keep', async () => {
    const noPasskeys = await mountPage({ passkey: false, twoFactor: true });
    expect(noPasskeys.headings()).toEqual(['Zwei-Faktor-Authentifizierung', 'Kontoinformationen']);
    expect(noPasskeys.text()).not.toContain('Passkey hinzufügen');
    expect(noPasskeys.listUserPasskeys).not.toHaveBeenCalled();
    expect(noPasskeys.alert()).toBeNull();
    noPasskeys.unmount();

    const noTwoFactor = await mountPage({ passkey: true, twoFactor: false });
    expect(noTwoFactor.headings()).toEqual(['Passkeys', 'Kontoinformationen']);
    expect(noTwoFactor.text()).not.toContain('2FA aktivieren');
    expect(noTwoFactor.alert()).toBeNull();
    noTwoFactor.unmount();
  });

  it('says where the factors live when the API signs in through providers alone', async () => {
    // nest-server 12.11.0+ with `betterAuth.emailAndPassword.enabled: false`.
    const page = await mountPage({ emailAndPassword: false, passkey: false, socialProviders: ['github'], twoFactor: false });

    expect(page.headings()).toEqual(['Kontoinformationen']);
    expect(page.text()).not.toContain('2FA aktivieren');
    expect(page.text()).not.toContain('Passkey hinzufügen');
    expect(page.alert()).toContain('Keine weiteren Anmeldefaktoren');
    expect(page.alert()).toContain('in deinem Konto bei diesem Anbieter');
    expect(page.listUserPasskeys).not.toHaveBeenCalled();
    expect(page.errors).toEqual([]);
    page.unmount();
  });

  it('says the factors are not set up when an API with a password has both off', async () => {
    const page = await mountPage({ emailAndPassword: true, passkey: false, twoFactor: false });

    expect(page.headings()).toEqual(['Kontoinformationen']);
    expect(page.alert()).toContain('Zwei-Faktor-Authentifizierung und Passkeys sind für diese Anwendung nicht eingerichtet.');
    page.unmount();
  });
});

describe('the 2FA setup works without scanning the QR code', () => {
  const enabled = { data: { backupCodes: ['abc-123'], method: 'totp', totpURI: TOTP_URI }, error: null };

  it('names the QR code for screen readers and shows its key as text', async () => {
    const page = await mountPage({ twoFactor: true }, enabled);

    expect(page.root.querySelector('code')).toBeNull();
    await page.submit({ password: 'Passwort123!' });

    expect(page.enable).toHaveBeenCalledWith({ password: 'Passwort123!' });
    const qr = page.root.querySelector('[role="img"]');
    expect(qr?.getAttribute('aria-label')).toBe('QR-Code für die Authenticator-App');
    expect(qr?.querySelector('svg')).not.toBeNull();
    expect(page.text()).toContain('Scannen nicht möglich?');
    expect(page.root.querySelector('code')?.textContent).toBe('JBSW Y3DP EHPK 3PXP JBSW Y3DP EHPK 3PXP');
    expect(page.errors).toEqual([]);
    page.unmount();
  });

  it('takes the key away with the QR code when the setup is cancelled', async () => {
    const page = await mountPage({ twoFactor: true }, enabled);
    await page.submit({ password: 'Passwort123!' });
    expect(page.root.querySelector('code')).not.toBeNull();

    page.button('Abbrechen')!.click();
    await page.settle();

    expect(page.root.querySelector('[role="img"]')).toBeNull();
    expect(page.root.querySelector('code')).toBeNull();
    expect(page.text()).not.toContain('Scannen nicht möglich?');
    page.unmount();
  });
});

describe('the 2FA disable form', () => {
  it('forgets the typed password when it is cancelled', async () => {
    // The password is the check that whoever disables 2FA is the account holder. Kept after "Abbrechen", it
    // would be filled in for the next person at the open session, who could then disable 2FA without knowing it.
    const page = await mountPage({ twoFactor: true }, undefined, { twoFactorEnabled: true });

    page.button('2FA deaktivieren')!.click();
    await page.settle();
    const typed = page.root.querySelector('input')!;
    typed.value = 'Passwort123!';
    typed.dispatchEvent(new Event('input'));
    await page.settle();

    page.button('Abbrechen')!.click();
    await page.settle();
    page.button('2FA deaktivieren')!.click();
    await page.settle();

    expect(page.root.querySelector('input')!.value).toBe('');
    expect(page.errors).toEqual([]);
    page.unmount();
  });
});

describe('turning 2FA on with the code by e-mail', () => {
  it('offers both ways while the API lists both', async () => {
    const page = await mountPage({ twoFactor: true, twoFactorMethods: ['otp', 'totp'] });

    expect(page.buttons()).toContain('Mit Authenticator-App aktivieren');
    expect(page.buttons()).toContain('Per E-Mail-Code aktivieren');
    expect(page.buttons()).not.toContain('2FA aktivieren');
    page.unmount();
  });

  it('keeps the single "2FA aktivieren" for the authenticator app while the API lists it alone', async () => {
    const page = await mountPage({ twoFactor: true, twoFactorMethods: ['totp'] });

    expect(page.buttons()).toContain('2FA aktivieren');
    expect(page.buttons()).not.toContain('Per E-Mail-Code aktivieren');
    page.unmount();
  });

  it('turns 2FA on through useLtAuth() with method otp and shows the backup codes of the answer, without a QR code', async () => {
    const page = await mountPage({ twoFactor: true, twoFactorMethods: ['otp', 'totp'] });

    page.button('Per E-Mail-Code aktivieren')!.click();
    await page.submit({ password: 'Passwort123!' });

    expect(page.enableWithAuth).toHaveBeenCalledWith({ method: 'otp', password: 'Passwort123!' });
    expect(page.enable).not.toHaveBeenCalled();
    expect(page.root.querySelector('[role="img"]')).toBeNull();
    expect(page.toasts.at(-1)).toMatchObject({ color: 'success', title: '2FA aktiviert' });
    expect(page.createOverlay).toHaveBeenCalledTimes(1);
    expect(page.createOverlay.mock.calls[0]?.[1]).toEqual({ props: { initialCodes: ['otp-backup-1', 'otp-backup-2'] } });
    expect(page.errors).toEqual([]);
    page.unmount();
  });

  it('opens no backup-code dialog for an answer without backup codes', async () => {
    // Better Auth's own `enable` with `method: 'otp'` answers `{ method: 'otp' }` alone.
    const page = await mountPage({ twoFactor: true, twoFactorMethods: ['otp'] }, undefined, { otpEnableAnswer: { data: { method: 'otp' }, error: null } });

    await page.submit({ password: 'Passwort123!' });

    expect(page.toasts.at(-1)).toMatchObject({ color: 'success', title: '2FA aktiviert' });
    expect(page.createOverlay).not.toHaveBeenCalled();
    page.unmount();
  });

  it('still sets up the authenticator app from its own button', async () => {
    const enabled = { data: { backupCodes: ['abc-123'], method: 'totp', totpURI: TOTP_URI }, error: null };
    const page = await mountPage({ twoFactor: true, twoFactorMethods: ['otp', 'totp'] }, enabled);

    page.button('Mit Authenticator-App aktivieren')!.click();
    await page.submit({ password: 'Passwort123!' });

    expect(page.enable).toHaveBeenCalledWith({ password: 'Passwort123!' });
    expect(page.enableWithAuth).not.toHaveBeenCalled();
    expect(page.root.querySelector('[role="img"]')).not.toBeNull();
    page.unmount();
  });

  it('offers the e-mail code alone, without the authenticator app, while the API lists only otp', async () => {
    // `betterAuth.twoFactor.totp: false`: enable with `method: 'totp'` is refused there.
    const page = await mountPage({ twoFactor: true, twoFactorMethods: ['otp'] });

    expect(page.buttons()).toContain('2FA aktivieren');
    expect(page.buttons()).not.toContain('Mit Authenticator-App aktivieren');
    expect(page.text()).toContain('per E-Mail');
    expect(page.text()).not.toContain('Authenticator');

    await page.submit({ password: 'Passwort123!' });

    expect(page.enableWithAuth).toHaveBeenCalledWith({ method: 'otp', password: 'Passwort123!' });
    expect(page.enable).not.toHaveBeenCalled();
    page.unmount();
  });

  it('shows German text when the API refuses', async () => {
    const page = await mountPage({ twoFactor: true, twoFactorMethods: ['otp'] }, undefined, {
      otpEnableAnswer: { data: null, error: { code: 'INVALID_PASSWORD', message: 'Invalid password' } },
    });

    await page.submit({ password: 'falsch' });

    expect(page.toasts.at(-1)).toEqual({ color: 'error', description: '2FA konnte nicht aktiviert werden', title: 'Fehler' });
    page.unmount();
  });
});
