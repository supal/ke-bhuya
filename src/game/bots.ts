/**
 * Computer players for Imposter. They work offline from the clue lists:
 * honest players give clues from the secret word's list, the imposter works
 * out the most likely word from the clues it has heard, and everyone votes
 * for whoever's clues fit the word worst. The level sets how sharp they are.
 */
import {
  clueKeys,
  relevance,
  shareCount,
  topicWords,
  wordClues,
  wordMatches,
  genericClues,
  type Clue,
} from './clues';
import { categoryById, type BotLevel, type GameState, type LocalText } from './engine';

type Rng = () => number;

export const BOT_NAMES: LocalText[] = [
  { bn: 'রোবো রাজু', en: 'Robo Raju' },
  { bn: 'বট বুলবুলি', en: 'Bot Bulbuli' },
  { bn: 'যন্ত্র যদু', en: 'Jontro Jodu' },
  { bn: 'চিপ চম্পা', en: 'Chip Champa' },
  { bn: 'ডিজি দোলন', en: 'Digi Dolon' },
  { bn: 'কম্পু কাজল', en: 'Compu Kajol' },
  { bn: 'সার্কিট সজীব', en: 'Circuit Sajib' },
  { bn: 'পিক্সেল পরী', en: 'Pixel Pori' },
  { bn: 'ব্যাটারি বাবলু', en: 'Battery Bablu' },
  { bn: 'মেমোরি মিনু', en: 'Memory Minu' },
  { bn: 'ডেটা দীপু', en: 'Data Dipu' },
  { bn: 'লজিক লিপি', en: 'Logic Lipi' },
];

/** The next computer player not already at the table, or null when all are used. */
export function nextBotId(used: number[]): number | null {
  const free = BOT_NAMES.map((_, i) => i).find((i) => !used.includes(i));
  return free ?? null;
}

function pick<T>(items: T[], rng: Rng): T {
  return items[Math.floor(rng() * items.length)];
}

/** Every clue given so far this round by everyone except `player`. */
export function heardClues(game: GameState, player: number): Clue[] {
  return game.round.clues.flatMap((list, p) => (p === player ? [] : list));
}

function allGiven(game: GameState): Clue[] {
  return game.round.clues.flat();
}

function isUsed(game: GameState, clue: Clue): boolean {
  const keys = new Set(allGiven(game).flatMap((c) => clueKeys(game.round.categoryId, c)));
  return clueKeys(game.round.categoryId, clue).some((k) => keys.has(k));
}

function saidBy(game: GameState, player: number, clue: Clue): boolean {
  const keys = new Set(game.round.clues[player].flatMap((c) => clueKeys(game.round.categoryId, c)));
  return clueKeys(game.round.categoryId, clue).some((k) => keys.has(k));
}

/** True if someone already gave this typed clue (or one that reads the same) this round. */
export function alreadySaid(game: GameState, text: string): boolean {
  return isUsed(game, { kind: 'typed', text });
}

function genericOptions(categoryId: string): Clue[] {
  return genericClues(categoryId).map((_, i) => ({ kind: 'generic' as const, i }));
}

/**
 * An honest player's clue pool, best first: clues of the word nobody has said
 * yet, then vague topic clues nobody has said, then the word's clues this
 * player hasn't said themselves. Only the first group that has any is used.
 */
function honestPool(game: GameState, player: number): Clue[] {
  const { categoryId, word } = game.round;
  const own = wordClueOptions(categoryId, word.bn);
  const fresh = own.filter((c) => !isUsed(game, c));
  if (fresh.length > 0) return fresh;
  const vague = genericOptions(categoryId).filter((c) => !isUsed(game, c));
  if (vague.length > 0) return vague;
  const notMine = own.filter((c) => !saidBy(game, player, c));
  return notMine.length > 0 ? notMine : own;
}

/** How many of the heard clues fit each word of the topic. */
export function candidateScores(categoryId: string, heard: Clue[]): Map<string, number> {
  const scores = new Map<string, number>();
  for (const w of topicWords(categoryId)) {
    scores.set(w, heard.filter((c) => wordMatches(categoryId, w, c)).length);
  }
  return scores;
}

