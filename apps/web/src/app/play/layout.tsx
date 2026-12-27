'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, type ReactNode } from 'react';
import { EditionChip, EditionChooser } from '@/components/player/Edition';
import { SignIn } from '@/components/player/SignIn';
import { LangToggle, Loading, ProductMark, SampleChip } from '@/components/ui';
import { useT } from '@/i18n';
import { live } from '@/lib/live';
import { CHOOSER_PATH, editionFlags, routeAllowed } from '@/lib/edition';
import { EditionProvider, useEdition } from '@/lib/edition-context';
import { productName } from '@/lib/product';
import { useStore } from '@/lib/store';

const ALL_NAV = [
  { href: '/play', key: 'home', icon: '⌂' },
  { href: '/play/ladder', key: 'ladder', icon: '⬆' },
  { href: '/play/leaderboard', key: 'leaderboard', icon: '▤' },
  { href: '/play/history', key: 'history', icon: '◷' },
  { href: '/play/profile', key: 'profile', icon: '◉' },
] as const;

const FOCUS_ROUTES = ['/play/ranked', '/play/practice', '/play/speed', '/play/mirror'];

export default function PlayerLayout({ children }: { children: ReactNode }) {
  return (
    <EditionProvider>
      <PlayerShell>{children}</PlayerShell>
    </EditionProvider>
  );
}

function PlayerShell({ children }: { children: ReactNode }) {
  const { edition, ready: editionReady, on } = useEdition();
  const router = useRouter();
  const { state, dispatch, ready } = useStore();
  const { d, locale } = useT();
  const pathname = usePathname();
  const focus = FOCUS_ROUTES.includes(pathname);
  const choosing = !edition || pathname.startsWith(CHOOSER_PATH);
  const allowed = choosing || routeAllowed(pathname, editionFlags(edition));
  const nav = ALL_NAV.filter((item) => item.key !== 'ladder' || on('ladder'));

  // A ranked match that is not running on this page any more was abandoned: settle it as a forfeit (BR-11, BR-12).
  useEffect(() => {
    if (ready && state.activeRanked && state.activeRanked.id !== live.matchId)
      dispatch({ type: 'rankedForfeitStale' });
  }, [ready, state.activeRanked, pathname, dispatch]);

  // A screen outside this edition is never shown: a bookmark or typed address goes to the edition's home.
  useEffect(() => {
    if (editionReady && !allowed) router.replace('/play');
  }, [editionReady, allowed, router]);
  const dropUrdu = ready && !choosing && state.locale === 'ur' && !on('locale_ur');
  useEffect(() => {
    if (dropUrdu) dispatch({ type: 'locale', locale: 'ar' });
  }, [dropUrdu, dispatch]);

  if (!ready || !editionReady) return <Loading />;
  if (choosing) return <EditionChooser />;
  if (!allowed || dropUrdu) return <Loading />;
  if (!state.player) return <SignIn />;

  return (
    <div className="mx-auto flex min-h-screen max-w-2xl flex-col">
      <header className="sticky top-0 z-20 flex items-center justify-between gap-3 border-b border-line/70 bg-white/90 px-4 py-3 backdrop-blur">
        <div className="flex items-center gap-2.5">
          <Link href="/play" aria-label={d.nav.home}>
            <ProductMark />
          </Link>
          <div className="flex flex-col items-start gap-0.5">
            <Link href="/play" className="font-bold leading-tight">
              {productName(locale)}
            </Link>
            <EditionChip />
          </div>
        </div>
        <div className="flex items-center gap-2">
          <SampleChip />
          {!focus && <LangToggle />}
        </div>
      </header>

      <main className={`flex-1 px-4 py-5 ${focus ? '' : 'pb-24'}`}>{children}</main>

      {!focus && (
        <nav
          aria-label={d.nav.home}
          className="fixed inset-x-0 bottom-0 z-20 border-t border-line bg-white/95 backdrop-blur"
        >
          <ul
            className="mx-auto grid max-w-2xl"
            style={{ gridTemplateColumns: `repeat(${nav.length}, minmax(0, 1fr))` }}
          >
            {nav.map((item) => {
              const active =
                item.href === '/play' ? pathname === '/play' : pathname.startsWith(item.href);
              return (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    aria-current={active ? 'page' : undefined}
                    className={`flex flex-col items-center gap-0.5 py-2.5 text-xs font-medium ${active ? 'text-brand' : 'text-muted hover:text-ink'}`}
                  >
                    <span aria-hidden className="text-lg leading-none">
                      {item.icon}
                    </span>
                    {d.nav[item.key]}
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>
      )}
    </div>
  );
}
