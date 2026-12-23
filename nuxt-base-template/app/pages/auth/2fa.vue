<script setup lang="ts">
// ============================================================================
// Imports
// ============================================================================
import type { FormSubmitEvent } from '@nuxt/ui';
import type { InferOutput } from 'valibot';

import * as v from 'valibot';

// ============================================================================
// Composables
// ============================================================================
const toast = useToast();
const { translateError } = useLtErrorTranslation();
const { features, twoFactor, twoFactorMethods } = useLtAuth();
const route = useRoute();

// ============================================================================
// Computed
// ============================================================================
/**
 * Where to go once the second factor is accepted.
 *
 * This page completes a sign-in that STARTED on `/auth/login`, so it owns the final
 * navigation — and therefore the deep link. It used to navigate to `/app`
 * unconditionally, which meant every 2FA-enabled account lost the target that
 * `auth.global` had recorded, while accounts without 2FA kept it. `login.vue` now
 * forwards `?redirect=` here; this reads it back through the same validator the
 * other consumers use.
 */
const redirectTarget = computed(() => safeRedirectTarget(route.query.redirect));

/**
 * The second factors this sign-in can be finished with: what the sign-in answer named for this user
 * (nest-server 12.20.1, nuxt-extensions 4.1.3), never what the API offers at all. A user with an
 * authenticator app gets no mail, so offering them the code by e-mail would leave them waiting
 * (`app/utils/two-factor-methods.ts`). After a reload the answer is gone from memory and what this tab
 * remembered of it stands in (`app/utils/two-factor-memory.ts`).
 */
const methods = computed(() => signInTwoFactorMethods(twoFactorMethods.value.length > 0 ? twoFactorMethods.value : rememberedMethods.value, features.value.twoFactorMethods));

/** The factor in use: the one the user picked, else the authenticator app where it is named. */
const method = computed<'otp' | 'totp'>(() => pickedMethod.value ?? (methods.value.includes('totp') ? 'totp' : 'otp'));

/** The other factor named for this sign-in, offered as a switch. */
const otherMethod = computed<'otp' | 'totp' | undefined>(() => methods.value.find((candidate) => candidate !== method.value));

/** A code by e-mail has to be requested first; until then there is nothing to type in. */
const awaitingOtp = computed<boolean>(() => !useBackupCode.value && method.value === 'otp' && !otpSent.value);

const hint = computed<string>(() => {
  if (useBackupCode.value) {
    return 'Gib einen deiner Backup-Codes ein';
  }
  if (method.value === 'totp') {
    return 'Gib den 6-stelligen Code aus deiner Authenticator-App ein';
  }
  return otpSent.value ? 'Gib den Code aus der E-Mail ein' : 'Lass dir einen Code an deine E-Mail-Adresse schicken';
});

const codeLabel = computed<string>(() => {
  if (useBackupCode.value) {
    return 'Backup-Code';
  }
  return method.value === 'otp' ? 'E-Mail-Code' : 'Authentifizierungscode';
});

// ============================================================================
// Page Meta
// ============================================================================
definePageMeta({
  layout: 'slim',
});

useHead({
  title: 'Zwei-Faktor-Bestätigung',
});

// ============================================================================
// Variables
// ============================================================================
const loading = ref<boolean>(false);
const useBackupCode = ref<boolean>(false);
const pickedMethod = ref<'otp' | 'totp' | null>(null);
/** The factors this tab remembered of the pending sign-in, filled after a reload only. */
const rememberedMethods = ref<string[]>([]);
const otpSent = ref<boolean>(false);
const sendingOtp = ref<boolean>(false);

// Form state for UForm
const formState = reactive({ code: '' });

const schema = v.object({
  code: v.pipe(v.string('Code ist erforderlich'), v.minLength(6, 'Code muss mindestens 6 Zeichen haben')),
});

type Schema = InferOutput<typeof schema>;

/**
 * Better Auth's refusals of the second factor that are not a wrong code. They carry no `#…_0000:`
 * marker, so `errorText` alone would show each as "Code ungültig", and the user would retry a code
 * that cannot work. `restart`: the challenge is spent, only a new sign-in starts another one.
 */
