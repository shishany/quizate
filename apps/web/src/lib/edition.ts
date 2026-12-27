/**
 * Editions of the sample version (owner request, 27 Dec 2026). The MVP edition is 1v1 only and runs on
 * `MVP_FEATURE_FLAGS`; the full edition runs on `FEATURE_FLAGS`. Both share one account and one saved state.
 */
import {
  FEATURE_FLAGS,
  MVP_FEATURE_FLAGS,
  type FeatureFlag,
  type FeatureFlags,
} from '@quizate/game';

export type Edition = 'mvp' | 'full';
export const EDITIONS: readonly Edition[] = ['mvp', 'full'];
export const EDITION_KEY = 'sabbaq-edition';
export const CHOOSER_PATH = '/play/edition';

export const isEdition = (v: unknown): v is Edition => EDITIONS.includes(v as Edition);

export const editionFlags = (e: Edition): FeatureFlags =>
  e === 'mvp' ? MVP_FEATURE_FLAGS : FEATURE_FLAGS;

/** Player routes that belong to a feature; every other /play route is in both editions. */
const ROUTE_FLAG: readonly (readonly [string, FeatureFlag])[] = [
  ['/play/ladder', 'ladder'],
  ['/play/mirror', 'mirror_challenge'],
  ['/play/practice', 'practice_bot'],
  ['/play/speed', 'speed_round'],
];

/** False for a screen whose feature is off in this edition, however the player got there (link, bookmark, back). */
export function routeAllowed(path: string, flags: FeatureFlags): boolean {
  const hit = ROUTE_FLAG.find(([route]) => path === route || path.startsWith(`${route}/`));
  return !hit || flags[hit[1]];
}
