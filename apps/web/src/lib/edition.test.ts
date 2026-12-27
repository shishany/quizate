import { readdirSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { FEATURE_FLAGS, MVP_FEATURE_FLAGS } from '@quizate/game';
import { editionFlags, isEdition, routeAllowed } from './edition';

describe('editions', () => {
  it('the MVP edition runs on the MVP flags, the full edition on the live flags', () => {
    expect(editionFlags('mvp')).toEqual(MVP_FEATURE_FLAGS);
    expect(editionFlags('full')).toEqual(FEATURE_FLAGS);
    expect(isEdition('mvp')).toBe(true);
    expect(isEdition('p2')).toBe(false);
    expect(isEdition(null)).toBe(false);
  });

  it('the MVP edition opens 1v1 screens only; a new /play screen must be sorted into an edition here', () => {
    const routes = readdirSync(join(__dirname, '../app/play'), { withFileTypes: true })
      .filter((d) => d.isDirectory())
      .map((d) => d.name);
    const mvp = routes.filter((r) => routeAllowed(`/play/${r}`, editionFlags('mvp'))).sort();
    const known = ['edition', 'history', 'honours', 'leaderboard', 'profile', 'ranked'];
    expect(mvp.filter((r) => !known.includes(r))).toEqual([]);
    expect(routeAllowed('/play/mirror/', editionFlags('mvp'))).toBe(false);
    expect(routes.every((r) => routeAllowed(`/play/${r}`, editionFlags('full')))).toBe(true);
  });
});
