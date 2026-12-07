import { describe, expect, it } from 'vitest';
import { type FEATURE_FLAGS, MVP_FEATURE_FLAGS, isOn } from './features.js';

const onOf = (f: Record<string, boolean>) =>
  Object.entries(f)
    .filter(([, v]) => v)
    .map(([k]) => k)
    .sort();

describe('feature flags', () => {
  it('MVP baseline (CR v3 section 2) turns on only the MVP features', () => {
    expect(onOf(MVP_FEATURE_FLAGS)).toEqual(
      [
        'categories',
        'challenge_friend',
        'classic_1v1',
        'ghost_opponent',
        'prizes_cash_18plus',
        'rating_monthly',
        'sponsored_questions',
        'youth_award',
      ].sort(),
    );
  });

  it('live flags restore the full feature set and keep membership, nafath_required, ghost rating off', () => {
    for (const f of [
      'ladder',
      'mirror_challenge',
      'speed_round',
      'practice_bot',
      'daily_claim',
      'missions',
      'nearby_matching',
      'iban_api',
      'locale_ur',
    ] as const)
      expect(isOn(f)).toBe(true);
    for (const f of onOf(MVP_FEATURE_FLAGS))
      expect(isOn(f as keyof typeof FEATURE_FLAGS)).toBe(true);
    expect(isOn('membership')).toBe(false);
    expect(isOn('nafath_required')).toBe(false);
    expect(isOn('ghost_counts_for_rating')).toBe(false);
    expect(isOn('ladder', { ladder: false })).toBe(false);
  });
});
