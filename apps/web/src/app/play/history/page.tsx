'use client';

import { Badge, Card } from '@/components/ui';
import { useT } from '@/i18n';
import { useEdition } from '@/lib/edition-context';
import { useStore } from '@/lib/store';

export default function HistoryPage() {
  const { state } = useStore();
  const { d, fill, num, pick, date } = useT();
  const { full } = useEdition();
  // The account is shared by both editions: the MVP edition lists its 1v1 matches only.
  const matches = full ? state.matches : state.matches.filter((m) => m.mode === 'ranked');

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold">{d.history.title}</h1>
      {matches.length === 0 ? (
        <Card>
          <p className="text-muted">{d.history.empty}</p>
        </Card>
      ) : (
        <Card className="p-0 sm:p-0">
          <ul className="divide-y divide-line">
            {matches.map((m) => {
              const key = m.forfeit ? 'forfeit' : (m.outcome ?? 'done');
              const tone =
                key === 'win' ? 'ok' : key === 'draw' || key === 'done' ? 'brand' : 'bad';
              return (
                <li key={m.id} className="flex items-center gap-3 px-4 py-3">
                  <Badge tone={tone} className="w-16 justify-center">
                    {d.result[key]}
                  </Badge>
                  <div className="min-w-0 flex-1">
                    <div className="truncate font-semibold">
                      {m.opponent
                        ? fill(d.history.vs, { name: pick(m.opponent.name) })
                        : d.history.bot}
                    </div>
                    <div className="truncate text-xs text-muted">
                      {m.mode === 'ranked'
                        ? d.match.ranked
                        : m.mode === 'speed'
                          ? d.speed.title
                          : d.match.practice}{' '}
                      · {date(m.at, true)}
                    </div>
                  </div>
                  <div className="tabular text-end">
                    <div className="font-bold">
                      {num(m.myScore)} : {m.opponentScore === null ? '—' : num(m.opponentScore)}
                    </div>
                    {m.mode === 'ranked' && (
                      <div className="text-xs text-muted">
                        +{num(m.monthlyPoints, 1)} {d.common.pts}
                      </div>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        </Card>
      )}
    </div>
  );
}
