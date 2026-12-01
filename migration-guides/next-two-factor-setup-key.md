# Migration Guide: next — the 2FA setup works without scanning the QR code

A change to one page plus a new helper. The API does not change.

**Up to now, only someone who could scan the QR code could set up two-factor authentication.**
`/app/settings/security` put the SVG from `QRCode.toString()` into the page via `v-html`, without a
role and without a name, so a screen reader skipped it. The key behind the code appeared nowhere as
text. Nobody who could not scan got any further: not a screen-reader user, not someone with the
authenticator on the same computer, not someone using a password manager on the desktop. A
browser walk-through in a project generated from the starter found it.

**Now the QR code has a name and the key appears below it.** The code's container carries
`role="img"` and `aria-label="QR-Code für die Authenticator-App"`. Below it, the page shows "Scannen
nicht möglich? Gib diesen Schlüssel in deiner App ein:" and the key in blocks of four.
`totpSecretOf()` (`app/utils/two-factor-setup.ts`) reads it from the `secret` parameter of the
`totpURI` that Better Auth returns from `twoFactor.enable`. The key is the same secret the QR code
already puts on the screen, so showing it exposes nothing new. "Abbrechen" removes the key together
with the QR code.

Measured against nest-server-starter 12.12.0: in `tests/e2e/auth-lifecycle.spec.ts`, step 4 now
sets up 2FA with the key as the page shows it, and step 5 signs in with it (10 of 10 steps green).

| Project                                     | What to do                                 |
| ------------------------------------------- | ------------------------------------------ |
| Has the starter's 2FA setup on its own page | Steps 1 and 2                              |
| Also has the starter's unit and E2E tests   | Step 3 as well                             |
| Has its own 2FA setup                       | The same check: named QR code, key as text |

## Upgrade steps (existing project)

In an `lt fullstack` monorepo, the steps happen in `projects/app/`. Vendor mode changes nothing
here: the page, the helper and the tests are project code, and the tests import through `~`.

### 1. The helper

Take over from the starter:

- `app/utils/two-factor-setup.ts` (`totpSecretOf()`, auto-imported)
- `tests/unit/utils/two-factor-setup.test.ts`

### 2. The page

In `app/pages/app/settings/security.vue`, next to `totpUri`:

```ts
/** The key of the QR code as text, for whoever cannot scan it (`app/utils/two-factor-setup.ts`). */
const totpSecret = computed<string>(() => totpSecretOf(totpUri.value));
```

In the template, give the QR code's container a role and a name, and put the key below it:

```html
<div v-if="qrCodeSvg" class="rounded-lg bg-white p-2" role="img" aria-label="QR-Code für die Authenticator-App" v-html="qrCodeSvg" />
```

```html
<p v-if="totpSecret" class="text-center text-sm text-muted">
  Scannen nicht möglich? Gib diesen Schlüssel in deiner App ein:
  <code class="mt-1 block font-mono text-base text-highlighted select-all">{{ totpSecret }}</code>
</p>
```

Do not add `break-all` to the `<code>`: it lets a line break fall between any two characters, which
would split the blocks of four. No block is longer than four characters, so the line wraps at the
spaces.

`resetTotpSetup()` already clears `totpUri`, so cancelling removes the key without any further
change.

In the same file, "Abbrechen" in the "2FA deaktivieren" form kept the typed password. Whoever opened
the form next at the same session found it filled in and could turn 2FA off without knowing the
password, which is the one check that the account holder is the one doing it. Close the form through
one function that forgets the password, after success and on cancel alike:

```ts
function closeDisable2FA(): void {
  show2FADisable.value = false;
  disable2FAForm.password = '';
}
```

Call it at the end of `disable2FA()` in place of the two lines that did the same, and on the button:

```html
<UButton variant="outline" color="neutral" @click="closeDisable2FA"> Abbrechen </UButton>
```

### 3. The tests (optional)

- `tests/unit/pages/settings-security-features.test.ts` (in the starter since 4.0.7): take over the
  starter's file, or add its `describe('the 2FA setup works without scanning the QR code')` and
  `describe('the 2FA disable form')` along with the changed `mountPage()` (a `UForm` stub that
  collects the submits, a `UInput` stub that binds `v-model`, `twoFactor.enable` on the client,
  `totpSecretOf` as a global, and a third argument `{ twoFactorEnabled }`) and the two lines at the
  top of the file that both use: `import { totpSecretOf } from '~/utils/two-factor-setup';` and the
  `TOTP_URI` constant. Without `TOTP_URI` the first `describe` throws while vitest collects it, and
  every test in the file fails.
- `tests/e2e/auth-lifecycle.spec.ts`, step 4: replace the wait for `.bg-white svg` and the
  `generateTOTP(secret!)` after it with:

```ts
// The QR code has a name for screen readers, and its key stands under it as text
await expect(page.getByRole('img', { name: 'QR-Code für die Authenticator-App' })).toBeVisible({ timeout: 10000 });
// Within its paragraph: under `nuxt dev` the devtools overlay brings a `<code>` of its own.
const shownKey = ((await page.getByText('Scannen nicht möglich?').locator('code').textContent()) ?? '').replace(/\s+/g, '').toUpperCase();
expect(shownKey, 'the key shown as text should be the secret of the QR code').toBe(secret);

// Enrol with the key as shown, as somebody does who cannot scan the QR code
const totpCode = generateTOTP(shownKey);
```

`generateTOTP` is already imported there. In vendor mode, keep your import from
`'../../app/core/runtime/testing'`.

## Check it

```bash
pnpm run typecheck
pnpm exec vitest run tests/unit/utils/two-factor-setup.test.ts tests/unit/pages/settings-security-features.test.ts
pnpm exec playwright test tests/e2e/auth-lifecycle.spec.ts   # needs a running API, see the spec header
```

In the browser: on `/app/settings/security`, after "2FA aktivieren", the key appears in blocks of four
below the QR code. Type it into an authenticator app by hand; the code the app then shows completes
"Verifizieren". Then open "2FA deaktivieren", type the password, press "Abbrechen" and open it again:
the field is empty.
