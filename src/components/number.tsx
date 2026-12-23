/** Pieces of the Secret Number board: digit cells, clue counts and the keypad. */
import * as Haptics from 'expo-haptics';
import { Pressable, StyleSheet, View } from 'react-native';

import { CODE_LENGTH, countMarks, type Guess, type Mark, type NumberLevel } from '@/game/number/engine';
import type { NumberStrings } from '@/i18n/number';
import { num, type Lang } from '@/i18n/strings';
import { colors, radius } from '@/theme';
import { Icon } from './Icon';
import { T } from './ui';

const MARK_STYLE: Record<Mark, { bg: string; edge: string }> = {
  place: { bg: colors.mint, edge: '#0E8A7C' },
  moved: { bg: colors.marigold, edge: '#E0A400' },
  none: { bg: '#E3DEF7', edge: '#CFC8EC' },
};

/** Code digits in the language's own numerals. */
export function codeText(code: string, lang: Lang) {
  return code
    .split('')
    .map((d) => num(Number(d), lang))
    .join('');
}

/** Every colour also carries a sign, so the clues work without seeing colour. */
function MarkIcon({ mark, size }: { mark: Mark; size: number }) {
  if (mark === 'none') return null;
  return <Icon name={mark === 'place' ? 'check' : 'swap'} size={size} color={colors.ink} strokeWidth={3} />;
}

function Cell({ digit, mark, height, lang }: { digit: string; mark: Mark | null; height: number; lang: Lang }) {
  const s = mark ? MARK_STYLE[mark] : { bg: colors.surface, edge: colors.lineStrong };
  return (
    <View style={[styles.cell, { height, backgroundColor: s.bg, borderColor: s.edge }]}>
      <T font="display" size={Math.round(height * 0.5)} color={colors.ink} style={{ lineHeight: Math.round(height * 0.72) }}>
        {num(Number(digit), lang)}
      </T>
      {mark ? (
        <View style={styles.cellMark}>
          <MarkIcon mark={mark} size={13} />
        </View>
      ) : null}
    </View>
  );
}

/** "2 in place, 1 elsewhere" as two small tags, for Hard. */
function Counts({ marks, lang }: { marks: Mark[]; lang: Lang }) {
  const c = countMarks(marks);
  return (
    <View style={styles.counts}>
      {(['place', 'moved'] as const).map((m) => (
        <View key={m} style={[styles.count, { backgroundColor: c[m] ? MARK_STYLE[m].bg : MARK_STYLE.none.bg }]}>
          <MarkIcon mark={m} size={14} />
          <T font="displayBold" size={18} color={colors.ink} style={{ lineHeight: 26 }}>
            {num(c[m], lang)}
          </T>
        </View>
      ))}
    </View>
  );
}

export function GuessRow({
  guess,
  level,
  lang,
  n,
  height,
}: {
  guess: Guess;
  level: NumberLevel;
  lang: Lang;
  n: NumberStrings;
  height: number;
}) {
  const c = countMarks(guess.marks);
  const label =
    level === 'easy'
      ? guess.code.split('').map((d, i) => `${num(Number(d), lang)}: ${n.mark[guess.marks[i]]}`).join(', ')
      : `${codeText(guess.code, lang)}. ${n.mark.place}: ${num(c.place, lang)}. ${n.mark.moved}: ${num(c.moved, lang)}`;
  return (
    <View style={styles.row} accessible accessibilityLabel={label}>
      {guess.code.split('').map((d, i) => (
        <Cell key={i} digit={d} mark={level === 'easy' ? guess.marks[i] : null} height={height} lang={lang} />
      ))}
      {level === 'hard' ? <Counts marks={guess.marks} lang={lang} /> : null}
    </View>
  );
}

/** The row being typed. `pad` keeps it lined up with rows that show counts. */
export function EntryRow({ code, lang, height, pad }: { code: string; lang: Lang; height: number; pad?: boolean }) {
  return (
    <View style={styles.row} accessible accessibilityLabel={codeText(code, lang)} accessibilityLiveRegion="polite">
      {Array.from({ length: CODE_LENGTH }, (_, i) => (
        <View key={i} style={[styles.cell, styles.entry, { height }, i === code.length && styles.entryNext]}>
          {code[i] ? (
            <T font="display" size={Math.round(height * 0.5)} style={{ lineHeight: Math.round(height * 0.72) }}>
              {num(Number(code[i]), lang)}
            </T>
          ) : null}
        </View>
      ))}
      {pad ? <View style={styles.counts} /> : null}
    </View>
  );
}

