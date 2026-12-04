/**
 * The version people read is `<Major>.<Minor>.<Build>`: Major.Minor from package.json, the build
 * number (CI pipeline counter, APP_VERSION_BUILD) in the patch position. These cases pin the
 * composition and the two shapes a build number arrives in at runtime: Nitro applies
 * NUXT_PUBLIC_APP_BUILD through destr(), so "1875" arrives as the number 1875, and a platform that
 * exports every runtime-config key hands over an empty string.
 */
import { describe, expect, it } from 'vitest';

import { composeVersion, normalizeBuildNumber } from '../../../shared/utils/build-version';

describe('normalizeBuildNumber', () => {
  it('keeps a digit string and trims it', () => {
    expect(normalizeBuildNumber('1875')).toBe('1875');
    expect(normalizeBuildNumber(' 7 ')).toBe('7');
  });

  it('turns the number destr() makes of NUXT_PUBLIC_APP_BUILD back into a string', () => {
    expect(normalizeBuildNumber(1875)).toBe('1875');
  });

  it('answers "" for anything that is no build number', () => {
    expect(normalizeBuildNumber('')).toBe('');
    expect(normalizeBuildNumber(undefined)).toBe('');
    expect(normalizeBuildNumber(null)).toBe('');
    expect(normalizeBuildNumber('12a')).toBe('');
    expect(normalizeBuildNumber(-3)).toBe('');
    expect(normalizeBuildNumber(1.5)).toBe('');
  });
});

describe('composeVersion', () => {
  it('puts the build number in the patch position', () => {
    expect(composeVersion('4.0.9', '1875')).toBe('4.0.1875');
    expect(composeVersion('1.32.0', 1875)).toBe('1.32.1875');
  });

  it('keeps the package version without a build number (local dev)', () => {
    expect(composeVersion('4.0.9', '')).toBe('4.0.9');
    expect(composeVersion('4.0.9', undefined)).toBe('4.0.9');
  });

  it('falls back to 0.0.0 without a package version, and keeps a version that is no <major>.<minor>', () => {
    expect(composeVersion(undefined, '1875')).toBe('0.0.1875');
    expect(composeVersion('dev', '1875')).toBe('dev');
  });
});
