# Migration Guide: next — `auth-session-ended.spec.ts` checks the redirect target, not its spelling, and waits for the layout's session check

Two fixes to one E2E spec. The app does not change.

**The last step of `tests/e2e/auth-session-ended.spec.ts` lost a race against the hydration.** The 401
interceptor sends the browser to `/auth/login?redirect=%2Fapp`, as it should. Once the login page has
hydrated, vue-router writes the address in its own spelling, which leaves `/` unencoded
(`encodeQueryValue` builds on `encodeURI`), and the address bar shows `?redirect=/app`. Both name the same
target. The spec compared the URL with the exact string `…?redirect=%2Fapp`, so it passed only when
Playwright's poll ran before the hydration. On a fast machine it did. In the GitLab CI of a project
generated from 4.0.8 it failed in 3 of 3 runs (`Expected: …?redirect=%2Fapp`, `Received: …?redirect=/app`).

The spec now parses the URL and compares origin, path and the decoded `redirect` value, which is `/app`
in both spellings.

**The API's sign-out could also overtake the layout's own session check.** The layout runs
`validateSession()` right after the first render (`app/layouts/default.vue`). When the spec ended the
session on the API before that `get-session` was answered, the answer said "no session". Against an API
without JWT the app then signed the visitor out before the reload the spec is about, and the reload went
to the login instead of staying on `/app`. Measured 2026-12-01 against an API without JWT: holding the
page's `get-session` until after the sign-out, or answering it 2 s late, failed the step "after a reload
the page stays on /app" every time. The Angular starter's copy of this spec failed this way in 1 of 3
full-suite runs. The spec now waits until none of the page's API requests has been in flight for half a
second before the API ends the session; with that, the 2 s late answer passed. An API with JWT keeps the
user either way.

| Project                                                                                                     | What to do    |
| ----------------------------------------------------------------------------------------------------------- | ------------- |
| Has `tests/e2e/auth-session-ended.spec.ts` (generated from 4.0.7 or 4.0.8, or copied after the 4.0.7 guide) | Steps 1 and 2 |
| Does not have it                                                                                            | nothing       |

## Upgrade steps (existing project)

In an `lt fullstack` monorepo, the steps happen in `projects/app/`.

### 1. The last assertion of the spec

In the step "the next protected request leads to the login, with the way back", replace

```ts
await expect(page).toHaveURL(`${FRONTEND_BASE}/auth/login?redirect=%2Fapp`, { timeout: 15000 });
```

with

```ts
await expect(page).toHaveURL((url) => url.origin === new URL(FRONTEND_BASE).origin && url.pathname === '/auth/login' && url.searchParams.get('redirect') === '/app', {
  timeout: 15000,
});
```

Or take over the starter's file. In vendor mode keep your import from `'../../app/core/runtime/testing'`.

The starter pins `@playwright/test` 1.65.1, whose `toHaveURL` takes the predicate. On an older Playwright,
`pnpm run typecheck:tests` tells you if yours does not.

### 2. Wait for the page's API requests before the API ends the session

Take `Request` into the type import at the top of the spec:

```ts
import type { Page, Request } from '@playwright/test';
```

Add the helper below `protectedRequestStatus()`:

```ts
function trackApiRequests(page: Page): { settled: () => Promise<void> } {
  const pending = new Set<Request>();
  let changedAt = Date.now();
  const isApi = (url: string): boolean => url.startsWith(API_BASE) || url.startsWith(`${FRONTEND_BASE}/api/`);
  const done = (request: Request): void => {
    if (pending.delete(request)) {
      changedAt = Date.now();
    }
  };
  page.on('request', (request) => {
    if (isApi(request.url())) {
      pending.add(request);
      changedAt = Date.now();
    }
  });
  page.on('requestfinished', done);
  page.on('requestfailed', done);
  return {
    settled: () => expect.poll(() => pending.size === 0 && Date.now() - changedAt >= 500, { message: 'the page still has API requests on their way', timeout: 10_000 }).toBe(true),
  };
}
```

In the test, start it before the visit to `/app` and wait for it before the session is read:

```ts
await registerUser(page, user, features);
const apiRequests = trackApiRequests(page);
await gotoAndWaitForHydration(page, '/app');
await expect(page.getByLabel('Abmelden', { exact: true }).first()).toBeVisible();
// The app's own session check after the first render has to be answered before the API ends the session.
await apiRequests.settled();
```

`API_BASE` and `FRONTEND_BASE` are already imported from `./helpers/auth-backend`, and `expect` from
`@nuxt/test-utils/playwright` is Playwright's, with `expect.poll`.

## Check it

```bash
pnpm run typecheck:tests
pnpm exec playwright test tests/e2e/auth-session-ended.spec.ts --repeat-each=3
```

The second command needs a running API, as the rest of the auth specs do (`docs/e2e-auth.md`). Against
an API without JWT, add `E2E_SESSION_CASE=no-jwt`.
