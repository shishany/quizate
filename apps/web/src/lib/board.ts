import {
  boardBadges,
  cashEligible,
  daySeed,
  rankStandings,
  seededRng,
  standingFor,
  type GameConfig,
  type RankedResult,
  type RankedStanding,
} from '@quizate/game';
import { SAMPLE_PLAYERS } from './sample';
import type { DemoState } from './types';
import type { BiText } from '@/data/questions';

export interface BoardRow extends RankedStanding {
  name: BiText;
  cityId: string;
  me: boolean;
  allTime: number;
  ageGroup: 'youth' | 'adult';
  cashEligible: boolean;
  birthDate: string;
  /** CR v3 section 6: 1-10 among qualified cash-eligible players. */
  prizeZone: number | null;
  /** CR v3 section 6: top qualified youth players (youth award). */
  youthTop: number | null;
}

/** One Riyadh month's ranking: sample players and the player, ordered by BR-10. */
export function boardRows(
  month: string,
  sample: ReadonlyMap<string, RankedResult[]>,
  {
    config,
    myResults,
    player,
    matches,
  }: Pick<DemoState, 'config' | 'myResults' | 'player' | 'matches'>,
  now: Date,
): BoardRow[] {
  const standings = SAMPLE_PLAYERS.map((p) =>
    standingFor(p.id, sample.get(p.id) ?? [], month, config),
  );
  if (player) {
    const mine = standingFor(player.id, myResults, month, config);
    // BR-15: the prize ranking also needs a Nafath-verified identity and a verified IBAN.
    standings.push(mine);
  }
  const ranked = rankStandings(standings);
  const myAllTime = matches.reduce((s, m) => s + m.monthlyPoints, 0);
  const base = ranked.map((r) => {
    const sp = SAMPLE_PLAYERS.find((p) => p.id === r.playerId);
    return {
      r,
      sp,
      ageGroup: sp ? sp.ageGroup : (player?.ageGroup ?? 'adult'),
      birthDate: sp ? sp.birthDate : (player?.birthDate ?? '2000-01-01'),
      // CR v3 section 3: cash_eligible = age >= 18 AND id_verified (an admin sets id_verified at payout).
      cashEligible: sp
        ? sp.cashEligible
        : Boolean(player && cashEligible(player.birthDate, player.idVerified === true, now)),
    };
  });
  const badges = boardBadges(
    base.map((b) => ({
      playerId: b.r.playerId,
      eligible: b.r.eligible,
      cashEligible: b.cashEligible,
      ageGroup: b.ageGroup,
      qualifyingMatches: b.r.qualifyingMatches,
    })),
    config.prizeTableHalalas.length,
    config.youthAwardSlots,
    config.eligibility.youthMinMatches,
  );
  const rows: BoardRow[] = base.map(({ r, sp, ageGroup, birthDate, cashEligible: cash }) => {
    return {
      ...r,
      ageGroup,
      birthDate,
      cashEligible: cash,
      prizeZone: badges.get(r.playerId)?.prizeZone ?? null,
      youthTop: badges.get(r.playerId)?.youthTop ?? null,
      name: sp ? sp.name : { ar: player?.name ?? '', en: player?.name ?? '' },
      cityId: sp ? sp.cityId : (player?.cityId ?? 'riyadh'),
      me: !sp,
      allTime: sp ? sp.allTimeBase + r.points : myAllTime,
    };
  });
  return rows;
}

/** The sample players' Mirror Challenge results on a Riyadh day, the same for everyone. */
export function sampleMirrorDay(
  at: Date | string,
  cfg: GameConfig,
): { id: string; name: BiText; score: number; timeMs: number }[] {
  const rng = seededRng(daySeed(at, 11));
  return SAMPLE_PLAYERS.slice(0, 24).map((p) => {
    const correct = Math.min(10, Math.max(2, Math.round(4 + rng() * 6 + (p.rating - 1200) / 200)));
    return {
      id: p.id,
      name: p.name,
      score: correct * cfg.pointsPerCorrect,
      timeMs: Math.round(30_000 + rng() * 70_000),
    };
  });
}
