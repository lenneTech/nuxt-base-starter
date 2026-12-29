# Migration Guide: the link of an address change on the verification page

Only for projects that let users change their address through Better Auth's `user.changeEmail`. It is off
in the template and in nest-server, and without it nothing changes.

A refused link of such a change offers "Neue E-Mail senden". The API sends no mail for it, because that
mail would confirm the address the user is leaving, but the page reported "E-Mail gesendet". From
nest-server 12.24.6 on the answer says so (`reason: 'EMAIL_CHANGE'`), and the page reads it: it asks the
user to start the change again and offers no mail, neither by button nor by address field.

## Upgrade steps (existing project)

In an `lt fullstack` monorepo, the steps happen in `projects/app/`.

1. Take over `app/pages/auth/verify-email.vue` and `app/utils/verify-email-memory.ts` together. The page
   needs the state from [2.38.0](./2.38.0-verify-email-resend-by-token.md).
2. Take over `tests/unit/pages/auth-verify-email.test.ts` and
   `tests/unit/utils/verify-email-memory.test.ts` with them: `recallVerifyEmail()` now also returns
   `emailChange`.
3. Update nest-server to 12.24.6 or later. Against an older API the page behaves as before.
4. The text names "deinem Profil". Adjust `EMAIL_CHANGE_MESSAGE` if the change starts elsewhere in your app.
