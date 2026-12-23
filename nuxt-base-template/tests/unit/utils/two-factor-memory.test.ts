/**
 * Pins what the 2FA page remembers of a pending sign-in (app/utils/two-factor-memory.ts): the named
 * factors and whether a code was requested, for as long as the challenge is open, and nothing when
 * storage is blocked. `tests/unit/pages/auth-2fa.test.ts` pins what the page does with it.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { forgetPendingTwoFactor, recallPendingTwoFactor, rememberOtpRequested, rememberPendingTwoFactor, TWO_FACTOR_CHALLENGE_MS } from '~/utils/two-factor-memory';

const KEY = 'lt-two-factor:pending';

beforeEach(() => {
  vi.useFakeTimers({ now: new Date('2026-12-23T12:00:00Z') });
  sessionStorage.clear();
});

afterEach(() => {
  vi.restoreAllMocks();
  vi.useRealTimers();
  sessionStorage.clear();
});

describe('two-factor memory', () => {
  it('returns the named factors, and that a code was requested', () => {
    rememberPendingTwoFactor(['otp']);
    expect(recallPendingTwoFactor()).toEqual({ methods: ['otp'], otpRequested: false });

    rememberOtpRequested();
    expect(recallPendingTwoFactor()).toEqual({ methods: ['otp'], otpRequested: true });
  });

  it('starts over with a new sign-in', () => {
    rememberPendingTwoFactor(['otp']);
    rememberOtpRequested();

    rememberPendingTwoFactor(['totp']);

    expect(recallPendingTwoFactor()).toEqual({ methods: ['totp'], otpRequested: false });
  });

  it('forgets when told, and a code requested afterwards brings nothing back', () => {
    rememberPendingTwoFactor(['otp']);
    forgetPendingTwoFactor();
    rememberOtpRequested();

    expect(recallPendingTwoFactor()).toBeNull();
  });

  it('counts no longer than the challenge, also when a code was requested late', () => {
    rememberPendingTwoFactor(['otp']);
    vi.advanceTimersByTime(TWO_FACTOR_CHALLENGE_MS - 1);
    rememberOtpRequested();
    expect(recallPendingTwoFactor()).not.toBeNull();

    vi.advanceTimersByTime(1);
    expect(recallPendingTwoFactor()).toBeNull();
    expect(sessionStorage.getItem(KEY)).toBeNull();
  });

  it.each(['not json', '"text"', '{}', '{"methods":"otp","startedAt":1}'])('ignores a broken entry: %s', (entry) => {
    sessionStorage.setItem(KEY, entry);
    expect(recallPendingTwoFactor()).toBeNull();
  });

  it('neither throws nor remembers while storage is blocked', () => {
    vi.spyOn(window, 'sessionStorage', 'get').mockImplementation(() => {
      throw new DOMException('blocked', 'SecurityError');
    });

    rememberPendingTwoFactor(['otp']);
    rememberOtpRequested();
    expect(recallPendingTwoFactor()).toBeNull();
    expect(() => forgetPendingTwoFactor()).not.toThrow();
  });
});
