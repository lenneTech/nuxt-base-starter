<script setup lang="ts">
// ============================================================================
// Admin: AI budget limits (per user/tenant token & prompt caps).
// ============================================================================
import type { LtAiBudgetLimit } from '@lenne.tech/nuxt-extensions';
import type { TableColumn } from '@nuxt/ui';

useHead({ title: 'KI-Budgets' });
definePageMeta({ ssr: false });

const admin = useLtAiAdmin();
const confirm = useLtConfirm();
const toast = useToast();

const limits = ref<LtAiBudgetLimit[]>([]);
const loading = ref(false);
const loadError = ref<unknown>();
// All limits are here, so the browser searches and sorts. With many rows, let the API do it: `fetch`
const list = useLtList<LtAiBudgetLimit>({ data: limits, error: loadError, loading, searchKeys: ['scope', 'refId', 'period'], sort: { column: 'refId', direction: 'asc' } });
const saving = ref(false);

const scopeItems = [
  { label: 'Nutzer', value: 'user' },
  { label: 'Tenant', value: 'tenant' },
];
const periodItems = [
  { label: 'Tag', value: 'day' },
  { label: 'Monat', value: 'month' },
  { label: 'Ohne Reset', value: 'none' },
];

// Search and sort use what the columns show, not the raw value
const columns: TableColumn<LtAiBudgetLimit>[] = [
  { accessorFn: (limit) => labelOf(scopeItems, limit.scope), enableSorting: true, header: 'Bereich', id: 'scope' },
  { accessorKey: 'refId', enableSorting: true, header: 'Referenz-ID' },
  { accessorFn: (limit) => limit.maxTokens || Number.MAX_SAFE_INTEGER, cell: ({ row }) => amount(row.original.maxTokens), enableSorting: true, header: 'Tokens', id: 'maxTokens' },
  {
    accessorFn: (limit) => limit.maxPrompts || Number.MAX_SAFE_INTEGER,
    cell: ({ row }) => amount(row.original.maxPrompts),
    enableSorting: true,
    header: 'Anfragen',
    id: 'maxPrompts',
  },
  { accessorFn: (limit) => labelOf(periodItems, limit.period), enableSorting: true, header: 'Zeitraum', id: 'period' },
  { header: '', id: 'actions' },
];

const form = reactive<LtAiBudgetLimit>({ maxPrompts: undefined, maxTokens: undefined, period: 'day', refId: '', scope: 'user' });

onMounted(load);

async function load(): Promise<void> {
  loading.value = true;
  try {
    limits.value = await admin.listBudgetLimits();
    loadError.value = undefined;
  } catch (err) {
    loadError.value = err;
  } finally {
    loading.value = false;
  }
}

async function create(): Promise<void> {
  if (!form.refId.trim()) {
    toast.add({ color: 'error', description: 'Bitte eine Referenz-ID (Nutzer-/Tenant-ID) angeben.', title: 'Fehler' });
    return;
  }
  saving.value = true;
  try {
    await admin.createBudgetLimit({ ...form });
    toast.add({ color: 'success', description: 'Budget gespeichert.', title: 'Erfolg' });
    form.refId = '';
    form.maxTokens = undefined;
    form.maxPrompts = undefined;
    await load();
  } catch (err) {
    toast.add({ color: 'error', description: (err as Error).message, title: 'Fehler' });
  } finally {
    saving.value = false;
  }
}

async function remove(limit: LtAiBudgetLimit): Promise<void> {
  if (!limit.id) {
    return;
  }
  if (
    !(await confirm({
      color: 'error',
      confirmLabel: 'Löschen',
      description: 'Danach gilt für Nutzer oder Tenant kein eigenes Limit mehr.',
      title: `Limit für ${limit.refId} löschen?`,
    }))
  ) {
    return;
  }
  try {
    await admin.deleteBudgetLimit(limit.id);
    toast.add({ color: 'success', description: 'Budget gelöscht.', title: 'Erfolg' });
    await load();
  } catch (err) {
    toast.add({ color: 'error', description: (err as Error).message, title: 'Fehler' });
  }
}

function amount(value?: number): string {
  return value ? value.toLocaleString('de-DE') : 'unbegrenzt';
}

function labelOf(items: { label: string; value: string }[], value?: string): string {
  return items.find((item) => item.value === value)?.label ?? '';
}
</script>

<template>
  <div class="mx-auto px-4 max-w-4xl space-y-6">
    <div>
      <h1 class="text-2xl font-bold">KI-Budgets</h1>
      <p class="text-muted">Token- und Anfrage-Limits pro Nutzer oder Tenant (0/leer = unbegrenzt).</p>
    </div>

    <UCard>
      <template #header><h2 class="font-semibold">Neues Limit</h2></template>
      <div class="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <UFormField label="Bereich"><USelectMenu v-model="form.scope" :items="scopeItems" value-key="value" /></UFormField>
        <UFormField label="Zeitraum"><USelectMenu v-model="form.period" :items="periodItems" value-key="value" /></UFormField>
        <UFormField label="Referenz-ID (Nutzer/Tenant)" class="sm:col-span-2"><UInput v-model="form.refId" placeholder="ObjectId" /></UFormField>
        <UFormField label="Max. Tokens"><UInput v-model.number="form.maxTokens" type="number" placeholder="unbegrenzt" /></UFormField>
        <UFormField label="Max. Anfragen"><UInput v-model.number="form.maxPrompts" type="number" placeholder="unbegrenzt" /></UFormField>
      </div>
      <template #footer><UButton icon="i-lucide-plus" :loading="saving" @click="create"> Limit anlegen </UButton></template>
    </UCard>

    <UCard>
      <template #header><h2 class="font-semibold">Bestehende Limits</h2></template>
      <LtDataTable caption="Bestehende Limits" :columns="columns" :labels="{ empty: 'Keine Limits konfiguriert.' }" :list="list">
        <template #error="{ error }">
          {{ (error as Error).message }}
          <UButton color="neutral" label="Erneut versuchen" size="sm" variant="outline" @click="load" />
        </template>
        <template #actions-cell="{ row }">
          <UButton size="sm" variant="ghost" color="error" icon="i-lucide-trash" :aria-label="`Limit für ${row.original.refId} löschen`" @click="remove(row.original)" />
        </template>
      </LtDataTable>
    </UCard>
  </div>
</template>
