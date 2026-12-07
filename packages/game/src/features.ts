/**
 * Feature flags. Like every business default these are configuration: the server loads them from its config table,
 * the web demo keeps a copy. `prizes_cash_18plus` only shows the prize rules: activating a cash campaign still needs
 * `prizes.enabled` and a legal approval record (architecture rule 5).
 *
 * `MVP_FEATURE_FLAGS` is the Sabbaq MVP set (change request v3, section 2), kept as the showcase's MVP baseline.
 * `FEATURE_FLAGS` is the live set: the full original feature set under the Sabbaq name (branch
 * `sabbaq-full-features`). Ladder, Mirror, speed and practice give XP/coins only, never monthly points (rule 10).
 */
export const MVP_FEATURE_FLAGS = {
  classic_1v1: true,
  categories: true,
  rating_monthly: true,
  sponsored_questions: true,
  prizes_cash_18plus: true,
  youth_award: true,
  challenge_friend: true,
  ghost_opponent: true,
  ladder: false,
  mirror_challenge: false,
  speed_round: false,
  practice_bot: false,
  daily_claim: false,
  missions: false,
  nearby_matching: false,
  iban_api: false,
  nafath_required: false,
  membership: false,
  /**
   * Owner decision 15 Nov 2026: while ghost answers are generated (no stored real matches yet), ghost matches change
   * no rating and count for no qualification or prizes.
   * TODO(owner): switch on once the match server replays real recorded matches.
   */
  ghost_counts_for_rating: false,
  /** Owner decision 15 Nov 2026: MVP languages are Arabic (default) and English. */
  locale_ur: false,
} as const satisfies Record<string, boolean>;

export const FEATURE_FLAGS = {
  ...MVP_FEATURE_FLAGS,
  ladder: true,
  mirror_challenge: true,
  speed_round: true,
  practice_bot: true,
  daily_claim: true,
  missions: true,
  nearby_matching: true,
  iban_api: true,
  /** Urdu UI is on; question texts show the "awaiting native review" note until a native reviewer approves (FR-29). */
  locale_ur: true,
  // Kept off: Nafath stays optional (rule 7), no membership, ghosts still change no rating.
  nafath_required: false,
  membership: false,
  ghost_counts_for_rating: false,
} as const satisfies Record<keyof typeof MVP_FEATURE_FLAGS, boolean>;

export type FeatureFlag = keyof typeof FEATURE_FLAGS;
export type FeatureFlags = Record<FeatureFlag, boolean>;

export const isOn = (flag: FeatureFlag, flags: Partial<FeatureFlags> = FEATURE_FLAGS): boolean =>
  flags[flag] ?? FEATURE_FLAGS[flag];
