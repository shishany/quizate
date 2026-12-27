import { describe, expect, it } from 'vitest';
import { DEFAULT_CONFIG as cfg } from './config.js';
import { DEFAULT_ENGAGEMENT as eng } from './engagement.js';
import {
  addMonths,
  appendClose,
  appendCorrection,
  honoursCsv,
  honoursFor,
  honoursStatus,
  monthCloseAt,
  monthHonours,
  monthsToClose,
  type HonoursRow,
} from './honours.js';

const row = (i: number, over: Partial<HonoursRow> = {}): HonoursRow => ({
  playerId: `p${i}`,
  name: { ar: `لاعب ${i}`, en: `Player ${i}` },
  cityId: 'riyadh',
  birthDate: '1990-01-01',
  rank: i,
  points: 4000 - i * 100,
  counted: 60,
  eligible: true,
  cashEligible: true,
  qualifyingMatches: 60,
  ...over,
});
const youth = (i: number, over: Partial<HonoursRow> = {}) =>
  row(i, { birthDate: '2011-06-15', cashEligible: false, eligible: false, ...over });
const prizes = cfg.prizeTableHalalas;
const build = (rows: HonoursRow[], month = '2026-11') =>
  monthHonours({ month, rows, prizes, mirror: [] }, cfg, eng);
const label = {
  city: (c: string) => c,
  name: (n: { en: string }) => n.en,
  division: (l: { division: number }) => `d${l.division}`,
};

describe('honours board', () => {
  it('BR-15: cash winners are the top 10 verified 18+ players, each with the scaled prize of the place', () => {
    const rows = [
      row(1, { cashEligible: false }),
      youth(2, { eligible: true, cashEligible: true }),
      row(3, { eligible: false }),
      ...Array.from({ length: 12 }, (_, i) => row(i + 4)),
    ];
    const { cash } = build(rows);
    expect(cash).toHaveLength(10);
    expect(cash[0]).toEqual({
      rank: 1,
      playerId: 'p4',
      name: { ar: 'لاعب 4', en: 'Player 4' },
      cityId: 'riyadh',
      prizeHalalas: prizes[0],
    });
    expect(cash.map((c) => c.rank)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
  });

  it('BR-15: the youth award lists the top 3 aged 13-17 by nickname and award type only', () => {
    const h = build([
      youth(1),
      youth(2, { qualifyingMatches: 29 }),
      youth(3, { qualifyingMatches: 30 }),
      youth(4),
      youth(5),
    ]);
    expect(h.youth.map((y) => y.name.en)).toEqual(['Player 1', 'Player 3', 'Player 4']);
    for (const y of h.youth) expect(Object.keys(y).sort()).toEqual(['award', 'name', 'rank']);
    expect(h.cash).toEqual([]);
  });

  it('BR-15: someone who turned 18 before the month closed is not a youth winner', () => {
    expect(build([youth(1, { birthDate: '2008-11-30' })]).youth).toHaveLength(0);
    expect(build([youth(1, { birthDate: '2008-12-01' })]).youth).toHaveLength(1);
  });

  it('BR-16: a month is recorded only after 23:59:59 Riyadh time on its last day, and once', () => {
    const h = build([row(1)]);
    expect(monthCloseAt('2026-11').toISOString()).toBe('2026-11-30T20:59:59.000Z');
    expect(() => appendClose([], h, new Date('2026-11-30T20:59:59Z'))).toThrow('MONTH_NOT_CLOSED');
    const one = appendClose([], h, new Date('2026-12-01T00:00:00Z'));
    expect(one).toHaveLength(1);
    expect(appendClose(one, build([row(2)]), new Date('2026-12-02T00:00:00Z'))).toBe(one);
  });

  it('BR-16: closes every month missed since the last entry, in Riyadh time', () => {
    const now = new Date('2026-12-31T21:30:00Z'); // 1 January in Riyadh
    expect(monthsToClose([], now, 3)).toEqual(['2026-10', '2026-11', '2026-12']);
    const record = appendClose([], build([row(1)], '2026-10'), now);
    expect(monthsToClose(record, now, 3)).toEqual(['2026-11', '2026-12']);
    expect(addMonths('2026-12', 1)).toBe('2027-01');
  });

  it('BR-16: provisional for the 3-day review and the 48-hour appeal window, then final', () => {
    const h = { closedAt: '2026-11-30T20:59:59.000Z' };
    expect(honoursStatus(h, new Date('2026-12-05T20:59:58Z'), cfg)).toBe('provisional');
    expect(honoursStatus(h, new Date('2026-12-05T20:59:59Z'), cfg)).toBe('final');
  });

  it('BR-17, BR-18: a correction is a new entry with a reason and a second approver; the first one stays', () => {
    const now = new Date('2026-12-02T00:00:00Z');
    const first = appendClose([], build([row(1), row(2)]), now);
    const fixed = build([row(2)]);
    const by = { reason: 'Disqualified', actor: 'a', approver: 'b' };
    expect(() => appendCorrection(first, fixed, { ...by, approver: 'a' }, now)).toThrow();
    expect(() => appendCorrection(first, fixed, { ...by, reason: ' ' }, now)).toThrow();
    expect(() => appendCorrection([], fixed, by, now)).toThrow();
    const next = appendCorrection(first, fixed, by, now);
    expect(next).toHaveLength(2);
    expect(next[0]).toBe(first[0]);
    expect(honoursFor(next, '2026-11')?.cash.map((c) => c.playerId)).toEqual(['p2']);
  });

  it('FR-30: one champion per ladder division, and the Mirror best by score then time, nickname only', () => {
    const h = monthHonours(
      {
        month: '2026-11',
        rows: [row(1, { points: 900 }), row(2, { points: 850 }), row(3, { points: 0, counted: 0 })],
        prizes,
        mirror: [
          { name: { ar: 'أ', en: 'A' }, score: 90, timeMs: 30_000 },
          { name: { ar: 'ب', en: 'B' }, score: 100, timeMs: 50_000 },
          { name: { ar: 'ج', en: 'C' }, score: 100, timeMs: 40_000 },
        ],
      },
      cfg,
      eng,
    );
    expect(h.ladder).toEqual([
      { tierIndex: 2, division: 3, name: { ar: 'لاعب 1', en: 'Player 1' } },
    ]);
    expect(h.mirror?.name.en).toBe('C');
  });

  it('exports CSV without a city or amount for youth, and never as a formula', () => {
    const record = appendClose(
      [],
      build([row(1, { name: { ar: '=1+1', en: '=1+1' } }), youth(2)]),
      new Date('2026-12-02T00:00:00Z'),
    );
    const lines = honoursCsv(record, label).split('\r\n');
    expect(lines[1]).toBe("2026-11,close,2026-11-30T20:59:59.000Z,cash,1,'=1+1,riyadh,5000.00,");
    expect(lines[2]).toBe('2026-11,close,2026-11-30T20:59:59.000Z,youth,1,Player 2,,,in_kind');
  });
});
