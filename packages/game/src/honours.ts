import { ageOn } from './age.js';
import { boardBadges } from './board.js';
import type { GameConfig } from './config.js';
import { ladderFor, type EngagementConfig } from './engagement.js';
import { payoutQueue } from './prizes.js';
import { DAY_MS, HOUR_MS, monthFreezeAt, riyadhMonthKey } from './time.js';

/**
 * Honours board (لوحة الشرف). When a Riyadh month closes (BR-16) its winners are appended to an append-only record
 * (architecture rule 2): an entry is never changed or removed. A correction is a new entry for the same month with a
 * reason, an actor and a second approver (BR-18), and the latest entry is the one shown.
 */
export interface HonourName {
  ar: string;
  en: string;
  ur?: string;
}

/** Cash winners are verified adults: nickname, city and the scaled prize are published. */
export interface CashHonour {
  rank: number;
  playerId: string;
  name: HonourName;
  cityId: string;
  prizeHalalas: number;
}

/** Youth (13-17): rank, nickname and the kind of award only. No city, no player ID, no amount. */
export interface YouthHonour {
  rank: number;
  name: HonourName;
  award: 'in_kind';
}

/** Ladder and Mirror honours may go to youth players too, so they carry the nickname only. */
export interface LadderHonour {
  tierIndex: number;
  division: number;
  name: HonourName;
}

export interface MirrorHonour {
  name: HonourName;
  score: number;
  timeMs: number;
}

export interface MonthHonours {
  /** 'YYYY-MM', Riyadh. */
  month: string;
  /** BR-16: the instant the month froze. */
  closedAt: string;
  cash: CashHonour[];
  youth: YouthHonour[];
  ladder: LadderHonour[];
  mirror: MirrorHonour | null;
}

export type HonoursEntry = MonthHonours &
  (
    | { kind: 'close'; recordedAt: string }
    | {
        kind: 'correction';
        recordedAt: string;
        reason: string;
        actor: string;
        approver: string;
      }
  );

/** One player of the closed month, in leaderboard order (BR-10). */
export interface HonoursRow {
  playerId: string;
  name: HonourName;
  cityId: string;
  birthDate: string;
  rank: number;
  points: number;
  counted: number;
  /** Qualified for cash: >= 60 completed matches. */
  eligible: boolean;
  /** 18+ and ID verified. */
  cashEligible: boolean;
  qualifyingMatches: number;
}

export interface MirrorRun {
  name: HonourName;
  score: number;
  timeMs: number;
}

/** BR-16: when the Riyadh month 'YYYY-MM' freezes. */
export const monthCloseAt = (month: string): Date => monthFreezeAt(`${month}-15T12:00:00Z`);

export function addMonths(month: string, n: number): string {
  const [y, m] = month.split('-').map(Number) as [number, number];
  return new Date(Date.UTC(y, m - 1 + n, 15)).toISOString().slice(0, 7);
}

/** Winners of one month. `prizes` are the scaled amounts per place, in halalas. */
export function monthHonours(
  input: {
    month: string;
    rows: readonly HonoursRow[];
    prizes: readonly number[];
    mirror: readonly MirrorRun[];
  },
  cfg: GameConfig,
  eng: EngagementConfig,
): MonthHonours {
  const close = monthCloseAt(input.month);
  const byId = new Map(input.rows.map((r) => [r.playerId, r]));

  const verified = input.rows
    .filter((r) => r.cashEligible)
    .map((r) => ({ playerId: r.playerId, qualified: r.eligible, birthDate: r.birthDate }));
  const cash = payoutQueue(verified, new Map(), input.prizes, close).places.flatMap((p) => {
    const r = byId.get(p.playerId);
    return r
      ? [
          {
            rank: p.place,
            playerId: r.playerId,
            name: r.name,
            cityId: r.cityId,
            prizeHalalas: p.amountHalalas,
          },
        ]
      : [];
  });

  // Age at month close decides the group, so nobody can be both a cash winner and a youth winner.
  const badges = boardBadges(
    input.rows.map((r) => ({
      ...r,
      ageGroup: ageOn(r.birthDate, close) < 18 ? ('youth' as const) : ('adult' as const),
    })),
    input.prizes.length,
    cfg.youthAwardSlots,
    cfg.eligibility.youthMinMatches,
  );
  const youth = input.rows.flatMap((r) => {
    const rank = badges.get(r.playerId)?.youthTop;
    return rank ? [{ rank, name: r.name, award: 'in_kind' as const }] : [];
  });

  // Champion of a division: the best-ranked player who finished the month in it.
  const champions = new Map<string, LadderHonour>();
  for (const r of input.rows) {
    if (r.counted === 0) continue;
    const { tierIndex, division } = ladderFor(r.points, r.rank, eng);
    const key = `${tierIndex}:${division}`;
    if (!champions.has(key)) champions.set(key, { tierIndex, division, name: r.name });
  }

  // Mirror best: the highest score on any day of the month, then the shortest time (the daily board's order).
  const best = [...input.mirror].sort((a, b) => b.score - a.score || a.timeMs - b.timeMs)[0];

  return {
    month: input.month,
    closedAt: close.toISOString(),
    cash,
    youth,
    ladder: [...champions.values()].sort(
      (a, b) => b.tierIndex - a.tierIndex || a.division - b.division,
    ),
    mirror: best ? { name: best.name, score: best.score, timeMs: best.timeMs } : null,
  };
}

