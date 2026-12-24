import { createContext, useCallback, useContext, useMemo, useReducer, type ReactNode } from 'react';

import { useGame } from '@/game/GameContext';
import { usePersistentState } from '@/game/usePersistentState';
import { trainStrings, type TrainStrings } from '@/i18n/train';
import { pickTrains, trainKey, trainReducer, type TrainAction, type TrainLevel, type TrainSettings, type TrainState } from './engine';

const DEFAULTS: TrainSettings = { mode: 'solo', level: 'easy', players: ['', ''], seconds: 90, rounds: 2, seen: {}, best: {} };

type Ctx = {
  settings: TrainSettings;
  updateSettings: (patch: Partial<TrainSettings>) => void;
  game: TrainState | null;
  dispatch: (a: TrainAction) => void;
  /** Starts a solo run with trains that haven't come up lately. */
  startSolo: (level: TrainLevel) => void;
  end: () => void;
  w: TrainStrings;
};

const TrainContext = createContext<Ctx | null>(null);

function reducer(state: TrainState | null, action: TrainAction | { type: 'end' }) {
  return action.type === 'end' ? null : trainReducer(state, action);
}

export function TrainProvider({ children }: { children: ReactNode }) {
  const { lang } = useGame();
  const [settings, updateSettings] = usePersistentState<TrainSettings>('kebhuya.train.v1', DEFAULTS);
  const [game, dispatchRaw] = useReducer(reducer, null);
  const dispatch = useCallback((a: TrainAction) => dispatchRaw(a), []);
  const end = useCallback(() => dispatchRaw({ type: 'end' }), []);
  const startSolo = useCallback(
    (level: TrainLevel) => {
      const key = trainKey(lang, level);
      const { ids, seen } = pickTrains(lang, level, settings.seen[key] ?? []);
      updateSettings({ seen: { ...settings.seen, [key]: seen } });
      dispatchRaw({ type: 'startSolo', lang, level, ids });
    },
    [lang, settings.seen, updateSettings],
  );

  const value = useMemo(
    () => ({ settings, updateSettings, game, dispatch, startSolo, end, w: trainStrings[lang] }),
    [settings, updateSettings, game, dispatch, startSolo, end, lang],
  );
  return <TrainContext.Provider value={value}>{children}</TrainContext.Provider>;
}

export function useTrain() {
  const ctx = useContext(TrainContext);
  if (!ctx) throw new Error('useTrain must be used inside TrainProvider');
  return ctx;
}
