import data from '@/data/trains.json';
import { shuffle } from '@/game/engine';
import type { Lang } from '@/i18n/strings';

/**
 * Word Train. Neighbouring words join into a phrase: tennis court, courtroom,
 * room heater. Solo: the first and last words are shown and the ones between
 * are spelled out from tiles. Party: players say the next word aloud against
 * the clock; the group decides if it counts.
 */
export type TrainMode = 'solo' | 'party';
/** easy: 4 words, first letter shown. hard: 5 words, no letter shown. */
export type TrainLevel = 'easy' | 'hard';
export const TRAIN_LEVELS: TrainLevel[] = ['easy', 'hard'];
export const RUN_LENGTH = 5;
export const LIVES = 3;
export const MIN_PARTY = 2;
export const MAX_PARTY = 8;
export const SECONDS_OPTIONS = [10, 15, 20];

export const POINTS = { clean: 10, helped: 5, bonus: 10 };

/** w: words as tiles; j: the joined phrases; x: extra tiles for each hidden word. */
type RawTrain = { w: string[][]; j: string[]; x: string[][] };
type LangData = { easy: RawTrain[]; hard: RawTrain[]; starts: string[] };
const DATA = data as Record<Lang, LangData>;

export type CarResult = 'clean' | 'helped' | 'skipped';
export type Train = {
  words: string[][];
  joined: string[];
  /** banks[i]: shuffled tiles for hidden word i (word i + 1 of the train). */
  banks: string[][];
};

export type TrainStats = { runs: number; best: number };
export type TrainSettings = {
  mode: TrainMode;
  level: TrainLevel;
  players: string[];
  seconds: number;
  /** Trains already played, by language and level, so they don't repeat early. */
  seen: Record<string, number[]>;
  best: Record<string, number>;
};

export type SoloState = {
  mode: 'solo';
  level: TrainLevel;
  trains: Train[];
  index: number;
  /** Which hidden word is being spelled. */
  car: number;
  results: CarResult[];
  /** Bank positions placed so far, in order. The first `locked` came from hints. */
  placed: number[];
  locked: number;
  score: number;
  phase: 'ride' | 'arrived' | 'final';
};

export type PartyState = {
  mode: 'party';
  players: string[];
  seconds: number;
  lives: number[];
  current: number;
  /** Counts every turn, so each one gets a fresh clock. */
  turn: number;
  /** Cars on the train now, with the start word as the first. */
  cars: number;
  longest: number;
  start: string;
  usedStarts: string[];
  /** Who lost a life last, shown on the next hand-over. */
  lostBy: number | null;
  phase: 'ready' | 'turn' | 'final';
};

export type TrainState = SoloState | PartyState;

export type TrainAction =
  | { type: 'startSolo'; lang: Lang; level: TrainLevel; ids: number[] }
  | { type: 'startParty'; lang: Lang; players: string[]; seconds: number }
  | { type: 'place'; tile: number }
  | { type: 'erase' }
  | { type: 'clear' }
  | { type: 'hint' }
  | { type: 'skip' }
  | { type: 'nextTrain' }
  | { type: 'go' }
  | { type: 'agree' }
  | { type: 'miss'; lang: Lang };

export const trainKey = (lang: Lang, level: TrainLevel) => `${lang}-${level}`;
export const trainCount = (lang: Lang, level: TrainLevel) => DATA[lang][level].length;

/** Picks the next run's trains, starting the list over once too few are left. */
export function pickTrains(lang: Lang, level: TrainLevel, seen: number[]): { ids: number[]; seen: number[] } {
  const all = DATA[lang][level].map((_, i) => i);
  let left = all.filter((i) => !seen.includes(i));
  let before = seen;
  if (left.length < RUN_LENGTH) {
    left = all;
    before = [];
  }
  const ids = shuffle(left).slice(0, RUN_LENGTH);
  return { ids, seen: [...before, ...ids] };
}

export function makeTrain(raw: RawTrain, level: TrainLevel): Train {
  return {
    words: raw.w,
    joined: raw.j,
    banks: raw.w.slice(1, -1).map((w, i) => shuffle([...(level === 'easy' ? w.slice(1) : w), ...raw.x[i]])),
  };
}

export const allTrains = (lang: Lang, level: TrainLevel) => DATA[lang][level].map((r) => makeTrain(r, level));

/** Tiles the player still has to place: all of the word, or all but its first letter on Easy. */
export function wantedTiles(state: SoloState): string[] {
  const word = state.trains[state.index].words[state.car + 1];
  return state.level === 'easy' ? word.slice(1) : word;
}

export function placedTiles(state: SoloState): string[] {
  const bank = state.trains[state.index].banks[state.car];
  return state.placed.map((i) => bank[i]);
}

