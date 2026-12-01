# Migration Guide: next — the first click after a form error submits again

A change to `app/app.vue`. The API does not change.

**Up to now, the first click on a form's button could do nothing.** Measured on `/app/settings/security`
(Nuxt UI 4.13.1): press Enter in the empty "Passwort bestätigen" field, and "Passwort ist erforderlich"
appears. Type the password; the message stays, because Nuxt UI validates on input only once the field has
been left. Click "2FA aktivieren": the mousedown takes the focus from the field, the `blur` validation
removes the message, the button moves up by the height of that line (28 px) before the mouse button comes
up, and the click lands beside it. Nothing is sent; a second click works. Every `UForm` with a message
between a field and its button can do this.

**Now every form validates on input only.** `app/app.vue` wraps `UApp` in `UTheme` with the default
`form: { validateOn: ['input'] }` (Nuxt UI's own default is `['input', 'blur', 'change']`). A message
appears on submit, and once the user has left the field, it goes while they type. Leaving a field no
longer validates it, so the click no longer moves the button. What users see differently:

- An empty or invalid field shows its message on submit, not already when they leave it.
- A message from a submit stays under a field the user then corrects without having left it before (for
  example Enter in an empty field, then typing), until the next submit. That submit goes through with
  the first click, and the message goes with it.
- Nuxt UI still checks a typed value 300 ms after the last keystroke. A field left within those 300 ms
  can therefore still show its message a moment later, and a click pressed within them and held past
  them can still miss, as before. Nobody moving from keyboard to mouse is that fast; a second click
  works.

A form that wants feedback on blur after all sets `validate-on` itself, which wins over the default. The
default reaches `UAuthForm` (login, registration) too, and the forms in overlays, because `UTheme` sits
outside `UApp`.

Measured against nest-server-starter: step 4 of `tests/e2e/auth-lifecycle.spec.ts` now submits the empty
field with Enter first and then needs exactly one click to start the 2FA setup. It failed without the
change (the click sent no request) and passed 3 of 3 with it; the full E2E suite passed (73 passed, 12
skipped, the case-gated specs).

| Project                                              | What to do                              |
| ---------------------------------------------------- | --------------------------------------- |
| Uses Nuxt UI forms (`UForm`, `UAuthForm`)            | Step 1                                  |
| Has the starter's `tests/e2e/auth-lifecycle.spec.ts` | Step 2 as well (optional)               |
| Sets `validate-on` on a form already                 | Nothing for that form; it keeps its own |

## Upgrade steps (existing project)

In an `lt fullstack` monorepo, the steps happen in `projects/app/`.

### 1. `app/app.vue`

In the script:

```ts
const themeDefaults = { form: { validateOn: ['input' as const] } };
```

In the template, put `UTheme` around `UApp` (outside it, so the forms in overlays get the default too):

```html
<UTheme :props="themeDefaults">
  <UApp :locale="de" :toaster="appConfig.toaster">
    <!-- … unchanged … -->
  </UApp>
</UTheme>
```

`UTheme` needs `@nuxt/ui` 4.x with theme defaults (`props` on `UTheme`); 4.13.1, which the starter
pins, has it.

### 2. The regression in `tests/e2e/auth-lifecycle.spec.ts` (optional)

In step 4, replace the lines from `// Fill password` to `await enableButton.click();` with:

```ts
// Submit the empty field with Enter first, so the form shows its error the way a hurried user meets it
const passwordInput = page.locator('input[type="password"]');
await passwordInput.click();
await page.keyboard.press('Enter');
await expect(page.getByText('Passwort ist erforderlich')).toBeVisible({ timeout: 10000 });
await page.keyboard.type(testUser.password, { delay: 5 });

// Intercept the 2FA enable response to extract TOTP URI
const responsePromise = page.waitForResponse((resp) => resp.url().includes('/two-factor/enable') && resp.status() === 200, { timeout: 10000 });

// ONE click has to start the setup. With validation on blur, the blur of this mousedown removed the error line,
// the button moved up before mouseup, and the click landed beside it (app/app.vue, `validateOn`).
await enableButton.click();
```

## Check it

```bash
pnpm run typecheck
pnpm exec playwright test tests/e2e/auth-lifecycle.spec.ts   # needs a running API, see the spec header
```

In the browser: on `/app/settings/security`, press Enter in the empty password field, type the password,
and click "2FA aktivieren" once. The QR code appears.
