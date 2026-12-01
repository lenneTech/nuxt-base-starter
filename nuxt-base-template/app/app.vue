<script setup lang="ts">
// ============================================================================
// Imports
// ============================================================================
import { de } from '@nuxt/ui/locale';

// ============================================================================
// Composables
// ============================================================================
const appConfig: ReturnType<typeof useAppConfig> = useAppConfig();
const siteConfig = useSiteConfig();

// ============================================================================
// Form defaults
// ============================================================================
// Every UForm (also the one inside UAuthForm) validates on input only: an error appears on submit and,
// once the user has left the field, goes while they type. Nuxt UI's default also validates on `blur`
// and `change`. Then an error shown by Enter on an empty field stayed while the user typed (input
// validation waits for a first blur), and the mousedown on the submit button blurred the field: the
// error line went, the button moved up before mouseup, and the click landed beside it. The first click
// did nothing (measured 2026-12-01 on /app/settings/security; step 4 of auth-lifecycle.spec.ts).
// A form that wants feedback on blur after all sets `validate-on` itself, which wins over this default.
const themeDefaults = { form: { validateOn: ['input' as const] } };

// ============================================================================
// Head
// ============================================================================
// nuxt-seo-utils appends the site name to every title — including the default
// title, which IS the site name, so a page without its own title read
// "Nuxt Base Starter | Nuxt Base Starter" in the tab and every bookmark. Its
// template has low priority, so this one replaces it. It returns template params
// rather than a finished string, so a separator set in `site` still applies.
useHead({
  titleTemplate: (title?: null | string): string => (!title || title === siteConfig.name ? '%siteName' : '%s %separator %siteName'),
});
</script>

<template>
  <!-- `locale`: Nuxt UI's own texts ("Schließen", "Passwort anzeigen", empty
       states) in German like the rest of the UI. Without it they are English,
       and a screen reader announces German pages with English control names. -->
  <!-- UTheme outside UApp, so the forms in overlays (useOverlay renders them inside UApp) get the defaults too. -->
  <UTheme :props="themeDefaults">
    <UApp :locale="de" :toaster="appConfig.toaster">
      <NuxtLoadingIndicator color="var(--ui-primary)" :height="2" />
      <NuxtLayout>
        <NuxtPage />
      </NuxtLayout>
    </UApp>
  </UTheme>
</template>
