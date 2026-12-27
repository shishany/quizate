import {
  DEFAULT_ENGAGEMENT,
  DAY_MS,
  addMonths,
  appendClose,
  monthCloseAt,
  monthHonours,
  monthlyPoolHalalas,
  monthsToClose,
  riyadhDayKey,
  riyadhMonthKey,
  scaledPrizeTable,
  type MirrorRun,
  type MonthHonours,
} from '@quizate/game';
import { sampleCampaigns } from '@/data/sponsors';
import { boardRows, sampleMirrorDay } from './board';
import { sampleMonthResults } from './sample';
import { fundingForMonth } from './sponsorship';
import type { DemoState } from './types';

/** Past months the sample version starts with. */
export const SAMPLE_HONOUR_MONTHS = 3;

export const previousMonth = (now: Date): string => addMonths(riyadhMonthKey(now), -1);

/** The month's prize per place, scaled to the sponsor funding (CR v3 section 9). */
export function scaledPrizes(
  state: Pick<DemoState, 'config' | 'campaignPrices' | 'sponsorEvents'>,
  month: string,
  close: Date,
): { funding: number; pool: number; scaled: number[] } {
  const table = state.config.prizeTableHalalas;
  const funding = fundingForMonth(
    sampleCampaigns(close, state.campaignPrices, state.config.sponsor.defaultPricePer1000Halalas),
    state.sponsorEvents,
    month,
    close,
  );
  const pool = monthlyPoolHalalas(table, funding);
  return { funding, pool, scaled: scaledPrizeTable(table, pool) };
}

function mirrorRuns(state: DemoState, month: string, close: Date): MirrorRun[] {
  const player = state.player ?? state.savedAccount;
  const runs: MirrorRun[] = [];
  for (let t = Date.parse(`${month}-01T12:00:00+03:00`); t < close.getTime(); t += DAY_MS) {
    const at = new Date(t);
    runs.push(...sampleMirrorDay(at, state.config));
    const mine = state.mirror[riyadhDayKey(at)];
    if (mine && player)
      runs.push({
        name: { ar: player.name, en: player.name },
        score: mine.score,
        timeMs: mine.timeMs,
      });
  }
  return runs;
}

/** Winners of a closed month, from the same ranking, prize pool and Mirror boards the app shows. */
export function honoursOfMonth(state: DemoState, month: string): MonthHonours {
  const close = monthCloseAt(month);
  const rows = boardRows(
    month,
    sampleMonthResults(close, state.config),
    { ...state, player: state.player ?? state.savedAccount },
    close,
  );
  return monthHonours(
    {
      month,
      rows,
      prizes: scaledPrizes(state, month, close).scaled,
      mirror: mirrorRuns(state, month, close),
    },
    state.config,
    DEFAULT_ENGAGEMENT,
  );
}

/** BR-16: records every month that has closed since the last entry. Returns the same state when none has. */
export function closeDueMonths(state: DemoState, now = new Date()): DemoState {
  const due = monthsToClose(state.honours, now, SAMPLE_HONOUR_MONTHS);
  if (!due.length) return state;
  const honours = due.reduce(
    (record, month) => appendClose(record, honoursOfMonth(state, month), now),
    state.honours as readonly DemoState['honours'][number][],
  );
  return { ...state, honours: [...honours] };
}
