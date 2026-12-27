'use client';

import { useState } from 'react';
import { honoursFor, honoursStatus } from '@quizate/game';
import { HonourRow, HonoursMonth } from '@/components/HonoursMonth';
import { Badge, Card, Notice } from '@/components/ui';
import { useT } from '@/i18n';
import { useEdition } from '@/lib/edition-context';
import { useBoard } from '@/lib/standings';
import { useStore } from '@/lib/store';

/** Honours board (both editions): the winners of each closed month, and the current month's live top 10. */
export default function HonoursPage() {
  const { state } = useStore();
  const { d, num, pick, monthName } = useT();
  const { full } = useEdition();
  const { month: current, rows } = useBoard();
  const closed = [...new Set(state.honours.map((h) => h.month))].sort().reverse();
  const [picked, setPicked] = useState<string | null>(null);
  const month = picked ?? closed[0] ?? current;
  const live = month === current;
  const entry = live ? undefined : honoursFor(state.honours, month);
  const status = entry ? honoursStatus(entry, new Date(), state.config) : null;

  return (
    <div className="space-y-4">
      <div>
        <div className="flex flex-wrap items-center gap-2">
          <h1 className="text-2xl font-bold">
            <span className="text-highlight" aria-hidden>
              ★
            </span>{' '}
            {d.honours.title}
          </h1>
          <Badge tone="violet">{d.common.sample}</Badge>
        </div>
        <p className="mt-1 text-sm text-muted">{d.honours.intro}</p>
      </div>

      <div
        role="group"
        aria-label={d.honours.month}
        className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1"
      >
        {[current, ...closed.filter((m) => m !== current)].map((m) => (
          <button
            key={m}
            type="button"
            aria-pressed={m === month}
            onClick={() => setPicked(m)}
            className={`shrink-0 rounded-full border px-3 py-1.5 text-sm font-semibold ${m === month ? 'border-primary bg-primary text-white' : 'border-line bg-card text-ink'}`}
          >
            {monthName(m)}
          </button>
        ))}
      </div>

      {live ? (
        <>
          <Card
            title={d.honours.liveTitle}
            action={<Badge tone="gold">{d.honours.inProgress}</Badge>}
          >
            <ol className="-mx-4 divide-y divide-line">
              {rows.slice(0, 10).map((r) => (
                <HonourRow key={r.playerId} rank={r.rank} title={pick(r.name)} me={r.me}>
                  <span className="tabular">{num(r.points, 1)}</span>{' '}
                  <span className="text-xs font-normal text-muted">{d.common.pts}</span>
                </HonourRow>
              ))}
            </ol>
          </Card>
          <Notice>{d.honours.liveNote}</Notice>
        </>
      ) : entry ? (
        <>
          <div className="flex flex-wrap gap-2">
            <Badge tone={status === 'final' ? 'ok' : 'warn'}>
              {status === 'final' ? d.honours.final : d.honours.provisional}
            </Badge>
            {entry.kind === 'correction' && <Badge tone="brand">{d.honours.corrected}</Badge>}
          </div>
          {status === 'provisional' && <Notice tone="warn">{d.honours.provisionalNote}</Notice>}
          <HonoursMonth entry={entry} full={full} playerId={state.player?.id} />
        </>
      ) : (
        <Notice>{d.honours.noneYet}</Notice>
      )}
      <p className="text-xs text-muted">{d.honours.sampleNote}</p>
    </div>
  );
}