export const isFull = (state: SoloState) => state.placed.length === wantedTiles(state).length;
export const isRight = (state: SoloState) => placedTiles(state).join('|') === wantedTiles(state).join('|');

function finishCar(state: SoloState, result: CarResult): SoloState {
  const results = [...state.results, result];
  const train = state.trains[state.index];
  const done = results.length === train.banks.length;
  const gained =
    (result === 'clean' ? POINTS.clean : result === 'helped' ? POINTS.helped : 0) +
    (done && results.every((r) => r === 'clean') ? POINTS.bonus : 0);
  return {
    ...state,
    results,
    score: state.score + gained,
    placed: [],
    locked: 0,
    car: done ? state.car : state.car + 1,
    phase: done ? 'arrived' : 'ride',
  };
}

function newStart(lang: Lang, used: string[]) {
  const all = DATA[lang].starts;
  const left = all.filter((w) => !used.includes(w));
  return shuffle(left.length ? left : all)[0];
}

/** The next player after `from` who still has lives. */
export function nextAlive(lives: number[], from: number) {
  for (let k = 1; k <= lives.length; k++) {
    const i = (from + k) % lives.length;
    if (lives[i] > 0) return i;
  }
  return from;
}

export function trainReducer(state: TrainState | null, action: TrainAction): TrainState | null {
  if (action.type === 'startSolo') {
    return {
      mode: 'solo',
      level: action.level,
      trains: action.ids.map((i) => makeTrain(DATA[action.lang][action.level][i], action.level)),
      index: 0,
      car: 0,
      results: [],
      placed: [],
      locked: 0,
      score: 0,
      phase: 'ride',
    };
  }
  if (action.type === 'startParty') {
    const start = newStart(action.lang, []);
    return {
      mode: 'party',
      players: action.players,
      seconds: action.seconds,
      lives: action.players.map(() => LIVES),
      current: 0,
      turn: 0,
      cars: 1,
      longest: 1,
      start,
      usedStarts: [start],
      lostBy: null,
      phase: 'ready',
    };
  }
  if (!state) return state;

  if (state.mode === 'party') {
    switch (action.type) {
      case 'go':
        return state.phase === 'ready' ? { ...state, phase: 'turn', turn: state.turn + 1 } : state;
      case 'agree': {
        if (state.phase !== 'turn') return state;
        const cars = state.cars + 1;
        return {
          ...state,
          cars,
          longest: Math.max(state.longest, cars),
          current: nextAlive(state.lives, state.current),
          turn: state.turn + 1,
        };
      }
      case 'miss': {
        if (state.phase !== 'turn') return state;
        const lives = state.lives.map((v, i) => (i === state.current ? v - 1 : v));
        const current = nextAlive(lives, state.current);
        if (lives.filter((v) => v > 0).length <= 1) return { ...state, lives, current, lostBy: state.current, phase: 'final' };
        const start = newStart(action.lang, state.usedStarts);
        return {
          ...state,
          lives,
          current,
          cars: 1,
          start,
          usedStarts: state.usedStarts.includes(start) ? [start] : [...state.usedStarts, start],
          lostBy: state.current,
          phase: 'ready',
        };
      }
      default:
        return state;
    }
  }

  if (action.type === 'nextTrain') {
    if (state.phase !== 'arrived') return state;
    if (state.index + 1 >= state.trains.length) return { ...state, phase: 'final' };
    return { ...state, index: state.index + 1, car: 0, results: [], placed: [], locked: 0, phase: 'ride' };
  }
  if (state.phase !== 'ride') return state;

  switch (action.type) {
    case 'place': {
      if (isFull(state) || state.placed.includes(action.tile)) return state;
      const next = { ...state, placed: [...state.placed, action.tile] };
      return isFull(next) && isRight(next) ? finishCar(next, state.locked ? 'helped' : 'clean') : next;
    }
    case 'erase':
      return state.placed.length > state.locked ? { ...state, placed: state.placed.slice(0, -1) } : state;
    case 'clear':
      return { ...state, placed: state.placed.slice(0, state.locked) };
    case 'hint': {
      // Keep the hinted tiles, drop the rest, and lock in the next right one.
      const kept = state.placed.slice(0, state.locked);
      const bank = state.trains[state.index].banks[state.car];
      const want = wantedTiles(state)[state.locked];
      const tile = bank.findIndex((t, i) => t === want && !kept.includes(i));
      if (tile < 0) return state;
      const next = { ...state, placed: [...kept, tile], locked: state.locked + 1 };
      return isFull(next) ? finishCar(next, 'helped') : next;
    }
    case 'skip':
      return finishCar(state, 'skipped');
    default:
      return state;
  }
}
