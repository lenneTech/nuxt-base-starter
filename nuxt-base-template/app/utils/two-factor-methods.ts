/**
 * Which second factors the pages offer: a code from an authenticator app (`totp`) and a code by e-mail
 * (`otp`, nest-server 12.20.1 with `betterAuth.twoFactor.otp`, nuxt-extensions 4.1.3).
 *
 * Two lists exist, and they answer different questions. `/iam/features` names what the API offers at
 * all (`twoFactorMethods`), which decides what the security settings let a user switch on. The answer
 * of a sign-in that waits for the second factor names what THIS user can finish it with
 * (`useLtAuth().twoFactorMethods`), which decides what the 2FA page offers. A user with an
 * authenticator app is named `totp` alone: the API mails them no code (nest-server keeps them on the
 * app, because the mailbox also receives the password reset), so the page must never offer the e-mail
 * code from the features list.
 */

/** A second factor the pages have a form for. */
type TwoFactorMethod = 'otp' | 'totp';

function isTwoFactorMethod(value: unknown): value is TwoFactorMethod {
  return value === 'otp' || value === 'totp';
}

/**
 * Whether the API offers `method` to switch on, from the `twoFactorMethods` of `/iam/features`.
 *
 * Without a list (an API before 12.20.1, an empty list or no answer yet) the API knows the
 * authenticator app alone, as before.
 *
 * @param listed `features.value.twoFactorMethods` of `useLtAuth()`.
 * @param method The factor to ask about.
 */
export function apiOffersTwoFactorMethod(listed: unknown, method: TwoFactorMethod): boolean {
  if (!Array.isArray(listed) || listed.length === 0) {
    return method === 'totp';
  }
  return listed.includes(method);
}

/**
 * The second factors the 2FA page offers for the sign-in that waits for one.
 *
 * `named` is what the sign-in answer named for this user, after a reload what the tab remembered of
 * it (`two-factor-memory.ts`). It is empty when nothing was remembered (storage blocked, the page opened
 * without a sign-in). The page then falls back to the authenticator app, as before 12.20.1; to the e-mail
 * code only where the API offers nothing else (`totp: false`), because then every user with 2FA has it.
 *
 * @param named `useLtAuth().twoFactorMethods`, or the factors remembered.
 * @param listed `features.value.twoFactorMethods` of `useLtAuth()`.
 * @returns At least one factor, in the order named.
 */
export function signInTwoFactorMethods(named: readonly unknown[], listed: unknown): TwoFactorMethod[] {
  const known = [...new Set(named.filter(isTwoFactorMethod))];
  if (known.length > 0) {
    return known;
  }
  if (!apiOffersTwoFactorMethod(listed, 'totp') && apiOffersTwoFactorMethod(listed, 'otp')) {
    return ['otp'];
  }
  return ['totp'];
}
