/**
 * Every page that deletes asks first (`useLtConfirm`, nuxt-extensions 4.1.6).
 *
 * Up to 4.1.5 one click on the bin deleted at once: an AI connection, a budget, a template, a passkey.
 * Mounts the real pages with one record, answers "no", and expects no delete request; then "yes".
 */
import { afterEach, describe, expect, it, vi } from 'vitest';
import { computed, createApp, defineComponent, h, nextTick, onMounted, reactive, ref, type Component } from 'vue';

import BudgetsPage from '../../../app/pages/app/admin/ai/budgets.vue';
import ConnectionsPage from '../../../app/pages/app/admin/ai/connections.vue';
import PreferencesPage from '../../../app/pages/app/admin/ai/preferences.vue';
import PromptHintsPage from '../../../app/pages/app/admin/ai/prompt-hints.vue';

const settle = async () => {
  await new Promise((resolve) => setTimeout(resolve));
  await nextTick();
};

async function mountPage(page: Component, answer: boolean) {
  const confirm = vi.fn(async (_options: { color?: string; title: string }) => answer);
  const deleted = vi.fn(async (_id: string) => {});
  const admin = {
    deleteBudgetLimit: deleted,
    deleteConnection: deleted,
    deletePreference: deleted,
    deletePromptHint: deleted,
    listBudgetLimits: async () => [{ id: '1', period: 'day', refId: 'ref-1', scope: 'user' }],
    listConnections: async () => [{ id: '1', name: 'Mistral' }],
    listPreferences: async () => [{ connectionId: '1', id: '1', refId: 'ref-1', scope: 'user' }],
    listPromptHints: async () => [{ content: 'Hinweis', id: '1', status: 'approved' }],
  };
  for (const [name, value] of Object.entries({ computed, onMounted, reactive, ref })) vi.stubGlobal(name, value);
  vi.stubGlobal('definePageMeta', vi.fn());
  vi.stubGlobal('useHead', vi.fn());
  vi.stubGlobal('useLtAiAdmin', () => admin);
  vi.stubGlobal('useLtConfirm', () => confirm);
  vi.stubGlobal('useLtList', (options: unknown) => options);
  vi.stubGlobal('useOverlay', () => ({ create: vi.fn() }));
  vi.stubGlobal('useToast', () => ({ add: vi.fn() }));

  const app = createApp(page);
  const slots = defineComponent({
    setup:
      (_, { slots: given }) =>
      () =>
        h('div', [given.header?.(), given.default?.(), given.footer?.()]),
  });
  for (const name of ['UBadge', 'UCard', 'UFormField', 'UTooltip']) app.component(name, slots);
  for (const name of ['UCheckbox', 'UIcon', 'UInput', 'USelectMenu', 'USwitch', 'UTextarea']) app.component(name, { render: () => null });
  app.component(
    'UButton',
    defineComponent({
      setup:
        (_, { slots: given }) =>
        () =>
          h('button', given.default?.()),
    }),
  );
  // Renders the cells the page provides, which is where its delete button is
  app.component(
    'LtDataTable',
    defineComponent({
      props: { list: { required: true, type: Object } },
      setup:
        (props, { slots: given }) =>
        () =>
          h(
            'div',
            (props.list as { data: { value: object[] } }).data.value.map((original) => given['actions-cell']?.({ row: { original } })),
          ),
    }),
  );
  const host = document.createElement('div');
  app.mount(host);
  await settle();
  host.querySelector<HTMLButtonElement>('button[icon="i-lucide-trash"]')!.click();
  await settle();
  app.unmount();
  return { confirm, deleted };
}

afterEach(() => vi.unstubAllGlobals());

describe.each([
  ['budgets', BudgetsPage],
  ['connections', ConnectionsPage],
  ['preferences', PreferencesPage],
  ['prompt hints', PromptHintsPage],
])('%s', (_name, page) => {
  it('deletes nothing without a yes', async () => {
    const { confirm, deleted } = await mountPage(page, false);
    expect(confirm).toHaveBeenCalledOnce();
    expect(confirm.mock.calls[0]![0].color).toBe('error');
    expect(deleted).not.toHaveBeenCalled();
  });

  it('deletes after a yes', async () => {
    const { deleted } = await mountPage(page, true);
    expect(deleted).toHaveBeenCalledExactlyOnceWith('1');
  });
});
