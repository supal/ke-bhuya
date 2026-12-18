import wordData from '@/data/words.json';

import type { Clue } from './clues';

export type LocalText = { bn: string; en: string };
export type WordLang = 'bn' | 'en';
/**
 * A topic. Its Bangla and English words are separate lists, not translations:
 * an English game uses English words that are known around the world.
 */
export type Category = { id: string; name: LocalText; words: Record<WordLang, string[]> };

export const CATEGORIES: Category[] = wordData.categories;

/**
 * A round's topic id. English games use "en:<topic>", which is also where
 * their clues are kept (clues.json).
 */
export function roundCategoryId(categoryId: string, lang: WordLang): string {
  return lang === 'en' ? `en:${categoryId}` : categoryId;
}

export const MIN_PLAYERS = 3;
export const MAX_PLAYERS = 12;
/** Points per round. */
export const IMPOSTER_WIN_POINTS = 2;
export const GROUP_WIN_POINTS = 1;

export type BotLevel = 'easy' | 'medium' | 'hard';
export const BOT_LEVELS: BotLevel[] = ['easy', 'medium', 'hard'];

export type Settings = {
  /** Friends' names, for playing together. */
  players: string[];
  imposterCount: 1 | 2;
  categoryIds: string[];
  showHint: boolean;
  timerOn: boolean;
  timerSeconds: number;
  /** 'solo': one person plus computer players. */
  mode: 'friends' | 'solo';
  /** The person's own name when playing solo. */
  soloName: string;
  /** Computer players (indexes into BOT_NAMES) for solo play… */
  soloBots: number[];
  /** …and any computer players added to a game with friends. */
  bots: number[];
  botLevel: BotLevel;
};

/** One seat at the table: a person or a computer player. */
export type Seat = { name: string; bot: boolean };

export type Phase = 'pass' | 'clues' | 'vote' | 'result';
export type Outcome = 'imposter' | 'group';

export type Round = {
  number: number;
  categoryId: string;
  word: LocalText;
  /** Indexes into `players`. */
  imposters: number[];
  /** Player indexes in the order they give clues. */
  clueOrder: number[];
  /** With computer players, clues are given on screen: clues[i] lists player i's clues. */
  clues: Clue[][];
  /** How many times the clues go round the table (computer games only). */
  clueRounds: number;
};

export type GameState = {
  players: string[];
  /** bot[i] is true for computer players. */
  bot: boolean[];
  botLevel: BotLevel;
  scores: number[];
  showHint: boolean;
  timerSeconds: number | null;
  imposterCount: 1 | 2;
  categoryIds: string[];
  usedWords: string[];
  /** The language of the game's words, fixed when it starts. */
  lang: WordLang;
  round: Round;
  phase: Phase;
  revealIndex: number;
  clueIndex: number;
  votedIndex: number | null;
  /** null while the caught imposter's last chance is pending. */
  outcome: Outcome | null;
};

export type GameAction =
  | { type: 'start'; settings: Settings & { lang?: WordLang }; seats: Seat[] }
  | { type: 'nextReveal' }
  | { type: 'nextClue' }
  /** A clue typed, picked or made up by a computer, for the player whose turn it is. */
  | { type: 'giveClue'; clue: Clue }
  | { type: 'goVote' }
  | { type: 'vote'; index: number }
  | { type: 'lastChance'; guessedRight: boolean }
  | { type: 'nextRound' };

