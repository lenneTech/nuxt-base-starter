# DevTools install button off in `nuxt dev`

Optional, for projects on Nuxt 4.7 or later. New projects have it already.

Nuxt 4.7 no longer ships `@nuxt/devtools`. When the package is missing, `nuxt dev` shows a button on
every page that installs it. The hidden panel behind the button has `role="dialog"`, so
`page.getByRole('dialog')` without a name finds a dialog that is not part of the app, and E2E tests
against the dev server fail. Builds never contain the button.

## What to do

Add this to `nuxt.config.ts`:

```ts
devtools: {
  enabled: false,
},
```

To use the DevTools instead, install them with `pnpm add -DE @nuxt/devtools` and set `enabled: true`.

## Check

Run `pnpm dev`, open any page and enter this in the browser console. It must return `0` as long as no
dialog of the app is open:

```js
document.querySelectorAll('.devframes-onboard-panel').length;
```
