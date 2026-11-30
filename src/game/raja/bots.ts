/**
 * Computer players for Raja-Mantri-Chor-Police. The two suspects each say
 * something to the catcher; a computer thief may give itself away at easy
 * levels. A computer catcher weighs what it heard, plus a hunch that gets
 * sharper at harder levels.
 */
import type { BotLevel } from '@/game/engine';
import { suspects, type RajaState } from './engine';

type Rng = () => number;

/** What a suspect says: "I'm innocent", "look at them", nothing, or a nervous stammer (computers only). */
export type Line = 'confident' | 'blame' | 'silent' | 'nervous';
export const SAY_OPTIONS: Line[] = ['confident', 'blame', 'silent'];

const NERVOUS: Record<BotLevel, number> = { easy: 1, medium: 0.5, hard: 0 };
const HUNCH: Record<BotLevel, number> = { easy: 0, medium: 0.08, hard: 0.16 };

/** The line a computer suspect says. */
export function botLine(game: RajaState, seat: number, rng: Rng = Math.random): Line {
  const chor = game.round.roles[seat] === 'chor';
  if (chor && rng() < NERVOUS[game.botLevel]) return 'nervous';
  return rng() < 0.6 ? 'confident' : 'blame';
}

/** How guilty a line makes the speaker (and the one they blame) look. */
function suspicion(lines: Record<number, Line | undefined>, seat: number, other: number): number {
  let s = 0;
  const own = lines[seat];
  if (own === 'confident') s -= 0.1;
  if (own === 'blame') s += 0.04;
  if (own === 'silent') s += 0.08;
  if (own === 'nervous') s += 0.3;
  if (lines[other] === 'blame') s += 0.12;
  return s;
}

/** The suspect a computer catcher points at. */
export function botCatch(game: RajaState, lines: Record<number, Line | undefined>, rng: Rng = Math.random): number {
  const [a, b] = suspects(game.round, game.catcher);
  const hunch = HUNCH[game.botLevel];
  const sa = suspicion(lines, a, b) + (game.round.roles[a] === 'chor' ? hunch : 0);
  const sb = suspicion(lines, b, a) + (game.round.roles[b] === 'chor' ? hunch : 0);
  const pA = Math.min(0.92, Math.max(0.08, 0.5 + sa - sb));
  return rng() < pA ? a : b;
}
