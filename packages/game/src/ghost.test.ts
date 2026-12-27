import { describe, expect, it } from 'vitest';
import { DEFAULT_CONFIG as cfg } from './config.js';
import { ghostDue, inviteCode, isInviteCode, pickGhost } from './ghost.js';
import { matchingConfig, searchStep } from './matchmaking.js';
import { seededRng } from './rng.js';

describe('matching (CR v3 section 7)', () => {
  it('searches nearest first, then Kingdom-wide before the 20 s ghost', () => {
    expect(searchStep(0, cfg).step).toMatchObject({ maxKm: 10, ratingBand: 150 });
    expect(searchStep(5, cfg).step).toMatchObject({ maxKm: 50, ratingBand: 250 });
    expect(searchStep(10, cfg).step).toMatchObject({ sameCity: true });
    expect(searchStep(19, cfg).step).toMatchObject({
      ratingBand: null,
      maxKm: null,
      sameCity: false,
    });
  });
  it('FR-05 without nearby matching (MVP edition): rating only, ±100 widening by 100 every 5 s', () => {
    const mvp = matchingConfig(cfg, false);
    expect([0, 5, 10, 15].map((t) => searchStep(t, mvp).step.ratingBand)).toEqual([
      100, 200, 300, 400,
    ]);
    expect(mvp.matchmaking.every((s) => s.maxKm === null && !s.sameCity)).toBe(true);
    expect(matchingConfig(cfg, true)).toBe(cfg);
  });
  it('offers a ghost after 20 s, replaying the closest-rated recording', () => {
    expect(ghostDue(19.9, cfg)).toBe(false);
    expect(ghostDue(20, cfg)).toBe(true);
    expect(
      pickGhost(
        [
          { id: 'a', rating: 900 },
          { id: 'b', rating: 1080 },
        ],
        1050,
      )?.id,
    ).toBe('b');
    expect(pickGhost([], 1000)).toBeNull();
  });
  it('makes shareable invite codes', () => {
    const code = inviteCode(seededRng(7));
    expect(isInviteCode(code)).toBe(true);
    expect(isInviteCode('abc')).toBe(false);
  });
});
