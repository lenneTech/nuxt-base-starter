/**
 * Mounts the real app/components/Modal/ModalBackupCodes.vue and pins its error texts and the copy button.
 *
 * WHAT IT PINS
 *
 * The dialog shows German text for a refused request, never Better Auth's English message. One refusal
 * gets its own text: `two-factor/enable` with `method: 'otp'` (nest-server 12.20.1, code by e-mail)
 * writes no backup codes (better-auth 1.7), so `generate-backup-codes` answers `TWO_FACTOR_NOT_ENABLED`
 * for such a user although 2FA is on. "Backup-Codes anzeigen" on `/app/settings/security` is offered to
 * every user with 2FA, because the page cannot tell the two kinds apart, so the dialog says what it means.
 *
 * The copy button reports "Kopiert" only once the codes are in the clipboard. The browser may refuse, and on
 * a page without HTTPS there is no `navigator.clipboard` at all; whoever then closes the dialog believes the
 * codes are saved and has none.
 *
 * HOW
 *
 * There is no Nuxt environment in this suite, so the auto-imports are provided as globals, and the Nuxt
 * UI components are stubs. The UForm stub validates with the dialog's own schema before it emits `submit`.
 */
import * as v from 'valibot';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { createApp, defineComponent, h, nextTick, reactive, ref, type PropType } from 'vue';

import ModalBackupCodes from '~/components/Modal/ModalBackupCodes.vue';
import { errorText } from '~/utils/error-text';

const PASSWORD_WRONG_DE = 'Das Passwort ist falsch.';

async function settle(): Promise<void> {
  for (let i = 0; i < 3; i++) {
    await new Promise((resolve) => setTimeout(resolve));
    await nextTick();
  }
}

async function mountModal(answer: unknown) {
  const generateBackupCodes = vi.fn(async () => answer);
  const toasts: Array<{ color: string; description: string; title: string }> = [];
  const submits: Array<(data: Record<string, string>) => Promise<void>> = [];

  vi.stubGlobal('ref', ref);
  vi.stubGlobal('reactive', reactive);
  vi.stubGlobal('useLtAuthClient', () => ({ twoFactor: { generateBackupCodes } }));
  vi.stubGlobal('useToast', () => ({ add: (toast: { color: string; description: string; title: string }) => toasts.push(toast) }));
  vi.stubGlobal('useLtErrorTranslation', () => ({ translateError: (message: string) => (message.startsWith('#LTNS_0002:') ? PASSWORD_WRONG_DE : message) }));
  vi.stubGlobal('errorText', errorText);

  const app = createApp(ModalBackupCodes);
  const slotted = (tag: string) =>
    defineComponent({
      setup:
        (_, { slots }) =>
        () =>
          h(tag, slots.default?.()),
    });
  app.component(
    'UModal',
    defineComponent({
      setup:
        (_, { slots }) =>
        () =>
          h('div', [slots.body?.(), slots.footer?.()]),
    }),
  );
  app.component('UIcon', defineComponent({ render: () => null }));
  app.component('UFormField', slotted('label'));
  app.component('UInput', defineComponent({ render: () => h('input') }));
  app.component('UButton', slotted('button'));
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

  return {
    copy: async () => {
      [...root.querySelectorAll('button')].find((button) => button.textContent?.includes('Codes kopieren'))!.click();
      await settle();
    },
    errors,
    generateBackupCodes,
    submit: (password = 'Passwort123!') => submits.at(-1)!({ password }),
    text: () => root.textContent ?? '',
    toasts,
    unmount: () => app.unmount(),
  };
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('backup-code dialog error texts', () => {
  it('says that an account on the code by e-mail has no backup codes', async () => {
    const modal = await mountModal({ data: null, error: { code: 'TWO_FACTOR_NOT_ENABLED', message: 'Two factor authentication is not enabled' } });

    await modal.submit();

    expect(modal.generateBackupCodes).toHaveBeenCalledWith({ password: 'Passwort123!' });
    expect(modal.toasts.at(-1)?.description).toContain('keine Backup-Codes');
    expect(modal.errors).toEqual([]);
    modal.unmount();
  });

  it('translates a message with an error code', async () => {
    const modal = await mountModal({ data: null, error: { message: '#LTNS_0002: Invalid password' } });

    await modal.submit();

    expect(modal.toasts.at(-1)?.description).toBe(PASSWORD_WRONG_DE);
    modal.unmount();
  });

  it('shows German text for an English message of Better Auth', async () => {
    const modal = await mountModal({ data: null, error: { code: 'INVALID_PASSWORD', message: 'Invalid password' } });

    await modal.submit();

    expect(modal.toasts.at(-1)).toEqual({ color: 'error', description: 'Backup-Codes konnten nicht generiert werden', title: 'Fehler' });
    modal.unmount();
  });

  it('shows the new codes', async () => {
    const modal = await mountModal({ data: { backupCodes: ['abcde-12345', 'fghij-67890'] }, error: null });

    await modal.submit();

    expect(modal.text()).toContain('abcde-12345');
    expect(modal.toasts).toEqual([]);
    modal.unmount();
  });
});

describe('backup-code dialog copy button', () => {
  const CODES = { data: { backupCodes: ['abcde-12345', 'fghij-67890'] }, error: null };

  function stubClipboard(clipboard: undefined | { writeText: (text: string) => Promise<void> }): void {
    vi.stubGlobal('navigator', { clipboard });
  }

  it('reports the copy only once the clipboard has the codes', async () => {
    let finish = (): void => {};
    const writeText = vi.fn((_text: string) => new Promise<void>((resolve) => (finish = resolve)));
    stubClipboard({ writeText });
    const modal = await mountModal(CODES);
    await modal.submit();

    await modal.copy();
    expect(writeText).toHaveBeenCalledWith('abcde-12345\nfghij-67890');
    expect(modal.toasts).toEqual([]);

    finish();
    await settle();
    expect(modal.toasts).toEqual([{ color: 'success', description: 'Backup-Codes wurden in die Zwischenablage kopiert', title: 'Kopiert' }]);
    modal.unmount();
  });

  it.each([
    ['the browser refuses', { writeText: () => Promise.reject(new DOMException('Write permission denied.', 'NotAllowedError')) }],
    ['the page has no clipboard (no HTTPS)', undefined],
  ])('shows an error and keeps the codes when %s', async (_case, clipboard) => {
    stubClipboard(clipboard);
    const modal = await mountModal(CODES);
    await modal.submit();

    await modal.copy();

    expect(modal.toasts.map((toast) => toast.color)).toEqual(['error']);
    expect(modal.toasts[0]?.description).toContain('nicht kopiert');
    expect(modal.text()).toContain('abcde-12345');
    expect(modal.errors).toEqual([]);
    modal.unmount();
  });
});