export function shuffle<T>(items: T[]): T[] {
  const a = [...items];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export function categoryById(id: string): Category | undefined {
  const base = id.startsWith('en:') ? id.slice(3) : id;
  return CATEGORIES.find((c) => c.id === base);
}

/** Picks a word not used yet in this session; starts over once every word is used. */
function pickWord(categoryIds: string[], usedWords: string[], lang: WordLang) {
  const pool = categoryIds.flatMap((cid) => {
    const cat = categoryById(cid);
    const id = roundCategoryId(cid, lang);
    // The word is the same in both fields, so screens can show word[lang] as before.
    return cat ? cat.words[lang].map((w, i) => ({ key: `${id}:${i}`, categoryId: id, word: { bn: w, en: w } })) : [];
  });
  if (pool.length === 0) throw new Error('No words in the selected categories');
  const fresh = pool.filter((p) => !usedWords.includes(p.key));
  const source = fresh.length > 0 ? fresh : pool;
  const pick = source[Math.floor(Math.random() * source.length)];
  return { pick, usedWords: fresh.length > 0 ? [...usedWords, pick.key] : [pick.key] };
}

/**
 * How many times the clues go round the circle. Small groups go twice, big
 * ones once, so a round stays short. With computer players every clue has to
 * come from the word's clue list (eight per word), so they only go twice
 * while the honest players can't run out of fresh clues.
 */
export function clueRoundsFor(playerCount: number, imposterCount: number, withBots: boolean): number {
  if (withBots) return playerCount - imposterCount <= 3 ? 2 : 1;
  return playerCount <= 6 ? 2 : 1;
}

function newRound(
  number: number,
  playerCount: number,
  imposterCount: number,
  categoryIds: string[],
  usedWords: string[],
  withBots: boolean,
  lang: WordLang,
): { round: Round; usedWords: string[] } {
  const { pick, usedWords: nextUsed } = pickWord(categoryIds, usedWords, lang);
  const indexes = Array.from({ length: playerCount }, (_, i) => i);
  const imposters = shuffle(indexes).slice(0, imposterCount).sort((a, b) => a - b);
  // Clues start from a random player and go around the circle.
  const first = Math.floor(Math.random() * playerCount);
  const clueOrder = indexes.map((i) => (first + i) % playerCount);
  return {
    round: {
      number,
      categoryId: pick.categoryId,
      word: pick.word,
      imposters,
      clueOrder,
      clues: indexes.map(() => []),
      clueRounds: clueRoundsFor(playerCount, imposterCount, withBots),
    },
    usedWords: nextUsed,
  };
}

function applyScores(state: GameState, outcome: Outcome): number[] {
  const { imposters } = state.round;
  return state.scores.map((s, i) => {
    const isImposter = imposters.includes(i);
    if (outcome === 'imposter') return isImposter ? s + IMPOSTER_WIN_POINTS : s;
    return isImposter ? s : s + GROUP_WIN_POINTS;
  });
}

export function hasBots(state: Pick<GameState, 'bot'>) {
  return state.bot.some(Boolean);
}

/** The first person (not computer) at or after `from`, or -1. */
export function nextHuman(state: Pick<GameState, 'bot'>, from: number) {
  for (let i = from; i < state.bot.length; i++) if (!state.bot[i]) return i;
  return -1;
}

export function humanIndexes(state: Pick<GameState, 'bot'>) {
  return state.bot.flatMap((b, i) => (b ? [] : [i]));
}

/** Whose turn it is to give a clue. */
export function currentCluer(state: GameState) {
  const { clueOrder } = state.round;
  return clueOrder[state.clueIndex % clueOrder.length];
}

export function startGame(settings: Settings & { lang?: WordLang }, seats: Seat[]): GameState {
  const players = seats.map((s) => s.name.trim());
  const bot = seats.map((s) => s.bot);
  const lang = settings.lang ?? 'bn';
  const { round, usedWords } = newRound(
    1,
    players.length,
    settings.imposterCount,
    settings.categoryIds,
    [],
    bot.some(Boolean),
    lang,
  );
  return {
    players,
    bot,
    botLevel: settings.botLevel,
    scores: players.map(() => 0),
    showHint: settings.showHint,
    timerSeconds: settings.timerOn ? settings.timerSeconds : null,
    imposterCount: settings.imposterCount,
    categoryIds: settings.categoryIds,
    usedWords,
    lang,
    round,
    phase: 'pass',
    revealIndex: Math.max(0, nextHuman({ bot }, 0)),
    clueIndex: 0,
    votedIndex: null,
    outcome: null,
  };
}

export function gameReducer(state: GameState | null, action: GameAction): GameState | null {
  if (action.type === 'start') return startGame(action.settings, action.seats);
  if (!state) return state;

  switch (action.type) {
    case 'nextReveal': {
      if (state.phase !== 'pass') return state;
      // Computer players don't need the phone: skip their turn.
      const next = nextHuman(state, state.revealIndex + 1);
      if (next >= 0) return { ...state, revealIndex: next };
      return { ...state, phase: 'clues', clueIndex: 0 };
    }

    case 'nextClue':
      if (state.phase !== 'clues' || hasBots(state)) return state;
      if (state.clueIndex + 1 < state.players.length) {
        return { ...state, clueIndex: state.clueIndex + 1 };
      }
      return { ...state, phase: 'vote' };

    case 'giveClue': {
      if (state.phase !== 'clues' || !hasBots(state)) return state;
      const who = currentCluer(state);
      const clues = state.round.clues.map((c, i) => (i === who ? [...c, action.clue] : c));
      const round = { ...state.round, clues };
      const total = state.players.length * state.round.clueRounds;
      if (state.clueIndex + 1 < total) return { ...state, round, clueIndex: state.clueIndex + 1 };
      return { ...state, round, phase: 'vote' };
    }

    case 'goVote':
      return { ...state, phase: 'vote' };

    case 'vote': {
      if (state.phase !== 'vote') return state;
      const caught = state.round.imposters.includes(action.index);
      if (caught) {
        return { ...state, phase: 'result', votedIndex: action.index, outcome: null };
      }
      return {
        ...state,
        phase: 'result',
        votedIndex: action.index,
        outcome: 'imposter',
        scores: applyScores(state, 'imposter'),
      };
    }

    case 'lastChance': {
      if (state.outcome !== null) return state;
      const outcome: Outcome = action.guessedRight ? 'imposter' : 'group';
      return { ...state, outcome, scores: applyScores(state, outcome) };
    }

    case 'nextRound': {
      const { round, usedWords } = newRound(
        state.round.number + 1,
        state.players.length,
        state.imposterCount,
        state.categoryIds,
        state.usedWords,
        hasBots(state),
        state.lang ?? 'bn',
      );
      return {
        ...state,
        round,
        usedWords,
        phase: 'pass',
        revealIndex: Math.max(0, nextHuman(state, 0)),
        clueIndex: 0,
        votedIndex: null,
        outcome: null,
      };
    }
  }
}

/** Returns an error key from the strings table, or null when the seats and settings can start a game. */
export function validateSettings(
  s: Settings,
  seats: Seat[],
): 'errMinPlayers' | 'errMaxPlayers' | 'errTwoImposters' | 'errNoCategory' | 'errNoHuman' | 'errDuplicate' | null {
  if (!seats.some((p) => !p.bot)) return 'errNoHuman';
  if (seats.length < MIN_PLAYERS) return 'errMinPlayers';
  if (seats.length > MAX_PLAYERS) return 'errMaxPlayers';
  const names = seats.map((p) => p.name.trim().toLowerCase());
  if (new Set(names).size !== names.length) return 'errDuplicate';
  if (s.imposterCount === 2 && seats.length < 5) return 'errTwoImposters';
  if (s.categoryIds.length === 0) return 'errNoCategory';
  return null;
}