const TWO_FACTOR_REFUSALS: Record<string, { restart: boolean; text: string }> = {
  ACCOUNT_TEMPORARILY_LOCKED: {
    restart: false,
    text: 'Zu viele Fehlversuche. Die Bestätigung ist für einige Minuten gesperrt, bitte versuche es später erneut.',
  },
  INVALID_TWO_FACTOR_COOKIE: { restart: true, text: 'Die Bestätigung ist abgelaufen. Bitte melde dich erneut an.' },
  TOO_MANY_ATTEMPTS_REQUEST_NEW_CODE: { restart: true, text: 'Zu viele Versuche mit diesem Code. Bitte melde dich erneut an.' },
};

/**
 * The refusals that mean something else for a code by e-mail. verify-otp counts the attempts per code,
 * not per sign-in as verify-totp does, so after five wrong tries, or once the code expired (three
 * minutes by default), a new code works within the same sign-in.
 */
const EMAIL_CODE_REFUSALS: Record<string, { restart: boolean; text: string }> = {
  OTP_HAS_EXPIRED: { restart: false, text: 'Der Code ist abgelaufen. Fordere einen neuen Code an.' },
  TOO_MANY_ATTEMPTS_REQUEST_NEW_CODE: { restart: false, text: 'Zu viele Versuche mit diesem Code. Fordere einen neuen Code an.' },
};

/**
 * Better Auth's own `two-factor/enable` with `method: 'otp'` writes no backup codes (nest-server 12.20.1
 * adds them), so verify-backup-code refuses every code of a user who switched the code by e-mail on there.
 */
const BACKUP_CODE_REFUSALS: Record<string, { restart: boolean; text: string }> = {
  BACKUP_CODES_NOT_ENABLED: { restart: false, text: 'Für dein Konto gibt es keine Backup-Codes. Melde dich mit dem Code aus der E-Mail an.' },
};

// ============================================================================
// Lifecycle Hooks
// ============================================================================
// After mount, not during setup: the server renders the page without the memory, and the first client
// render has to match it.
onMounted(() => {
  if (twoFactorMethods.value.length > 0) {
    rememberPendingTwoFactor(twoFactorMethods.value);
    return;
  }

  const pending = recallPendingTwoFactor();
  if (!pending) {
    return;
  }
  rememberedMethods.value = pending.methods;
  // The mailed code is still good, and requesting another one would void it: straight to the code field.
  if (pending.otpRequested && pending.methods.includes('otp')) {
    pickedMethod.value = 'otp';
    otpSent.value = true;
  }
});

// ============================================================================
// Functions
// ============================================================================
/** What a refusal of the second factor means for the factor in use. */
function refusalOf(code: string | undefined): undefined | { restart: boolean; text: string } {
  if (!code) {
    return undefined;
  }
  if (useBackupCode.value) {
    return BACKUP_CODE_REFUSALS[code] ?? TWO_FACTOR_REFUSALS[code];
  }
  return (method.value === 'otp' ? EMAIL_CODE_REFUSALS[code] : undefined) ?? TWO_FACTOR_REFUSALS[code];
}

async function onSubmit(payload: FormSubmitEvent<Schema>): Promise<void> {
  loading.value = true;

  try {
    // The helpers of nuxt-extensions 1.26.0 complete the sign-in: on the session cookie (with a JWT
    // from `/iam/token` only while `/iam/features` reports `jwt: true`, nuxt-extensions 4.1.0), or with
    // the JWT the API answers in the JWT mode. They never store the
    // opaque session token nest-server 12.6.0 puts into the answer, the credential the httpOnly
    // cookie keeps away from scripts, and `lt-jwt-token` takes nothing but a JWT. `verifyOtp`
    // (nuxt-extensions 4.1.3) does the same for the code by e-mail.
    const verify = useBackupCode.value ? twoFactor.verifyBackupCode : method.value === 'otp' ? twoFactor.verifyOtp : twoFactor.verifyTotp;
    const { error } = (await verify({ code: payload.data.code })) as { error?: null | { code?: string; message?: string } };

    if (error) {
      const refusal = refusalOf(error.code);
      toast.add({
        color: 'error',
        description: refusal?.text ?? errorText(error.message, translateError, useBackupCode.value ? 'Backup-Code ungültig' : 'Code ungültig'),
        title: 'Bestätigung fehlgeschlagen',
      });
      if (refusal?.restart) {
        forgetPendingTwoFactor();
        await navigateTo({ path: '/auth/login', query: { redirect: redirectTarget.value } });
      }
      return;
    }

    // Signed in: a later visit after the session expired may try the silent sign-in again
    // (app/utils/social-sign-in.ts).
    socialSignInMarks.clear();
    forgetPendingTwoFactor();
    await navigateTo(redirectTarget.value);
  } finally {
    loading.value = false;
  }
}

