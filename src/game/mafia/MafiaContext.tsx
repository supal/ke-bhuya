import { createContext, useCallback, useContext, useMemo, useReducer, type ReactNode } from 'react';

import { useGame } from '@/game/GameContext';
import { usePersistentState } from '@/game/usePersistentState';
import { mafiaStrings, type MafiaStrings } from '@/i18n/mafia';
import { mafiaReducer, type MafiaAction, type MafiaSettings, type MafiaState } from './engine';

const DEFAULTS: MafiaSettings = {
  players: [],
  mafiaCount: 1,
  doctor: true,
  police: true,
  nightMode: 'pass',
  discussSeconds: 180,
};

type Ctx = {
  settings: MafiaSettings;
  updateSettings: (patch: Partial<MafiaSettings>) => void;
  game: MafiaState | null;
  dispatch: (a: MafiaAction) => void;
  end: () => void;
  m: MafiaStrings;
};

const MafiaContext = createContext<Ctx | null>(null);

function reducer(state: MafiaState | null, action: MafiaAction | { type: 'end' }) {
  return action.type === 'end' ? null : mafiaReducer(state, action);
}

export function MafiaProvider({ children }: { children: ReactNode }) {
  const { lang } = useGame();
  const [settings, updateSettings] = usePersistentState<MafiaSettings>('kebhuya.mafia.v1', DEFAULTS);
  const [game, dispatchRaw] = useReducer(reducer, null);
  const dispatch = useCallback((a: MafiaAction) => dispatchRaw(a), []);
  const end = useCallback(() => dispatchRaw({ type: 'end' }), []);

  const value = useMemo(
    () => ({ settings, updateSettings, game, dispatch, end, m: mafiaStrings[lang] }),
    [settings, updateSettings, game, dispatch, end, lang],
  );
  return <MafiaContext.Provider value={value}>{children}</MafiaContext.Provider>;
}

export function useMafia() {
  const ctx = useContext(MafiaContext);
  if (!ctx) throw new Error('useMafia must be used inside MafiaProvider');
  return ctx;
}
