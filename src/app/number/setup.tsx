import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, TextInput, View } from 'react-native';

import { Avatar } from '@/components/avatars';
import { sharedStyles } from '@/components/game';
import { codeText, GuessRow, Legend } from '@/components/number';
import { SoloStatsRow } from '@/components/numberStats';
import { Button, Choice, IconButton, Screen, SectionTitle, T } from '@/components/ui';
import { useGame } from '@/game/GameContext';
import { DUEL_ROUNDS, markGuess, NUMBER_LEVELS } from '@/game/number/engine';
import { useNumber } from '@/game/number/NumberContext';
import { num } from '@/i18n/strings';
import { colors, fonts, radius } from '@/theme';

const EXAMPLE_SECRET = '7305';
const EXAMPLE_GUESS = '7538';

export default function NumberSetup() {
  const router = useRouter();
  const { t, lang, settings: shared } = useGame();
  const { n, settings, updateSettings, dispatch } = useNumber();
  const [error, setError] = useState<string | null>(null);
  const { mode, level, players, rounds, stats } = settings;
  const solo = mode === 'solo';

  // First visit: borrow the first two names from the Imposter player list.
  useEffect(() => {
    if (players.every((p) => !p) && shared.players.length > 0) {
      updateSettings({ players: [0, 1].map((i) => shared.players[i] ?? '') });
    }
    // Only on first mount.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function start() {
    const names = players.map((p, i) => p.trim() || n.playerN(i + 1));
    if (!solo && names[0].toLowerCase() === names[1].toLowerCase()) return setError(n.errDuplicate);
    dispatch({ type: 'start', mode, level, players: names, rounds });
    router.push('/number/play');
  }

  return (
    <Screen style={{ paddingBottom: 12 }}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <View style={styles.header}>
          <IconButton icon="back" label={t.back} onPress={() => router.back()} />
          <T font="displayBold" size={22} accessibilityRole="header" style={{ flex: 1 }} numberOfLines={1} adjustsFontSizeToFit>
            {n.title}
          </T>
        </View>

        <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
          <View style={styles.section}>
            <SectionTitle>{n.modeTitle}</SectionTitle>
            <View style={styles.row}>
              {(['solo', 'duel'] as const).map((m) => (
                <Choice
                  key={m}
                  label={n[m]}
                  selected={mode === m}
                  onPress={() => {
                    updateSettings({ mode: m });
                    setError(null);
                  }}
                  style={{ flex: 1 }}
                />
              ))}
            </View>
            <T size={14} color={colors.textMuted}>
              {solo ? n.soloNote : n.duelNote}
            </T>
          </View>

          {!solo && (
            <View style={styles.section}>
              <SectionTitle>{n.playersTitle}</SectionTitle>
              {[0, 1].map((i) => (
                <View key={i} style={styles.nameRow}>
                  <Avatar index={i} bot={false} size={30} />
                  <TextInput
                    value={players[i]}
                    onChangeText={(v) => {
                      updateSettings({ players: players.map((p, j) => (j === i ? v : p)) });
                      setError(null);
                    }}
                    placeholder={n.playerN(i + 1)}
                    placeholderTextColor={colors.textMuted}
                    accessibilityLabel={n.playerN(i + 1)}
                    maxLength={20}
                    style={styles.nameInput}
                  />
                </View>
              ))}
            </View>
          )}

          <View style={styles.section}>
            <SectionTitle>{n.levelTitle}</SectionTitle>
            <View style={styles.row}>
              {NUMBER_LEVELS.map((lv) => (
                <Choice key={lv} label={n.level[lv]} selected={level === lv} onPress={() => updateSettings({ level: lv })} style={{ flex: 1 }} />
              ))}
            </View>
            <T size={14} color={colors.textMuted}>
              {n.levelNote[level]}
            </T>
          </View>

          {!solo && (
            <View style={styles.section}>
              <SectionTitle>{n.rounds}</SectionTitle>
              <View style={styles.row}>
                {DUEL_ROUNDS.map((k) => (
                  <Choice key={k} label={num(k, lang)} selected={rounds === k} onPress={() => updateSettings({ rounds: k })} style={{ flex: 1 }} />
                ))}
              </View>
            </View>
          )}

          <View style={sharedStyles.panel}>
            <T font="displayBold" size={18} accessibilityRole="header">
              {n.howTitle}
            </T>
            <T size={15} color={colors.textSoft}>
              {n.howLine(codeText(EXAMPLE_SECRET, lang))}
            </T>
            <GuessRow
              guess={{ code: EXAMPLE_GUESS, marks: markGuess(EXAMPLE_GUESS, EXAMPLE_SECRET) }}
              level={level}
              lang={lang}
              n={n}
              height={48}
            />
            <Legend n={n} level={level} />
            <T size={14} color={colors.textMuted} style={sharedStyles.center}>
              {n.differentDigits}
            </T>
          </View>

          {solo && stats[level].played > 0 && <SoloStatsRow stats={stats[level]} n={n} lang={lang} />}
        </ScrollView>

        {error && (
          <T font="bodySemi" size={15} color={colors.coralText} style={styles.error} accessibilityLiveRegion="polite">
            {error}
          </T>
        )}
        <Button label={n.start} icon="play" onPress={start} />
      </KeyboardAvoidingView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 12 },
  scroll: { gap: 20, paddingBottom: 16 },
  section: { gap: 10 },
  row: { flexDirection: 'row', gap: 8 },
  nameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    height: 52,
    paddingHorizontal: 12,
    borderRadius: radius.sm,
    borderWidth: 1,
    borderColor: colors.lineStrong,
    backgroundColor: colors.surface,
  },
  nameInput: { flex: 1, minWidth: 0, color: colors.text, fontFamily: fonts.body, fontSize: 16, paddingVertical: 0 },
  error: { textAlign: 'center', marginBottom: 8 },
});
