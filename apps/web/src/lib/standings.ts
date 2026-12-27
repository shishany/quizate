'use client';

import { useMemo } from 'react';
import { riyadhMonthKey } from '@quizate/game';
import { boardRows, type BoardRow } from './board';
import { sampleMonthResults } from './sample';
import { useStore } from './store';

export type { BoardRow };

/** This Riyadh month's ranking: sample players and the signed-in player, ordered by BR-10. */
export function useBoard(now = new Date()): {
  month: string;
  rows: BoardRow[];
  me: BoardRow | null;
} {
  const { state } = useStore();
  const month = riyadhMonthKey(now);
  const { config, myResults, player, matches } = state;

  // Regenerated per month (not per render) so the sample ranking stays still while you play.
  const sample = useMemo(() => sampleMonthResults(now, config), [month, config]);

  return useMemo(() => {
    const rows = boardRows(month, sample, { config, myResults, player, matches }, now);
    return { month, rows, me: rows.find((r) => r.me) ?? null };
  }, [sample, month, config, myResults, player, matches]);
}
