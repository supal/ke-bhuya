/** Pieces of the Word Train board: cars, letter blanks and the tile bank. */
import type { ReactNode } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';

import { colors, radius } from '@/theme';
import { Icon } from './Icon';
import { T } from './ui';

export type CarTone = 'given' | 'solved' | 'skipped' | 'active' | 'waiting';

const TONE: Record<CarTone, { bg: string; edge: string; text: string }> = {
  given: { bg: colors.accent, edge: colors.accentDark, text: colors.onAccent },
  solved: { bg: colors.mint, edge: '#0E8A7C', text: colors.ink },
  skipped: { bg: colors.marigold, edge: '#E0A400', text: colors.ink },
  active: { bg: colors.surface, edge: colors.accent, text: colors.ink },
  waiting: { bg: colors.accentSoft, edge: colors.lineStrong, text: colors.textMuted },
};

/** One car: a coloured bar on two wheels. */
export function Car({ tone, height = 50, children, label }: { tone: CarTone; height?: number; children: ReactNode; label?: string }) {
  const s = TONE[tone];
  return (
    <View style={{ paddingBottom: 6 }} accessible={!!label} accessibilityLabel={label}>
      <View
        style={[
          styles.car,
          { minHeight: height, backgroundColor: s.bg, borderColor: s.edge },
          tone === 'active' && { borderWidth: 3, borderBottomWidth: 3 },
        ]}
      >
        {children}
      </View>
      <View style={[styles.wheel, { left: 28 }]} />
      <View style={[styles.wheel, { right: 28 }]} />
    </View>
  );
}

export function CarWord({ word, tone, height }: { word: string; tone: CarTone; height?: number }) {
  return (
    <Car tone={tone} height={height} label={word}>
      <T font="display" size={22} color={TONE[tone].text} style={{ lineHeight: height && height < 44 ? 28 : 32 }} numberOfLines={1} adjustsFontSizeToFit>
        {word}
      </T>
    </Car>
  );
}

/** The coupling between two cars: the joined phrase once both are known. */
export function Link({ phrase, height = 22 }: { phrase?: string; height?: number }) {
  return (
    <View style={[styles.link, { height }]}>
      {phrase ? (
        <>
          <Icon name="check" size={13} color={colors.mintText} strokeWidth={3} />
          <T font="bodySemi" size={13} color={colors.mintText} style={{ lineHeight: 18 }}>
            {phrase}
          </T>
        </>
      ) : (
        <View style={styles.coupler} />
      )}
    </View>
  );
}

/** Letter boxes for a hidden word. `fixed` tiles were given or hinted. */
export function Blanks({
  tiles,
  total,
  fixed,
  wrong,
  height = 38,
}: {
  tiles: string[];
  total: number;
  fixed: number;
  wrong?: boolean;
  height?: number;
}) {
  const wide = total <= 4;
  return (
    <View style={styles.blanks}>
      {Array.from({ length: total }, (_, i) => (
        <View
          key={i}
          style={[
            styles.blank,
            { height, minWidth: wide ? 40 : 30 },
            tiles[i] ? styles.blankFull : null,
            i < fixed && { backgroundColor: colors.marigold, borderColor: '#E0A400' },
            wrong && i >= fixed && { backgroundColor: '#FFE3DE', borderColor: colors.coral },
          ]}
        >
          <T font="display" size={wide ? 21 : 19} style={{ lineHeight: Math.min(30, height - 4) }}>
            {tiles[i] ?? ' '}
          </T>
        </View>
      ))}
    </View>
  );
}

export function TileBank({ tiles, used, onPick, disabled }: { tiles: string[]; used: number[]; onPick: (i: number) => void; disabled?: boolean }) {
  // Up to 5 in one row, otherwise two even rows.
  const perRow = tiles.length <= 5 ? tiles.length : Math.ceil(tiles.length / 2);
  const rows = [tiles.slice(0, perRow), tiles.slice(perRow)].filter((r) => r.length);
  return (
    <View style={{ gap: 8 }}>
      {rows.map((row, k) => (
        <View key={k} style={{ flexDirection: 'row', gap: 8 }}>
          {row.map((tile, j) => {
            const i = k * perRow + j;
            const gone = used.includes(i);
            return (
              <Pressable
                key={i}
                accessibilityRole="button"
                accessibilityLabel={tile}
                accessibilityState={{ disabled: gone || disabled }}
                disabled={gone || disabled}
                onPress={() => onPick(i)}
                style={({ pressed }) => [styles.tile, gone && { opacity: 0.3, borderBottomWidth: 1 }, pressed && { opacity: 0.75, transform: [{ scale: 0.96 }] }]}
              >
                <T font="display" size={24} style={{ lineHeight: 36 }}>
                  {tile}
                </T>
              </Pressable>
            );
          })}
          {/* Keeps the second row's tiles the same width when it is one short. */}
          {row.length < perRow ? Array.from({ length: perRow - row.length }, (_, e) => <View key={`e${e}`} style={{ flex: 1 }} />) : null}
        </View>
      ))}
    </View>
  );
}

export function Hearts({ lives, total, size = 15 }: { lives: number; total: number; size?: number }) {
  return (
    <View style={{ flexDirection: 'row', gap: 2 }}>
      {Array.from({ length: total }, (_, i) => (
        <Svg key={i} width={size} height={size} viewBox="0 0 24 24" accessible={false}>
          <Path
            d="M12 21C5 15.5 2.5 12.3 2.5 8.6A5 5 0 0112 6.3a5 5 0 019.5 2.3C21.5 12.3 19 15.5 12 21z"
            fill={i < lives ? colors.coral : colors.lineStrong}
          />
        </Svg>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  car: {
    borderRadius: 16,
    borderWidth: 1,
    borderBottomWidth: 4,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 12,
    paddingVertical: 2,
  },
  wheel: { position: 'absolute', bottom: 0, width: 16, height: 16, borderRadius: 8, backgroundColor: '#2A1E5C' },
  link: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 4 },
  coupler: { width: 5, height: 12, borderRadius: 3, backgroundColor: '#2A1E5C' },
  blanks: { flexDirection: 'row', gap: 5, justifyContent: 'center' },
  blank: {
    paddingHorizontal: 5,
    borderRadius: 10,
    borderWidth: 2,
    borderStyle: 'dashed',
    borderColor: '#A99BEA',
    alignItems: 'center',
    justifyContent: 'center',
  },
  blankFull: { borderStyle: 'solid', borderColor: colors.accent, backgroundColor: colors.accentSoft },
  tile: {
    flex: 1,
    height: 52,
    borderRadius: radius.sm,
    borderWidth: 1,
    borderBottomWidth: 4,
    borderColor: colors.lineStrong,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