/** Months to record now: everything closed since the last entry, or the last `backfill` months on an empty record. */
export function monthsToClose(
  record: readonly HonoursEntry[],
  now: Date,
  backfill: number,
): string[] {
  const current = riyadhMonthKey(now);
  const last = record.reduce((m, e) => (e.month > m ? e.month : m), '');
  const out: string[] = [];
  for (let m = last ? addMonths(last, 1) : addMonths(current, -backfill); m < current;) {
    out.push(m);
    m = addMonths(m, 1);
  }
  return out;
}

/** Appends the winners of a closed month. Idempotent: a month is closed once (architecture rule 3). */
export function appendClose(
  record: readonly HonoursEntry[],
  honours: MonthHonours,
  now: Date,
): readonly HonoursEntry[] {
  if (now.getTime() <= new Date(honours.closedAt).getTime()) throw new Error('MONTH_NOT_CLOSED');
  if (record.some((e) => e.month === honours.month)) return record;
  return [...record, { ...honours, kind: 'close', recordedAt: now.toISOString() }];
}

/** BR-17, BR-18: a disqualification or fix after close is a new entry, with a reason and a second approver. */
export function appendCorrection(
  record: readonly HonoursEntry[],
  honours: MonthHonours,
  by: { reason: string; actor: string; approver: string },
  now: Date,
): readonly HonoursEntry[] {
  if (!record.some((e) => e.month === honours.month)) throw new Error('MONTH_NOT_CLOSED');
  if (!by.reason.trim() || !by.approver || by.approver === by.actor)
    throw new Error('SECOND_APPROVER_REQUIRED');
  return [...record, { ...honours, ...by, kind: 'correction', recordedAt: now.toISOString() }];
}

/** The honours shown for a month: its latest entry. */
export const honoursFor = (
  record: readonly HonoursEntry[],
  month: string,
): HonoursEntry | undefined => record.filter((e) => e.month === month).at(-1);

/** BR-16: provisional through the fraud review and the appeal window, then final. */
export function honoursStatus(
  h: Pick<MonthHonours, 'closedAt'>,
  now: Date,
  cfg: GameConfig,
): 'provisional' | 'final' {
  const final =
    new Date(h.closedAt).getTime() +
    cfg.monthClose.reviewDays * DAY_MS +
    cfg.monthClose.appealHours * HOUR_MS;
  return now.getTime() < final ? 'provisional' : 'final';
}

/** A CSV cell: quoted when needed, and never read as a formula (nicknames are typed by players). */
function cell(v: string | number): string {
  const s = typeof v === 'string' && /^[=+\-@\t\r]/.test(v) ? `'${v}` : String(v);
  return /[",\n\r]/.test(s) ? `"${s.replaceAll('"', '""')}"` : s;
}

/** Export for the admin console: every entry of the record in order, corrections included. */
export function honoursCsv(
  record: readonly HonoursEntry[],
  label: {
    city: (cityId: string) => string;
    name: (n: HonourName) => string;
    division: (h: LadderHonour) => string;
  },
): string {
  const lines: (string | number)[][] = [
    ['month', 'entry', 'closed_at', 'section', 'rank', 'nickname', 'city', 'prize_sar', 'detail'],
  ];
  for (const e of record) {
    const head = [e.month, e.kind, e.closedAt];
    for (const c of e.cash)
      lines.push([
        ...head,
        'cash',
        c.rank,
        label.name(c.name),
        label.city(c.cityId),
        (c.prizeHalalas / 100).toFixed(2),
        '',
      ]);
    for (const y of e.youth)
      lines.push([...head, 'youth', y.rank, label.name(y.name), '', '', y.award]);
    for (const l of e.ladder)
      lines.push([...head, 'ladder', '', label.name(l.name), '', '', label.division(l)]);
    if (e.mirror)
      lines.push([
        ...head,
        'mirror',
        '',
        label.name(e.mirror.name),
        '',
        '',
        `${e.mirror.score} pts, ${(e.mirror.timeMs / 1000).toFixed(1)} s`,
      ]);
  }
  return lines.map((l) => l.map(cell).join(',')).join('\r\n');
}
