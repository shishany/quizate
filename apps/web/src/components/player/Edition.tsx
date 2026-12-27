'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { LangToggle, ProductMark, SampleChip } from '@/components/ui';
import { useT } from '@/i18n';
import { CHOOSER_PATH, EDITIONS, type Edition } from '@/lib/edition';
import { useEdition } from '@/lib/edition-context';
import { productName } from '@/lib/product';

/** Small header chip: the edition in use, back to the chooser. */
export function EditionChip() {
  const { edition } = useEdition();
  const { d } = useT();
  if (!edition) return null;
  return (
    <Link
      href={CHOOSER_PATH}
      aria-label={`${d.edition[edition].name}. ${d.edition.change}`}
      className={`inline-flex items-center gap-1 whitespace-nowrap rounded-full px-2 py-0.5 text-[11px] font-semibold leading-4 ${edition === 'mvp' ? 'bg-highlight/30 text-gold-ink' : 'bg-primary text-white'}`}
    >
      {d.edition[edition].chip}
      <span aria-hidden>⇄</span>
    </Link>
  );
}

/** "Try the game" opens here: the MVP edition or the full edition. */
export function EditionChooser() {
  const { edition, setEdition } = useEdition();
  const { d, locale } = useT();
  const router = useRouter();
  const pathname = usePathname();

  function choose(e: Edition) {
    setEdition(e);
    // Shown in place of another screen (first visit, a friend's invite link), that screen opens next.
    if (pathname.startsWith(CHOOSER_PATH)) router.push('/play');
  }

  return (
    <div className="mx-auto flex min-h-screen max-w-2xl flex-col px-4 py-6">
      <div className="mb-6 flex items-center justify-between gap-2">
        <Link href="/" className="flex items-center gap-2.5">
          <ProductMark />
          <span className="text-lg font-bold">{productName(locale)}</span>
        </Link>
        <div className="flex items-center gap-2">
          <SampleChip />
          <LangToggle all />
        </div>
      </div>
      <h1 className="text-2xl font-bold">{d.edition.title}</h1>
      <p className="mb-4 mt-1 text-muted">{d.edition.intro}</p>
      <div className="grid gap-4 sm:grid-cols-2">
        {EDITIONS.map((e) => (
          <button
            key={e}
            type="button"
            onClick={() => choose(e)}
            className={`flex flex-col rounded-2xl border-2 bg-card p-5 text-start shadow-sm hover:border-primary ${edition === e ? 'border-primary' : 'border-line'}`}
          >
            <span
              className={`mb-3 h-1.5 w-12 rounded-full ${e === 'mvp' ? 'bg-highlight' : 'bg-primary'}`}
              aria-hidden
            />
            <span className="flex flex-wrap items-center gap-2 text-lg font-bold">
              {d.edition[e].name}
              {edition === e && (
                <span className="rounded-full bg-info px-2 py-0.5 text-xs font-semibold text-brand-deep">
                  {d.edition.current}
                </span>
              )}
            </span>
            <span className="mt-1 text-sm text-muted">{d.edition[e].body}</span>
            <ul className="mt-3 flex-1 space-y-1 text-sm">
              {d.edition[e].items.map((x) => (
                <li key={x} className="flex gap-2">
                  <span className="text-primary" aria-hidden>
                    ✓
                  </span>
                  {x}
                </li>
              ))}
            </ul>
            <span className="mt-4 block w-full rounded-xl bg-action-strong px-4 py-2.5 text-center font-semibold text-white">
              {d.edition[e].cta}
            </span>
          </button>
        ))}
      </div>
      <p className="mt-4 text-center text-xs text-muted">{d.edition.note}</p>
    </div>
  );
}