export function Legend({ n, level }: { n: NumberStrings; level: NumberLevel }) {
  const marks: Mark[] = level === 'easy' ? ['place', 'moved', 'none'] : ['place', 'moved'];
  return (
    <View style={styles.legend}>
      {marks.map((m) => (
        <View key={m} style={styles.legendItem}>
          <View style={[styles.legendBox, { backgroundColor: MARK_STYLE[m].bg }]}>
            <MarkIcon mark={m} size={12} />
          </View>
          <T font="bodySemi" size={13} color={colors.textSoft}>
            {n.mark[m]}
          </T>
        </View>
      ))}
    </View>
  );
}

/** Digits 1–9 and 0. Digits already in the row can't be used twice; ruled-out ones fade but still work. */
export function Keypad({
  code,
  onChange,
  out,
  lang,
  n,
}: {
  code: string;
  onChange: (code: string) => void;
  out?: Set<string>;
  lang: Lang;
  n: NumberStrings;
}) {
  const full = code.length >= CODE_LENGTH;
  return (
    <View style={{ gap: 8 }}>
      {['12345', '67890'].map((line) => (
        <View key={line} style={styles.row}>
          {line.split('').map((d) => {
            const used = code.includes(d);
            const faded = !used && out?.has(d);
            return (
              <Pressable
                key={d}
                accessibilityRole="button"
                accessibilityLabel={faded ? `${n.digitKey(num(Number(d), lang))}, ${n.mark.none}` : n.digitKey(num(Number(d), lang))}
                accessibilityState={{ disabled: used || full }}
                disabled={used || full}
                onPress={() => {
                  Haptics.selectionAsync().catch(() => {});
                  onChange(code + d);
                }}
                style={({ pressed }) => [
                  styles.key,
                  used && styles.keyUsed,
                  faded && styles.keyOut,
                  pressed && { opacity: 0.75, transform: [{ scale: 0.96 }] },
                ]}
              >
                <T
                  font="display"
                  size={24}
                  color={used ? colors.accentDark : faded ? '#716A92' : colors.ink}
                  style={{ lineHeight: 34 }}
                >
                  {num(Number(d), lang)}
                </T>
              </Pressable>
            );
          })}
        </View>
      ))}
    </View>
  );
}

/** The hidden number on its yellow plate, as it is typed or once it is revealed. */
export function SecretPlate({ code, lang, label, size = 68 }: { code: string; lang: Lang; label: string; size?: number }) {
  return (
    <View style={styles.plate} accessible accessibilityLabel={`${label}: ${codeText(code, lang)}`}>
      {Array.from({ length: CODE_LENGTH }, (_, i) => (
        <View key={i} style={[styles.plateCell, { height: size }]}>
          {code[i] ? (
            <T font="display" size={Math.round(size * 0.54)} color={colors.ink} style={{ lineHeight: Math.round(size * 0.76) }}>
              {num(Number(code[i]), lang)}
            </T>
          ) : null}
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: 8 },
  cell: {
    flex: 1,
    borderRadius: 14,
    borderWidth: 1,
    borderBottomWidth: 4,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cellMark: { position: 'absolute', top: 3, right: 5 },
  entry: { backgroundColor: colors.surface, borderColor: colors.accent, borderWidth: 2, borderBottomWidth: 2 },
  entryNext: { backgroundColor: colors.accentSoft },
  counts: { width: 104, flexDirection: 'row', gap: 6 },
  count: {
    flex: 1,
    borderRadius: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 3,
  },
  legend: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', columnGap: 14, rowGap: 6 },
  legendItem: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  legendBox: { width: 20, height: 20, borderRadius: 6, alignItems: 'center', justifyContent: 'center' },
  key: {
    flex: 1,
    height: 50,
    borderRadius: 16,
    borderWidth: 1,
    borderBottomWidth: 4,
    borderColor: colors.lineStrong,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  keyUsed: { backgroundColor: colors.accentSoft, borderColor: colors.accent, borderBottomWidth: 1 },
  keyOut: { backgroundColor: '#EAE6F8', borderBottomWidth: 1 },
  plate: {
    flexDirection: 'row',
    gap: 10,
    padding: 16,
    borderRadius: radius.lg,
    borderBottomWidth: 5,
    borderColor: '#E0A400',
    backgroundColor: colors.marigold,
  },
  plateCell: { flex: 1, borderRadius: 18, backgroundColor: '#FFFFFF', alignItems: 'center', justifyContent: 'center' },
});
