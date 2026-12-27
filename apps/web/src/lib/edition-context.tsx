'use client';

import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { FEATURE_FLAGS, type FeatureFlag } from '@quizate/game';
import { EDITION_KEY, editionFlags, isEdition, type Edition } from './edition';

interface EditionState {
  /** null until the player has chosen. */
  edition: Edition | null;
  ready: boolean;
  setEdition: (e: Edition) => void;
  on: (flag: FeatureFlag) => boolean;
  /** The full edition: also shows what has no flag of its own (XP and coins, question of the day, Nafath). */
  full: boolean;
}

/** Outside /play (landing, admin, showcase) there is no edition: the live flags apply. */
const Ctx = createContext<EditionState>({
  edition: null,
  ready: true,
  setEdition: () => undefined,
  on: (f) => FEATURE_FLAGS[f],
  full: true,
});

/** The choice lives in localStorage, so it is kept per browser. It never touches the app's saved state. */
export function EditionProvider({ children }: { children: ReactNode }) {
  const [edition, setEditionState] = useState<Edition | null>(null);
  const [ready, setReady] = useState(false);
  useEffect(() => {
    try {
      const saved = localStorage.getItem(EDITION_KEY);
      if (isEdition(saved)) setEditionState(saved);
    } catch {
      // storage blocked: ask again on this visit
    }
    setReady(true);
  }, []);
  const value = useMemo<EditionState>(() => {
    const flags = editionFlags(edition ?? 'full');
    return {
      edition,
      ready,
      setEdition: (e) => {
        setEditionState(e);
        try {
          localStorage.setItem(EDITION_KEY, e);
        } catch {
          // ignore
        }
      },
      on: (f) => flags[f],
      full: edition !== 'mvp',
    };
  }, [edition, ready]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export const useEdition = (): EditionState => useContext(Ctx);