/** Words ranked by how well they fit the heard clues; ties in random order. */
function rankedCandidates(categoryId: string, heard: Clue[], rng: Rng): string[] {
  const scores = candidateScores(categoryId, heard);
  return shuffleWith([...scores.keys()], rng).sort((a, b) => scores.get(b)! - scores.get(a)!);
}

function shuffleWith<T>(items: T[], rng: Rng): T[] {
  const a = [...items];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function wordClueOptions(categoryId: string, word: string): Clue[] {
  return wordClues(categoryId, word).map((_, i) => ({ kind: 'word' as const, word, i }));
}

/** The clue a computer player gives on its turn. */
export function botClue(game: GameState, player: number, rng: Rng = Math.random): Clue {
  const { categoryId, imposters } = game.round;
  const level = game.botLevel;

  if (imposters.includes(player)) {
    const generic = (): Clue => {
      const all = genericOptions(categoryId);
      const fresh = all.filter((c) => !isUsed(game, c));
      return pick(fresh.length > 0 ? fresh : all, rng);
    };
    if (level === 'easy') return generic();
    const heard = heardClues(game, player);
    if (heard.length === 0) {
      // Going first: a clue many words share is the safest bet.
      if (level === 'medium' && rng() < 0.5) return generic();
      const common = topicWords(categoryId)
        .flatMap((w) => wordClueOptions(categoryId, w))
        .filter((c) => !isUsed(game, c));
      const best = Math.max(...common.map((c) => shareCount(categoryId, c)));
      return pick(common.filter((c) => shareCount(categoryId, c) === best), rng);
    }
    if (level === 'medium' && rng() < 0.3) return generic();
    const guess = rankedCandidates(categoryId, heard, rng)[0];
    const options = wordClueOptions(categoryId, guess);
    const fresh = options.filter((c) => !isUsed(game, c));
    const pool = fresh.length > 0 ? fresh : options;
    if (level === 'hard') {
      // Shared clues fit other words too, so they are the hardest to call out.
      const best = Math.max(...pool.map((c) => shareCount(categoryId, c)));
      return pick(pool.filter((c) => shareCount(categoryId, c) === best), rng);
    }
    return pick(pool, rng);
  }

  const pool = honestPool(game, player);
  if (level === 'medium' || pool[0].kind === 'generic') return pick(pool, rng);
  // Easy players blurt out obvious clues; hard ones keep them vague.
  const sorted = shuffleWith(pool, rng).sort((a, b) =>
    level === 'easy'
      ? shareCount(categoryId, a) - shareCount(categoryId, b)
      : shareCount(categoryId, b) - shareCount(categoryId, a),
  );
  return pick(sorted.slice(0, 2), rng);
}

/** Four clues for a person to choose from on their turn. */
export function clueChoices(game: GameState, player: number, rng: Rng = Math.random): Clue[] {
  const { categoryId, word, imposters } = game.round;
  const own = wordClueOptions(categoryId, word.bn);
  const freshOwn = shuffleWith(own, rng).sort((a, b) => Number(isUsed(game, a)) - Number(isUsed(game, b)));

  if (!imposters.includes(player)) {
    // Fresh clues of the word first; if fewer than four are left, top up with
    // vague topic clues nobody has said, and only then with repeats.
    const fresh = own.filter((c) => !isUsed(game, c));
    const vague = genericOptions(categoryId).filter((c) => !isUsed(game, c));
    const rest = own.filter((c) => isUsed(game, c) && !saidBy(game, player, c));
    const picked = [...shuffleWith(fresh, rng), ...shuffleWith(vague, rng), ...shuffleWith(rest, rng)].slice(0, 4);
    return shuffleWith(picked, rng);
  }

  // The imposter gets one or two clues that fit the secret word, hidden
  // among clues of other words. Spotting the right one is the skill.
  const fitting = game.botLevel === 'easy' ? 2 : 1;
  const freshFit = freshOwn.filter((c) => !isUsed(game, c));
  const chosen: Clue[] =
    freshFit.length > 0
      ? freshFit.slice(0, fitting)
      : [freshOwn.find((c) => !saidBy(game, player, c)) ?? freshOwn[0]];
  const heard = heardClues(game, player);
  const others = rankedCandidates(categoryId, heard, rng).filter((w) => w !== word.bn);
  const sources = game.botLevel === 'hard' ? others : shuffleWith(others, rng);
  for (const w of sources) {
    if (chosen.length >= 4) break;
    const options = shuffleWith(wordClueOptions(categoryId, w), rng).filter(
      (c) => !wordMatches(categoryId, word.bn, c) && !isUsed(game, c) && !chosen.some((x) => sameText(categoryId, x, c)),
    );
    if (options.length > 0) chosen.push(options[0]);
  }
  return shuffleWith(chosen, rng);
}

function sameText(categoryId: string, a: Clue, b: Clue) {
  const ka = clueKeys(categoryId, a);
  return clueKeys(categoryId, b).some((k) => ka.includes(k));
}

/** True if a typed clue gives the secret word away by naming it. */
export function namesTheWord(word: LocalText, text: string): boolean {
  const t = text.toLowerCase();
  return [word.bn, word.en].some((w) => t.includes(w.toLowerCase()));
}

const NOISE: Record<BotLevel, number> = { easy: 0.9, medium: 0.45, hard: 0.15 };

function fit(game: GameState, player: number, wordBn: string): number {
  const clues = game.round.clues[player];
  if (clues.length === 0) return 0.5;
  return clues.reduce((sum, c) => sum + relevance(game.round.categoryId, wordBn, c), 0) / clues.length;
}

/** Who a computer player votes for: whoever's clues fit the word worst, give or take. */
export function botVote(game: GameState, voter: number, rng: Rng = Math.random): number {
  const { categoryId, word, imposters } = game.round;
  // The imposter doesn't know the word, so it judges against its best guess.
  const target = imposters.includes(voter) ? rankedCandidates(categoryId, heardClues(game, voter), rng)[0] : word.bn;
  const noise = NOISE[game.botLevel];
  let best = -1;
  let bestScore = -Infinity;
  for (const p of shuffleWith(game.players.map((_, i) => i), rng)) {
    if (p === voter) continue;
    const score = 1 - fit(game, p, target) + rng() * noise;
    if (score > bestScore) {
      best = p;
      bestScore = score;
    }
  }
  return best;
}

/** Counts votes; a tie goes to the person's own pick if it's among them, else to chance. */
export function tally(votes: number[], playerCount: number, tieBreak: number | null, rng: Rng = Math.random) {
  const counts = Array.from({ length: playerCount }, () => 0);
  for (const v of votes) if (v >= 0) counts[v]++;
  const top = Math.max(...counts);
  const tied = counts.flatMap((c, i) => (c === top ? [i] : []));
  const accused = tieBreak != null && tied.includes(tieBreak) ? tieBreak : pick(tied, rng);
  return { counts, accused };
}

/**
 * A caught computer imposter's last-chance guess at the word (Bangla name).
 * It only half-remembers what it heard, more so at easy levels, so obvious
 * clues still give the word away but vague ones often don't.
 */
const NOTICE: Record<BotLevel, number> = { easy: 0.35, medium: 0.5, hard: 0.6 };
const GUESS_SPREAD: Record<BotLevel, number> = { easy: 4, medium: 3, hard: 2 };

export function botGuess(game: GameState, imposter: number, rng: Rng = Math.random): string {
  const level = game.botLevel;
  const noticed = heardClues(game, imposter).filter(() => rng() < NOTICE[level]);
  const ranked = rankedCandidates(game.round.categoryId, noticed, rng);
  return pick(ranked.slice(0, GUESS_SPREAD[level]), rng);
}

/** Four words for a caught person to guess from: the real one and three close calls. */
export function guessChoices(game: GameState, player: number, rng: Rng = Math.random): string[] {
  const { categoryId, word } = game.round;
  const close = rankedCandidates(categoryId, heardClues(game, player), rng).filter((w) => w !== word.bn);
  return shuffleWith([word.bn, ...close.slice(0, 3)], rng);
}

/** A word of the round's topic, by its Bangla name, in both languages. */
export function topicWord(categoryId: string, wordBn: string): LocalText {
  return categoryById(categoryId)?.words.find((w) => w.bn === wordBn) ?? { bn: wordBn, en: wordBn };
}

