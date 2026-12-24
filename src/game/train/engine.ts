import data from '@/data/trains.json';
import { shuffle } from '@/game/engine';
import type { Lang } from '@/i18n/strings';

/**
 * Word Train. Neighbouring words join into a phrase: tennis court, courtroom,
 * room heater. Solo: the first and last words are shown and the ones between
 * are spelled out from tiles. Duel: one player writes the train, the other
 * finds the hidden words against the clock, then they swap.
 */
export type TrainMode = 'solo' | 'duel';
/** easy: 4 words. hard: 5 words and more extra tiles. */
export type TrainLevel = 'easy' | 'hard';
export const TRAIN_LEVELS: TrainLevel[] = ['easy', 'hard'];
export const RUN_LENGTH = 5;
export const TRAIN_WORDS: Record<TrainLevel, number> = { easy: 4, hard: 5 };
export const SECONDS_OPTIONS = [60, 90, 120];
export const DUEL_ROUNDS = [1, 2, 3];
/** Letter tiles a hidden word may have, so it stays guessable and fits the screen. */
export const MIN_TILES = 2;
export const MAX_TILES = 7;
/** The two shown words can be longer, but still have to fit on a car. */
const MAX_END_TILES = 10;

/** A found word is worth `word`, less `letter` for each letter shown, never below 0. */
export const POINTS = { word: 10, letter: 5, bonus: 10 };

/** w: words as tiles; j: the joined phrases; x: extra tiles for each hidden word. */
type RawTrain = { w: string[][]; j: string[]; x: string[][] };
type LangData = Record<TrainLevel, RawTrain[]> & {
  /** The words that can follow each word; a leading + means they are written together. */
  links: Record<string, string[]>;
};
const DATA = data as unknown as Record<Lang, LangData>;

export type CarResult = 'clean' | 'helped' | 'skipped';
export type Train = {
  words: string[][];
  joined: string[];
  /** banks[i]: shuffled tiles for hidden word i (word i + 1 of the train). */
  banks: string[][];
};

