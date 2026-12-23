import { shuffle } from '@/game/engine';

/**
 * Secret Number: one side hides four different digits, the other side works
 * them out from the feedback on each guess. The computer hides the number in
 * solo; in a duel the two players take turns hiding, and fewer tries wins.
 */
export const CODE_LENGTH = 4;
export const DUEL_ROUNDS = [1, 3, 5];

export type NumberMode = 'solo' | 'duel';
/** easy: every digit is marked. hard: only how many are right, not which. */
export type NumberLevel = 'easy' | 'hard';
export const NUMBER_LEVELS: NumberLevel[] = ['easy', 'hard'];
export const MAX_TRIES: Record<NumberLevel, number> = { easy: 8, hard: 10 };

/** place: right digit, right place. moved: in the number, elsewhere. none: not in it. */
export type Mark = 'place' | 'moved' | 'none';
export type Guess = { code: string; marks: Mark[] };

export type SoloStats = { played: number; won: number; streak: number; best: number | null };
export const EMPTY_STATS: SoloStats = { played: 0, won: 0, streak: 0, best: null };

export type NumberSettings = {
  mode: NumberMode;
  level: NumberLevel;
  /** The two duel players; a blank name falls back to "Player 1/2". */
  players: string[];
  rounds: number;
  stats: Record<NumberLevel, SoloStats>;
};

export type NumberPhase = 'hide' | 'guess' | 'reveal' | 'round' | 'final';

export type NumberState = {
  mode: NumberMode;
  level: NumberLevel;
  players: string[];
  totalRounds: number;
  round: number;
  /** Each duel round has two halves, so both players hide once. */
  half: 0 | 1;
  secret: string;
  guesses: Guess[];
  phase: NumberPhase;
  /** Tries each player needed this round; running out counts as one more than the limit. */
  tries: (number | null)[];
  totals: number[];
  wins: number[];
  /** Someone ran out of tries at least once in this duel. */
  missed: boolean;
};

export type NumberAction =
  | { type: 'start'; mode: NumberMode; level: NumberLevel; players: string[]; rounds: number }
  | { type: 'hide'; code: string }
  | { type: 'guess'; code: string }
  | { type: 'next' };

export function isValidCode(code: string) {
  return /^[0-9]+$/.test(code) && code.length === CODE_LENGTH && new Set(code).size === CODE_LENGTH;
}

export function randomCode() {
  return shuffle('0123456789'.split('')).slice(0, CODE_LENGTH).join('');
}

export function markGuess(code: string, secret: string): Mark[] {
  return code.split('').map((d, i) => (secret[i] === d ? 'place' : secret.includes(d) ? 'moved' : 'none'));
}

export function countMarks(marks: Mark[]) {
  return { place: marks.filter((m) => m === 'place').length, moved: marks.filter((m) => m === 'moved').length };
}

/** Who hides in this half. The first hider swaps every round, to be fair. */
export function hiderIndex(state: Pick<NumberState, 'round' | 'half'>) {
  return (state.round - 1 + state.half) % 2;
}

export function guesserIndex(state: Pick<NumberState, 'round' | 'half'>) {
  return 1 - hiderIndex(state);
}

export function isSolved(state: Pick<NumberState, 'guesses' | 'secret'>) {
  return state.guesses.some((g) => g.code === state.secret);
}

/** Digits the feedback has ruled out. Only Easy says which digits are wrong. */
export function ruledOut(state: Pick<NumberState, 'guesses' | 'level'>): Set<string> {
  const out = new Set<string>();
  for (const g of state.guesses) {
    const { place, moved } = countMarks(g.marks);
    g.code.split('').forEach((d, i) => {
      if (state.level === 'easy' ? g.marks[i] === 'none' : place + moved === 0) out.add(d);
    });
  }
  return out;
}

/** The round's winner, or null when both needed the same number of tries. */
export function roundWinner(tries: (number | null)[]): number | null {
  const [a, b] = tries;
  if (a == null || b == null || a === b) return null;
  return a < b ? 0 : 1;
}

/** Most rounds won; level on rounds, fewest tries overall; still level, a tie (null). */
export function duelWinner(state: Pick<NumberState, 'wins' | 'totals'>): number | null {
  if (state.wins[0] !== state.wins[1]) return state.wins[0] > state.wins[1] ? 0 : 1;
  if (state.totals[0] !== state.totals[1]) return state.totals[0] < state.totals[1] ? 0 : 1;
  return null;
}

export function addResult(stats: SoloStats, solvedIn: number | null): SoloStats {
  return {
    played: stats.played + 1,
    won: stats.won + (solvedIn == null ? 0 : 1),
    streak: solvedIn == null ? 0 : stats.streak + 1,
    best: solvedIn == null ? stats.best : Math.min(stats.best ?? solvedIn, solvedIn),
  };
}

export function numberReducer(state: NumberState | null, action: NumberAction): NumberState | null {
  if (action.type === 'start') {
    const solo = action.mode === 'solo';
    return {
      mode: action.mode,
      level: action.level,
      players: action.players,
      totalRounds: solo ? 1 : action.rounds,
      round: 1,
      half: 0,
      secret: solo ? randomCode() : '',
      guesses: [],
      phase: solo ? 'guess' : 'hide',
      tries: [null, null],
      totals: [0, 0],
      wins: [0, 0],
      missed: false,
    };
  }
  if (!state) return state;

  switch (action.type) {
    case 'hide':
      if (state.phase !== 'hide' || !isValidCode(action.code)) return state;
      return { ...state, secret: action.code, guesses: [], phase: 'guess' };

    case 'guess': {
      if (state.phase !== 'guess' || !isValidCode(action.code)) return state;
      if (state.guesses.some((g) => g.code === action.code)) return state;
      const guesses = [...state.guesses, { code: action.code, marks: markGuess(action.code, state.secret) }];
      const solved = action.code === state.secret;
      const max = MAX_TRIES[state.level];
      if (!solved && guesses.length < max) return { ...state, guesses };
      if (state.mode === 'solo') return { ...state, guesses, phase: 'reveal' };

      const used = solved ? guesses.length : max + 1;
      const me = guesserIndex(state);
      const tries = state.tries.map((v, i) => (i === me ? used : v));
      const winner = state.half === 1 ? roundWinner(tries) : null;
      return {
        ...state,
        guesses,
        phase: 'reveal',
        tries,
        totals: state.totals.map((v, i) => (i === me ? v + used : v)),
        wins: state.wins.map((v, i) => (i === winner ? v + 1 : v)),
        missed: state.missed || !solved,
      };
    }

    case 'next': {
      if (state.mode === 'solo') return state;
      const blank = { secret: '', guesses: [], phase: 'hide' as const };
      if (state.phase === 'reveal') {
        if (state.half === 0) return { ...state, ...blank, half: 1 };
        return { ...state, phase: state.round >= state.totalRounds ? 'final' : 'round' };
      }
      if (state.phase === 'round') return { ...state, ...blank, half: 0, round: state.round + 1, tries: [null, null] };
      return state;
    }
  }
}
