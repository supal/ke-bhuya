import { StyleSheet, View } from 'react-native';

import { sharedStyles } from '@/components/game';
import type { SoloStats } from '@/game/number/engine';
import type { NumberStrings } from '@/i18n/number';
import { num, type Lang } from '@/i18n/strings';
import { colors } from '@/theme';
import { T } from './ui';

/** Played, won, win streak and fewest tries, for the solo game. */
export function SoloStatsRow({ stats, n, lang }: { stats: SoloStats; n: NumberStrings; lang: Lang }) {
  const items = [
    { label: n.statPlayed, value: num(stats.played, lang) },
    { label: n.statWon, value: num(stats.won, lang) },
    { label: n.statStreak, value: num(stats.streak, lang) },
    { label: n.statBest, value: stats.best == null ? '–' : num(stats.best, lang) },
  ];
  return (
    <View style={[sharedStyles.panel, styles.row]}>
      {items.map((x) => (
        <View key={x.label} style={styles.item} accessible accessibilityLabel={`${x.label}: ${x.value}`}>
          <T font="display" size={24} color={colors.accentDark} style={{ lineHeight: 32 }}>
            {x.value}
          </T>
          <T size={12} color={colors.textMuted} style={sharedStyles.center}>
            {x.label}
          </T>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: 4, paddingHorizontal: 8, paddingVertical: 12 },
  item: { flex: 1, alignItems: 'center' },
});
