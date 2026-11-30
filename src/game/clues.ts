/**
 * Clue words for computer players in Imposter. Every word in words.json has a
 * short list of clues in Bangla and English. Some clues are shared between
 * words of the same topic ("টক" fits several foods), which keeps guessing hard;
 * others point at one word only, which makes them obvious.
 */
import clueData from '@/data/clues.json';

import type { LocalText } from './engine';

type Pair = [string, string];
type TopicClues = { generic: Pair[]; words: Record<string, Pair[]> };

const DATA = clueData as unknown as Record<string, TopicClues>;

/** A clue given in a round: one of a word's clues, a vague topic clue, or something a person typed. */
export type Clue =
  | { kind: 'word'; word: string; i: number }
  | { kind: 'generic'; i: number }
  | { kind: 'typed'; text: string };

/** Lower-cases and strips quotes and punctuation so typed clues can match the lists. */
export function normalize(text: string): string {
  return text
    .toLowerCase()
    .replace(/[“”"'!?.,।\-]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function topic(categoryId: string): TopicClues {
  return DATA[categoryId] ?? { generic: [], words: {} };
}

/** The clues for one word (by its Bangla name), as Bangla/English pairs. */
export function wordClues(categoryId: string, wordBn: string): LocalText[] {
  return (topic(categoryId).words[wordBn] ?? []).map(([bn, en]) => ({ bn, en }));
}

export function genericClues(categoryId: string): LocalText[] {
  return topic(categoryId).generic.map(([bn, en]) => ({ bn, en }));
}

export function topicWords(categoryId: string): string[] {
  return Object.keys(topic(categoryId).words);
}

export function clueText(categoryId: string, clue: Clue, lang: 'bn' | 'en'): string {
  if (clue.kind === 'typed') return clue.text;
  const pair = clue.kind === 'word' ? topic(categoryId).words[clue.word]?.[clue.i] : topic(categoryId).generic[clue.i];
  return pair ? pair[lang === 'bn' ? 0 : 1] : '';
}

/** The forms a clue can be matched by: its Bangla and English text, normalised. */
export function clueKeys(categoryId: string, clue: Clue): string[] {
  if (clue.kind === 'typed') return [normalize(clue.text)];
  const pair = clue.kind === 'word' ? topic(categoryId).words[clue.word]?.[clue.i] : topic(categoryId).generic[clue.i];
  return pair ? [normalize(pair[0]), normalize(pair[1])] : [];
}

const keyCache = new Map<string, Set<string>>();

/** Every normalised Bangla and English form of a word's clues. */
function wordKeySet(categoryId: string, wordBn: string): Set<string> {
  const id = `${categoryId}:${wordBn}`;
  let set = keyCache.get(id);
  if (!set) {
    set = new Set((topic(categoryId).words[wordBn] ?? []).flatMap(([bn, en]) => [normalize(bn), normalize(en)]));
    keyCache.set(id, set);
  }
  return set;
}

export function wordMatches(categoryId: string, wordBn: string, clue: Clue): boolean {
  const set = wordKeySet(categoryId, wordBn);
  return clueKeys(categoryId, clue).some((k) => set.has(k));
}

function isGeneric(categoryId: string, clue: Clue): boolean {
  if (clue.kind === 'generic') return true;
  const keys = new Set(topic(categoryId).generic.flatMap(([bn, en]) => [normalize(bn), normalize(en)]));
  return clueKeys(categoryId, clue).some((k) => keys.has(k));
}

/** How many words of the topic share this clue: 1 means it gives the word away. */
export function shareCount(categoryId: string, clue: Clue): number {
  return topicWords(categoryId).filter((w) => wordMatches(categoryId, w, clue)).length;
}

/**
 * How well a clue fits a word, from 0 to 1. Clues from the word's own list
 * fit; vague topic clues and clues of other words look suspicious; a typed
 * clue the lists don't know is given the benefit of the doubt.
 */
export function relevance(categoryId: string, wordBn: string, clue: Clue): number {
  if (wordMatches(categoryId, wordBn, clue)) return 1;
  if (isGeneric(categoryId, clue)) return 0.25;
  if (topicWords(categoryId).some((w) => wordMatches(categoryId, w, clue))) return 0.1;
  return 0.5;
}
