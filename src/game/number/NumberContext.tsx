import { createContext, useCallback, useContext, useMemo, useReducer, type ReactNode } from 'react';

import { useGame } from '@/game/GameContext';
import { usePersistentState } from '@/game/usePersistentState';
import { numberStrings, type NumberStrings } from '@/i18n/number';
import { EMPTY_STATS, numberReducer, type NumberAction, type NumberSettings, type NumberState } from './engine';

const DEFAULTS: NumberSettings = {
  mode: 'solo',
  level: 'easy',
  players: ['', ''],
  rounds: 3,
  stats: { easy: EMPTY_STATS, hard: EMPTY_STATS },
};

type Ctx = {
  settings: NumberSettings;
  updateSettings: (patch: Partial<NumberSettings>) => void;
  game: NumberState | null;
  dispatch: (a: NumberAction) => void;
  end: () => void;
  n: NumberStrings;
};

const NumberContext = createContext<Ctx | null>(null);

function reducer(state: NumberState | null, action: NumberAction | { type: 'end' }) {
  return action.type === 'end' ? null : numberReducer(state, action);
}

export function NumberProvider({ children }: { children: ReactNode }) {
  const { lang } = useGame();
  const [settings, updateSettings] = usePersistentState<NumberSettings>('kebhuya.number.v1', DEFAULTS);
  const [game, dispatchRaw] = useReducer(reducer, null);
  const dispatch = useCallback((a: NumberAction) => dispatchRaw(a), []);
  const end = useCallback(() => dispatchRaw({ type: 'end' }), []);

  const value = useMemo(
    () => ({ settings, updateSettings, game, dispatch, end, n: numberStrings[lang] }),
    [settings, updateSettings, game, dispatch, end, lang],
  );
  return <NumberContext.Provider value={value}>{children}</NumberContext.Provider>;
}

export function useNumber() {
  const ctx = useContext(NumberContext);
  if (!ctx) throw new Error('useNumber must be used inside NumberProvider');
  return ctx;
}
