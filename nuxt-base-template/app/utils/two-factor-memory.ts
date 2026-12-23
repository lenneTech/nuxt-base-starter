/**
 * Keeps what a pending sign-in is waiting for across a reload of the 2FA page.
 *
 * The sign-in answer names the user's second factors once, and `useLtAuth().twoFactorMethods` holds
 * them in memory. A reload empties it, and so does a phone browser that drops the tab while its user
 * reads the mail. The page then took the user for one with an authenticator app and refused the code
 * from the mail as invalid, although the challenge (an httpOnly cookie) was still open.
 *
 * Remembered are the names of the factors and whether a code was requested: no code, no address,
 * nothing that signs anybody in. It lives in `sessionStorage`, so in this tab alone, and counts for as
 * long as Better Auth keeps the challenge open.
 *
 * `sessionStorage` throws when storage is blocked. Every access below fails safely: a reload then falls
 * back to the authenticator app, as it did before this memory existed.
 */

const STORAGE_KEY = 'lt-two-factor:pending';

/** Better Auth's default for the challenge cookie (`twoFactorCookieMaxAge`, ten minutes). */
export const TWO_FACTOR_CHALLENGE_MS = 10 * 60 * 1000;

export interface PendingTwoFactor {
  /** The factors the sign-in answer named for this user. */
  methods: string[];
  /** A code by e-mail was requested; requesting another one would void the one in the mailbox. */
  otpRequested: boolean;
}

/** Replaces whatever was remembered: the page calls this for a sign-in that has just started. */
export function rememberPendingTwoFactor(methods: readonly unknown[]): void {
  write({ methods: methods.filter((method) => typeof method === 'string'), otpRequested: false, startedAt: Date.now() });
}

/** Notes that a code was requested, without prolonging the memory. */
export function rememberOtpRequested(): void {
  const stored = read();
  if (stored) {
    write({ ...stored, otpRequested: true });
  }
}

/** What the open sign-in of this tab waits for, or null when there is none or its challenge has expired. */
export function recallPendingTwoFactor(): null | PendingTwoFactor {
  const stored = read();
  if (!stored) {
    return null;
  }
  const age = Date.now() - stored.startedAt;
  if (age < 0 || age >= TWO_FACTOR_CHALLENGE_MS) {
    forgetPendingTwoFactor();
    return null;
  }
  return { methods: stored.methods, otpRequested: stored.otpRequested };
}

/** The sign-in is finished, or only a new one can continue it. */
export function forgetPendingTwoFactor(): void {
  try {
    window.sessionStorage.removeItem(STORAGE_KEY);
  } catch {
    // See above: without storage there is nothing to forget.
  }
}

function read(): null | (PendingTwoFactor & { startedAt: number }) {
  try {
    const stored = JSON.parse(window.sessionStorage.getItem(STORAGE_KEY) ?? 'null') as null | Record<string, unknown>;
    if (!stored || !Array.isArray(stored.methods) || typeof stored.startedAt !== 'number') {
      return null;
    }
    return {
      methods: stored.methods.filter((method) => typeof method === 'string'),
      otpRequested: stored.otpRequested === true,
      startedAt: stored.startedAt,
    };
  } catch {
    return null;
  }
}

function write(pending: PendingTwoFactor & { startedAt: number }): void {
  try {
    window.sessionStorage.setItem(STORAGE_KEY, JSON.stringify(pending));
  } catch {
    // See above: without storage only the reload case is lost.
  }
}
