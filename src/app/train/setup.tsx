import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, TextInput, View } from 'react-native';

import { Avatar } from '@/components/avatars';
import { sharedStyles } from '@/components/game';
import { CarWord, Link } from '@/components/train';
import { Button, Choice, IconButton, Screen, SectionTitle, T } from '@/components/ui';
import { useGame } from '@/game/GameContext';
import { DUEL_ROUNDS, SECONDS_OPTIONS, TRAIN_LEVELS, trainKey } from '@/game/train/engine';
import { useTrain } from '@/game/train/TrainContext';
import { num } from '@/i18n/strings';
import { colors, fonts, radius } from '@/theme';

export default function TrainSetup() {
  const router = useRouter();
  const { t, lang, settings: shared } = useGame();
  const { w, settings, updateSettings, dispatch, startSolo } = useTrain();
  const [error, setError] = useState<string | null>(null);
  const { mode, level, players, seconds, rounds, best } = settings;
  const solo = mode === 'solo';
  const myBest = best[trainKey(lang, level)] ?? 0;

  // First visit: borrow the first two names from the Imposter player list.
  useEffect(() => {
    if (players.every((p) => !p) && shared.players.length > 0) {
      updateSettings({ players: [0, 1].map((i) => shared.players[i] ?? '') });
    }
    // Only on first mount.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function start() {
    if (solo) {
      startSolo(level);
    } else {
      const names = players.map((p, i) => p.trim() || w.playerN(i + 1));
      if (names[0].toLowerCase() === names[1].toLowerCase()) return setError(w.errDuplicate);
      dispatch({ type: 'startDuel', level, players: names, seconds, rounds });
    }
    router.push('/train/play');
  }

  return (
    <Screen style={{ paddingBottom: 12 }}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <View style={styles.header}>
          <IconButton icon="back" label={t.back} onPress={() => router.back()} />
          <T font="displayBold" size={22} accessibilityRole="header" style={{ flex: 1 }} numberOfLines={1} adjustsFontSizeToFit>
            {w.title}
          </T>
        </View>

        <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
          <View style={styles.section}>
            <SectionTitle>{w.modeTitle}</SectionTitle>
            <View style={styles.row}>
              {(['solo', 'duel'] as const).map((m) => (
                <Choice
                  key={m}
                  label={w[m]}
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
              {solo ? w.soloNote : w.duelNote}
            </T>
          </View>

          {!solo && (
            <View style={styles.section}>
              <SectionTitle>{w.playersTitle}</SectionTitle>
              {[0, 1].map((i) => (
                <View key={i} style={styles.nameRow}>
                  <Avatar index={i} bot={false} size={30} />
                  <TextInput
                    value={players[i]}
                    onChangeText={(v) => {
                      updateSettings({ players: players.map((p, j) => (j === i ? v : p)) });
                      setError(null);
                    }}
                    placeholder={w.playerN(i + 1)}
                    placeholderTextColor={colors.textMuted}
                    accessibilityLabel={w.playerN(i + 1)}
                    maxLength={20}
                    style={styles.nameInput}
                  />
                </View>
              ))}
            </View>
          )}

          <View style={styles.section}>
            <SectionTitle>{w.levelTitle}</SectionTitle>
            <View style={styles.row}>
              {TRAIN_LEVELS.map((lv) => (
                <Choice key={lv} label={w.level[lv]} selected={level === lv} onPress={() => updateSettings({ level: lv })} style={{ flex: 1 }} />
              ))}
            </View>
            <T size={14} color={colors.textMuted}>
              {`${w.levelNote[level]} ${w.pointsNote}`}
            </T>
            {solo && myBest > 0 ? (
              <T font="bodySemi" size={15} color={colors.mintText}>
                {w.best(myBest)}
              </T>
            ) : null}
          </View>

          {!solo && (
            <>
              <View style={styles.section}>
                <SectionTitle>{w.secondsTitle}</SectionTitle>
                <View style={styles.row}>
                  {SECONDS_OPTIONS.map((x) => (
                    <Choice key={x} label={w.secondsOption(x)} selected={seconds === x} onPress={() => updateSettings({ seconds: x })} style={{ flex: 1 }} />
                  ))}
                </View>
              </View>
              <View style={styles.section}>
                <SectionTitle>{w.rounds}</SectionTitle>
                <View style={styles.row}>
                  {DUEL_ROUNDS.map((x) => (
                    <Choice key={x} label={num(x, lang)} selected={rounds === x} onPress={() => updateSettings({ rounds: x })} style={{ flex: 1 }} />
                  ))}
                </View>
              </View>
            </>
          )}

          <View style={[sharedStyles.panel, { gap: 6 }]}>
            <T font="displayBold" size={18} accessibilityRole="header">
              {w.example}
            </T>
            <View>
              {w.exampleWords.map((x, i) => (
                <View key={x}>
                  {i > 0 ? <Link phrase={w.exampleLinks[i - 1]} /> : null}
                  <CarWord word={x} tone={i === 0 || i === w.exampleWords.length - 1 ? 'given' : 'solved'} height={42} />
                </View>
              ))}
            </View>
          </View>
        </ScrollView>

        {error && (
          <T font="bodySemi" size={15} color={colors.coralText} style={styles.error} accessibilityLiveRegion="polite">
            {error}
          </T>
        )}
        <Button label={w.start} icon="play" onPress={start} />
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