export type TrainSettings = {
  mode: TrainMode;
  level: TrainLevel;
  /** The two duel players; a blank name falls back to "Player 1/2". */
  players: string[];
  /** Time to find one train in a duel. */
  seconds: number;
  rounds: number;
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

export type DuelState = {
  mode: 'duel';
  level: TrainLevel;
  players: string[];
  seconds: number;
  totalRounds: number;
  round: number;
  /** Each round has two halves, so both players write one train and find one. */
  half: 0 | 1;
  /** The train being found: a solo run of one. */
  ride: SoloState | null;
  /** This half's time, once it is over. */
  used: number;
  roundScores: number[];
  scores: number[];
  /** Total seconds each player needed. Breaks a tie on points. */
  times: number[];
  phase: 'set' | 'ready' | 'ride' | 'result' | 'round' | 'final';
};

export type TrainState = SoloState | DuelState;

export type TrainAction =
  | { type: 'startSolo'; lang: Lang; level: TrainLevel; ids: number[] }
  | { type: 'startDuel'; level: TrainLevel; players: string[]; seconds: number; rounds: number }
  | { type: 'setWords'; words: string[] }
  | { type: 'place'; tile: number }
  | { type: 'erase' }
  | { type: 'clear' }
  | { type: 'hint' }
  | { type: 'skip' }
  | { type: 'nextTrain' }
  | { type: 'go' }
  | { type: 'finish'; used: number }
  | { type: 'next' };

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

export function makeTrain(raw: RawTrain): Train {
  return {
    words: raw.w,
    joined: raw.j,
    banks: raw.w.slice(1, -1).map((w, i) => shuffle([...w, ...raw.x[i]])),
  };
}

export const allTrains = (lang: Lang, level: TrainLevel) => DATA[lang][level].map(makeTrain);

/** The letters of the word being spelled. */
export function wantedTiles(state: SoloState): string[] {
  return state.trains[state.index].words[state.car + 1];
}

export function placedTiles(state: SoloState): string[] {
  const bank = state.trains[state.index].banks[state.car];
  return state.placed.map((i) => bank[i]);
}

export const isFull = (state: SoloState) => state.placed.length === wantedTiles(state).length;
export const isRight = (state: SoloState) => placedTiles(state).join('|') === wantedTiles(state).join('|');

/** What the word being spelled is worth now. Each letter shown takes some off. */
export const wordWorth = (state: SoloState) => Math.max(0, POINTS.word - POINTS.letter * state.locked);

function finishCar(state: SoloState, result: CarResult): SoloState {
  const results = [...state.results, result];
  const train = state.trains[state.index];
  const done = results.length === train.banks.length;
  const gained =
    (result === 'skipped' ? 0 : wordWorth(state)) +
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

/* Words a player writes --------------------------------------------- */

// One tile per spoken letter: a consonant cluster with its vowel sign, or a
// vowel. JavaScript's own splitting would break clusters like ন্ত in two.
const JOINERS = '[\\u200c\\u200d]?';
const CONSONANT = '[ক-হৎ]়?';
const BANGLA_TILE = new RegExp(
  `(?:${CONSONANT}(?:${JOINERS}্${JOINERS}${CONSONANT})*|[অ-ঔ](?:্য)?)[া-ৌৗ]*[ঁংঃ]*(?:্\\u200c?)?`,
  'g',
);

/** Splits a word into letter tiles, or null if it isn't one plain Bangla or English word. */
export function splitWord(word: string): string[] | null {
  const clean = word.normalize('NFC').trim();
  if (/^[a-z]+$/i.test(clean)) return clean.toUpperCase().split('');
  const tiles = clean.match(BANGLA_TILE);
  return tiles && tiles.join('') === clean ? tiles : null;
}

/** Tiles are capital letters in English; a finished word reads normally. */
export function wordText(tiles: string[]) {
  const s = tiles.join('');
  return /^[A-Z]/.test(s) ? s[0] + s.slice(1).toLowerCase() : s;
}

export type WordProblem = 'empty' | 'letters' | 'short' | 'long' | 'repeat';

/** The first thing wrong with a written train, or null when it can be played. */
export function checkWords(words: string[]): { index: number; problem: WordProblem } | null {
  const seen = new Set<string>();
  for (let index = 0; index < words.length; index++) {
    if (!words[index].trim()) return { index, problem: 'empty' };
    const tiles = splitWord(words[index]);
    if (!tiles) return { index, problem: 'letters' };
    const hidden = index > 0 && index < words.length - 1;
    if (hidden && tiles.length < MIN_TILES) return { index, problem: 'short' };
    if (tiles.length > (hidden ? MAX_TILES : MAX_END_TILES)) return { index, problem: 'long' };
    const key = tiles.join('');
    if (seen.has(key)) return { index, problem: 'repeat' };
    seen.add(key);
  }
  return null;
}

const TILE_POOL = {
  bn: [...new Set([...DATA.bn.easy, ...DATA.bn.hard].flatMap((t) => t.w.flat()))],
  en: 'ABCDEFGHIKLMNOPRSTUWY'.split(''),
};

/** How two words are written together. A pair the list doesn't know is written apart. */
function joinedPhrase(a: string[], b: string[]) {
  const english = /^[A-Z]/.test(a[0]) && /^[A-Z]/.test(b[0]);
  const [x, y] = english ? [a.join('').toLowerCase(), b.join('').toLowerCase()] : [a.join(''), b.join('')];
  const known = DATA[english ? 'en' : 'bn'].links[x];
  return wordText(a) + (known?.includes(`+${y}`) ? '' : ' ') + y;
}

function trainFromWords(written: string[], level: TrainLevel): Train {
  const words = written.map((x) => splitWord(x) ?? []);
  const extra = words.slice(1, -1).map((tiles) => {
    const pool = /^[A-Z]/.test(tiles[0]) ? TILE_POOL.en : TILE_POOL.bn;
    const count = (level === 'easy' ? 2 : 3) + (tiles.length <= 2 ? 1 : 0);
    return shuffle(pool.filter((x) => !tiles.includes(x))).slice(0, count);
  });
  return makeTrain({ w: words, j: words.slice(1).map((x, i) => joinedPhrase(words[i], x)), x: extra });
}

/* Word cards: build a train by picking ------------------------------ */

/** Words that can go after `chosen` in a train of `count` words. */
function followers(lang: Lang, chosen: string[], count: number) {
  const hidden = chosen.length + 1 < count;
  return (DATA[lang].links[chosen[chosen.length - 1]] ?? [])
    .map((x) => x.replace('+', ''))
    .filter((x) => {
      if (chosen.includes(x)) return false;
      const size = splitWord(x)?.length ?? 0;
      return !hidden || (size >= MIN_TILES && size <= MAX_TILES);
    });
}

/** Can the train be finished with a real choice (2+ cards) at every step, bar `slack` of them? */
function hasChoice(lang: Lang, chosen: string[], count: number, slack: number): boolean {
  if (chosen.length === count) return true;
  const next = followers(lang, chosen, count);
  if (next.filter((x) => hasChoice(lang, [...chosen, x], count, slack)).length >= 2) return true;
  return slack > 0 && next.some((x) => hasChoice(lang, [...chosen, x], count, slack - 1));
}

/**
 * The cards to offer next: every one pairs with the last word and leads to a
 * full train. Easy always has two or more; Hard may have one step with a single card.
 */
export function cardsFor(lang: Lang, level: TrainLevel, chosen: string[]): string[] {
  const count = TRAIN_WORDS[level];
  let slack = level === 'hard' ? 1 : 0;
  if (chosen.length >= count) return [];
  if (chosen.length === 0) return Object.keys(DATA[lang].links).filter((x) => hasChoice(lang, [x], count, slack));
  for (let i = 1; ; i++) {
    const path = chosen.slice(0, i);
    const next = followers(lang, path, count);
    let offer = next.filter((x) => hasChoice(lang, [...path, x], count, slack));
    if (offer.length < 2 && slack > 0) {
      slack -= 1;
      offer = next.filter((x) => hasChoice(lang, [...path, x], count, slack));
    }
    if (i === chosen.length) return offer;
  }
}

/** A card's text: English words get a capital. */
export const cardText = (word: string) => word[0].toUpperCase() + word.slice(1);

/* Duel ------------------------------------------------------------- */

/** Who writes the train in this half. The first writer swaps every round. */
export function setterIndex(state: Pick<DuelState, 'round' | 'half'>) {
  return (state.round - 1 + state.half) % 2;
}

export function finderIndex(state: Pick<DuelState, 'round' | 'half'>) {
  return 1 - setterIndex(state);
}

/** Most points; level on points, least time; still level, a tie (null). */
export function duelWinner(state: Pick<DuelState, 'scores' | 'times'>): number | null {
  if (state.scores[0] !== state.scores[1]) return state.scores[0] > state.scores[1] ? 0 : 1;
  if (state.times[0] !== state.times[1]) return state.times[0] < state.times[1] ? 0 : 1;
  return null;
}

function newRun(level: TrainLevel, trains: Train[]): SoloState {
  return { mode: 'solo', level, trains, index: 0, car: 0, results: [], placed: [], locked: 0, score: 0, phase: 'ride' };
}

function duelReducer(state: DuelState, action: TrainAction): DuelState {
  switch (action.type) {
    case 'setWords':
      if (state.phase !== 'set' || action.words.length !== TRAIN_WORDS[state.level] || checkWords(action.words)) return state;
      return { ...state, ride: newRun(state.level, [trainFromWords(action.words, state.level)]), phase: 'ready' };
    case 'go':
      return state.phase === 'ready' ? { ...state, phase: 'ride' } : state;
    case 'finish': {
      if (state.phase !== 'ride' || !state.ride) return state;
      const me = finderIndex(state);
      const { score, results, trains } = state.ride;
      // Skipping or running out counts as the full time, so giving up fast never wins a tie.
      const foundAll = results.length === trains[0].banks.length && !results.includes('skipped');
      const time = foundAll ? action.used : state.seconds;
      return {
        ...state,
        phase: 'result',
        used: action.used,
        roundScores: state.roundScores.map((v, i) => (i === me ? score : v)),
        scores: state.scores.map((v, i) => (i === me ? v + score : v)),
        times: state.times.map((v, i) => (i === me ? v + time : v)),
      };
    }
    case 'next':
      if (state.phase === 'result') {
        if (state.half === 0) return { ...state, half: 1, ride: null, phase: 'set' };
        return { ...state, phase: state.round >= state.totalRounds ? 'final' : 'round' };
      }
      if (state.phase === 'round') return { ...state, round: state.round + 1, half: 0, ride: null, roundScores: [0, 0], phase: 'set' };
      return state;
    case 'place':
    case 'erase':
    case 'clear':
    case 'hint':
    case 'skip': {
      if (state.phase !== 'ride' || !state.ride) return state;
      const ride = soloReducer(state.ride, action);
      return ride === state.ride ? state : { ...state, ride };
    }
    default:
      return state;
  }
}

export function trainReducer(state: TrainState | null, action: TrainAction): TrainState | null {
  if (action.type === 'startSolo') {
    return newRun(
      action.level,
      action.ids.map((i) => makeTrain(DATA[action.lang][action.level][i])),
    );
  }
  if (action.type === 'startDuel') {
    return {
      mode: 'duel',
      level: action.level,
      players: action.players,
      seconds: action.seconds,
      totalRounds: action.rounds,
      round: 1,
      half: 0,
      ride: null,
      used: 0,
      roundScores: [0, 0],
      scores: [0, 0],
      times: [0, 0],
      phase: 'set',
    };
  }
  if (!state) return state;
  return state.mode === 'duel' ? duelReducer(state, action) : soloReducer(state, action);
}

function soloReducer(state: SoloState, action: TrainAction): SoloState {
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