/**
 * Mails a code for this sign-in (`POST /iam/two-factor/send-otp`). Each request replaces the code
 * mailed before, so the field is emptied.
 */
async function sendOtp(): Promise<void> {
  sendingOtp.value = true;

  try {
    const { error } = (await twoFactor.sendOtp()) as { error?: null | { code?: string; message?: string } };

    if (error) {
      // Only the sign-in itself can have expired here; the code-specific refusals come from verify-otp.
      const refusal = error.code ? TWO_FACTOR_REFUSALS[error.code] : undefined;
      toast.add({
        color: 'error',
        description: refusal?.text ?? errorText(error.message, translateError, 'Der Code konnte nicht gesendet werden. Bitte versuche es gleich noch einmal.'),
        title: 'Code nicht gesendet',
      });
      if (refusal?.restart) {
        forgetPendingTwoFactor();
        await navigateTo({ path: '/auth/login', query: { redirect: redirectTarget.value } });
      }
      return;
    }

    // "Angefordert", not "gesendet": send-otp answers `{ status: true }` also when it mails nothing (a
    // locked account, nest-server 12.20.1), and the page cannot tell the two apart.
    formState.code = '';
    toast.add({
      color: 'success',
      description: 'Schau in dein E-Mail-Postfach. Der Code ist nur wenige Minuten gültig.',
      title: otpSent.value ? 'Neuer Code angefordert' : 'Code angefordert',
    });
    otpSent.value = true;
    rememberOtpRequested();
  } finally {
    sendingOtp.value = false;
  }
}

/** Switches to the other factor named for this sign-in; the code by e-mail is sent right away. */
async function switchMethod(next: 'otp' | 'totp'): Promise<void> {
  pickedMethod.value = next;
  formState.code = '';
  if (next === 'otp' && !otpSent.value) {
    await sendOtp();
  }
}

function toggleBackupCode(): void {
  useBackupCode.value = !useBackupCode.value;
  formState.code = '';
}
</script>

<template>
  <UPageCard class="w-md" variant="naked">
    <div class="flex flex-col gap-6">
      <div class="flex flex-col items-center gap-2">
        <UIcon name="i-lucide-shield-check" class="size-12 text-primary" />
        <h1 class="text-xl font-semibold">Zwei-Faktor-Authentifizierung</h1>
        <p class="text-center text-sm text-muted">{{ hint }}</p>
      </div>

      <UButton v-if="awaitingOtp" block :loading="sendingOtp" @click="sendOtp"> Code per E-Mail senden </UButton>

      <!-- Mounted anew once the code is sent: the field takes the focus the vanished send button had. -->
      <UForm v-else :schema="schema" :state="formState" class="flex flex-col gap-4" @submit="onSubmit">
        <UFormField :label="codeLabel" name="code">
          <UInput
            v-model="formState.code"
            :placeholder="useBackupCode ? 'Backup-Code eingeben' : '000000'"
            size="lg"
            class="text-center font-mono text-lg tracking-widest"
            autocomplete="one-time-code"
            :autofocus="otpSent"
          />
        </UFormField>

        <UButton type="submit" block :loading="loading"> Verifizieren </UButton>
      </UForm>

      <div class="flex flex-col items-center gap-2">
        <UButton v-if="!useBackupCode && method === 'otp' && otpSent" variant="link" color="neutral" :loading="sendingOtp" @click="sendOtp"> Code erneut senden </UButton>

        <UButton v-if="!useBackupCode && otherMethod" variant="link" color="neutral" :loading="sendingOtp" @click="switchMethod(otherMethod)">
          {{ otherMethod === 'otp' ? 'Code per E-Mail senden' : 'Authenticator-Code verwenden' }}
        </UButton>

        <UButton variant="link" color="neutral" @click="toggleBackupCode">
          {{ useBackupCode ? (method === 'otp' ? 'E-Mail-Code verwenden' : 'Authenticator-Code verwenden') : 'Backup-Code verwenden' }}
        </UButton>

        <ULink to="/auth/login" class="text-sm text-muted hover:text-primary"> Zurück zur Anmeldung </ULink>
      </div>
    </div>
  </UPageCard>
</template>
