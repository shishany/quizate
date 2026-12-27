'use client';

import type { ReactNode } from 'react';
import { halalasToSar, type HonoursEntry } from '@quizate/game';
import { Badge, Card } from '@/components/ui';
import { useT } from '@/i18n';
import { ENG, ROMAN } from '@/lib/engagement';
import { cityById } from '@/lib/sample';

export function HonourRow({
  rank,
  title,
  sub,
  me,
  children,
}: {
  rank?: number;
  title: string;
  sub?: string;
  me?: boolean;
  children?: ReactNode;
}) {
  const { d, num } = useT();
  return (
    <li className={`flex items-center gap-3 px-4 py-2.5 ${me ? 'bg-highlight/25' : ''}`}>
      {rank !== undefined && (
        <span
          className={`tabular grid h-8 w-8 shrink-0 place-items-center rounded-full text-sm font-bold ${rank <= 3 ? 'bg-highlight/40 text-gold-ink' : 'bg-bg text-muted'}`}
        >
          {num(rank)}
        </span>
      )}
      <span className="min-w-0 flex-1">
        <span className="flex items-center gap-2">
          <span className="truncate font-semibold">{title}</span>
          {me && <Badge tone="brand">{d.lb.you}</Badge>}
        </span>
        {sub && <span className="block truncate text-xs text-muted">{sub}</span>}
      </span>
      <span className="shrink-0 text-end text-sm font-bold">{children}</span>
    </li>
  );
}

/** A closed month's winners. `full` adds the ladder champions and the Mirror best (full edition and admin). */
export function HonoursMonth({
  entry,
  full,
  playerId,
}: {
  entry: HonoursEntry;
  full: boolean;
  playerId?: string;
}) {
  const { d, fill, num, pick } = useT();
  return (
    <div className="space-y-4">
      <Card title={d.honours.cash}>
        <p className="-mt-1 mb-2 text-xs text-muted">{d.honours.cashNote}</p>
        {entry.cash.length === 0 ? (
          <p className="text-sm text-muted">{d.honours.cashEmpty}</p>
        ) : (
          <ol className="-mx-4 divide-y divide-line">
            {entry.cash.map((c) => (
              <HonourRow
                key={c.rank}
                rank={c.rank}
                title={pick(c.name)}
                sub={pick(cityById(c.cityId).name)}
                me={c.playerId === playerId}
              >
                <span className="tabular">
                  {fill(d.honours.sar, { n: halalasToSar(c.prizeHalalas) })}
                </span>
              </HonourRow>
            ))}
          </ol>
        )}
      </Card>

      <Card title={d.honours.youth}>
        <p className="-mt-1 mb-2 text-xs text-muted">{d.honours.youthNote}</p>
        {entry.youth.length === 0 ? (
          <p className="text-sm text-muted">{d.honours.youthEmpty}</p>
        ) : (
          <ol className="-mx-4 divide-y divide-line">
            {entry.youth.map((y) => (
              <HonourRow key={y.rank} rank={y.rank} title={pick(y.name)}>
                <Badge tone="ok">{d.honours.award[y.award]}</Badge>
              </HonourRow>
            ))}
          </ol>
        )}
      </Card>

      {full && entry.ladder.length > 0 && (
        <Card title={d.honours.ladder}>
          <p className="-mt-1 mb-2 text-xs text-muted">{d.honours.ladderNote}</p>
          <ul className="-mx-4 divide-y divide-line">
            {entry.ladder.map((l) => {
              const tier = ENG.ladder.tiers[l.tierIndex];
              return (
                <HonourRow key={`${l.tierIndex}-${l.division}`} title={pick(l.name)}>
                  <Badge tone="gold">
                    {tier ? pick(tier.name) : ''} {ROMAN[l.division] ?? ''}
                  </Badge>
                </HonourRow>
              );
            })}
          </ul>
        </Card>
      )}

      {full && entry.mirror && (
        <Card title={d.honours.mirror}>
          <ul className="-mx-4">
            <HonourRow title={pick(entry.mirror.name)}>
              {fill(d.honours.mirrorScore, {
                n: num(entry.mirror.score),
                s: num(entry.mirror.timeMs / 1000, 1),
              })}
            </HonourRow>
          </ul>
        </Card>
      )}
    </div>
  );
}
