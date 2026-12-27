'use client';

import Link from 'next/link';
import { useState } from 'react';
import { honoursCsv, honoursFor, honoursStatus } from '@quizate/game';
import { HonoursMonth } from '@/components/HonoursMonth';
import { Badge, Button, Notice } from '@/components/ui';
import { useT } from '@/i18n';
import { ENG, ROMAN } from '@/lib/engagement';
import { cityById } from '@/lib/sample';
import { useStore } from '@/lib/store';

/** Read-only view of the honours record, with a CSV export of every entry. The export is audited. */
export default function AdminHonoursPage() {
  const { state, dispatch } = useStore();
  const { d, fill, date, pick, monthName } = useT();
  const months = [...new Set(state.honours.map((h) => h.month))].sort().reverse();
  const [picked, setPicked] = useState<string | null>(null);
  const entry = honoursFor(state.honours, picked ?? months[0] ?? '');

  function exportCsv() {
    const csv = honoursCsv(state.honours, {
      name: pick,
      city: (id) => pick(cityById(id).name),
      division: (l) => {
        const tier = ENG.ladder.tiers[l.tierIndex];
        return `${tier ? pick(tier.name) : ''} ${ROMAN[l.division] ?? ''}`.trim();
      },
    });
    // The byte-order mark makes Excel read the Arabic names as UTF-8.
    const url = URL.createObjectURL(new Blob(['\ufeff', csv], { type: 'text/csv;charset=utf-8' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = 'honours.csv';
    a.click();
    URL.revokeObjectURL(url);
    dispatch({ type: 'honoursExported' });
  }

  return (
    <div className="space-y-4">
      <Link href="/admin/prizes" className="text-sm font-semibold text-primary">
        {d.honours.back}
      </Link>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <h1 className="text-2xl font-bold">{d.honours.title}</h1>
          <Badge tone="violet">{d.common.sample}</Badge>
        </div>
        <Button variant="secondary" size="sm" onClick={exportCsv} disabled={!months.length}>
          {d.sponsors.exportCsv}
        </Button>
      </div>
      <Notice>{d.honours.adminNote}</Notice>
      {entry ? (
        <>
          <label className="flex items-center gap-2 text-sm font-medium">
            {d.honours.month}
            <select
              className="rounded-lg border border-line bg-card px-3 py-1.5"
              value={entry.month}
              onChange={(e) => setPicked(e.target.value)}
            >
              {months.map((m) => (
                <option key={m} value={m}>
                  {monthName(m)}
                </option>
              ))}
            </select>
          </label>
          <div className="flex flex-wrap items-center gap-2 text-xs text-muted">
            <Badge
              tone={honoursStatus(entry, new Date(), state.config) === 'final' ? 'ok' : 'warn'}
            >
              {d.honours[honoursStatus(entry, new Date(), state.config)]}
            </Badge>
            {entry.kind === 'correction' && <Badge tone="brand">{d.honours.corrected}</Badge>}
            {fill(d.honours.recorded, { date: date(entry.recordedAt) })}
          </div>
          <HonoursMonth entry={entry} full />
        </>
      ) : (
        <Notice>{d.honours.noneYet}</Notice>
      )}
      <p className="text-xs text-muted">{d.honours.sampleNote}</p>
    </div>
  );
}
