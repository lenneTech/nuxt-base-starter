<script lang="ts" setup>
// ============================================================================
// Imports
// ============================================================================
import type { FormSubmitEvent } from '@nuxt/ui';
import type { InferOutput } from 'valibot';

import * as v from 'valibot';

// Auth client from @lenne.tech/nuxt-extensions
const authClient = useLtAuthClient();

// ============================================================================
// Props & Emits
// ============================================================================
interface Props {
  initialCodes?: string[];
}

const props = withDefaults(defineProps<Props>(), {
  initialCodes: () => [],
});

const emit = defineEmits<{
  close: [result?: unknown];
}>();

// ============================================================================
// Composables
// ============================================================================
const toast = useToast();
const { translateError } = useLtErrorTranslation();

// ============================================================================
// Variables
// ============================================================================
const loading = ref<boolean>(false);
const backupCodes = ref<string[]>(props.initialCodes);

const passwordSchema = v.object({
  password: v.pipe(v.string('Passwort ist erforderlich'), v.minLength(1, 'Passwort ist erforderlich')),
});

type PasswordSchema = InferOutput<typeof passwordSchema>;

// UForm validates this state against the schema before it submits; without it, it validates
// `undefined` and the button does nothing (tests/unit/uform-state-contract.test.ts).
const passwordState = reactive<{ password: string }>({ password: '' });

// ============================================================================
// Functions
// ============================================================================
async function copyBackupCodes(): Promise<void> {
  try {
    // The browser may refuse, and without HTTPS there is no `navigator.clipboard`.
    await navigator.clipboard.writeText(backupCodes.value.join('\n'));
  } catch {
    toast.add({
      color: 'error',
      description: 'Die Backup-Codes wurden nicht kopiert. Markiere sie und kopiere sie von Hand.',
      title: 'Fehler',
    });
    return;
  }

  toast.add({
    color: 'success',
    description: 'Backup-Codes wurden in die Zwischenablage kopiert',
    title: 'Kopiert',
  });
}

async function generateBackupCodes(payload: FormSubmitEvent<PasswordSchema>): Promise<void> {
  loading.value = true;

  try {
    const { data, error } = await authClient.twoFactor.generateBackupCodes({
      password: payload.data.password,
    });

    if (error) {
      toast.add({
        color: 'error',
        // With 2FA on, TWO_FACTOR_NOT_ENABLED means there are no backup codes to replace: Better Auth's own
        // `two-factor/enable` with `method: 'otp'` writes none (nest-server 12.20.1 adds them).
        description:
          error.code === 'TWO_FACTOR_NOT_ENABLED'
            ? 'Für dein Konto gibt es keine Backup-Codes. Du meldest dich mit dem Code aus der E-Mail an.'
            : errorText(error.message, translateError, 'Backup-Codes konnten nicht generiert werden'),
        title: 'Fehler',
      });
      return;
    }

    backupCodes.value = data?.backupCodes ?? [];
  } finally {
    loading.value = false;
  }
}

function handleClose(): void {
  emit('close');
}
</script>

<template>
  <UModal title="Backup-Codes" :close="{ onClick: handleClose }">
    <template #body>
      <div class="space-y-4">
        <div class="flex items-center gap-3">
          <UIcon name="i-lucide-key" class="size-6 shrink-0 text-warning" />
          <p class="text-sm text-muted">Bewahre diese Codes sicher auf. Jeder Code kann nur einmal verwendet werden.</p>
        </div>

        <template v-if="backupCodes.length > 0">
          <div class="grid grid-cols-2 gap-2 rounded-lg bg-muted/50 p-4 font-mono text-sm">
            <span v-for="code in backupCodes" :key="code">{{ code }}</span>
          </div>
        </template>

        <template v-else>
          <UForm :schema="passwordSchema" :state="passwordState" class="space-y-4" @submit="generateBackupCodes">
            <UFormField label="Passwort" name="password">
              <UInput v-model="passwordState.password" name="password" type="password" placeholder="Dein Passwort" autocomplete="current-password" />
            </UFormField>
            <UButton type="submit" block :loading="loading"> Neue Backup-Codes generieren </UButton>
          </UForm>
        </template>
      </div>
    </template>

    <template #footer>
      <div class="flex justify-end gap-3">
        <UButton v-if="backupCodes.length > 0" variant="outline" icon="i-lucide-copy" @click="copyBackupCodes"> Codes kopieren </UButton>
        <UButton color="neutral" variant="outline" @click="handleClose"> Schließen </UButton>
      </div>
    </template>
  </UModal>
</template>
