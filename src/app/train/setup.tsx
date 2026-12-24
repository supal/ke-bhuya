import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, TextInput, View } from 'react-native';

import { Avatar } from '@/components/avatars';
import { sharedStyles } from '@/components/game';
import { CarWord, Link } from '@/components/train';
import { Button, Choice, IconButton, Screen, SectionTitle, T } from '@/components/ui';
import { useGame } from '@/game/GameContext';
import { MAX_PARTY, MIN_PARTY, SECONDS_OPTIONS, TRAIN_LEVELS, trainKey } from '@/game/train/engine';
import { useTrain } from '@/game/train/TrainContext';
import { colors, fonts, radius } from '@/theme';

export default function TrainSetup() {
  const router = useRouter();
  const { t, lang, settings: shared } = useGame();
  const { w, settings, updateSettings, dispatch, startSolo } = useTrain();
  const [error, setError] = useState<string | null>(null);
  const { mode, level, players, seconds, best } = settings;
  const solo = mode === 'solo';
  const myBest = best[trainKey(lang, level)] ?? 0;

  // First visit: borrow the names from the Imposter player list.
  useEffect(() => {
    if (players.every((p) => !p) && shared.players.length >= MIN_PARTY) {
      updateSettings({ players: shared.players.slice(0, MAX_PARTY) });
    }
    // Only on first mount.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function setPlayers(next: string[]) {
    updateSettings({ players: next });
    setError(null);
  }

  function start() {
    if (solo) {
      startSolo(level);
    } else {
      const names = players.map((p, i) => p.trim() || w.playerN(i + 1));
      if (new Set(names.map((x) => x.toLowerCase())).size !== names.length) return setError(w.errDuplicate);
      dispatch({ type: 'startParty', lang, players: names, seconds });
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
              {(['solo', 'party'] as const).map((m) => (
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
              {solo ? w.soloNote : w.partyNote}
            </T>
          </View>

          {solo ? (
            <View style={styles.section}>
              <SectionTitle>{w.levelTitle}</SectionTitle>
              <View style={styles.row}>
                {TRAIN_LEVELS.map((lv) => (
                  <Choice key={lv} label={w.level[lv]} selected={level === lv} onPress={() => updateSettings({ level: lv })} style={{ flex: 1 }} />
                ))}
              </View>
              <T size={14} color={colors.textMuted}>
                {w.levelNote[level]}
              </T>
              {myBest > 0 ? (
                <T font="bodySemi" size={15} color={colors.mintText}>
                  {w.best(myBest)}
                </T>
              ) : null}
            </View>
          ) : (
            <>
              <View style={styles.section}>
                <SectionTitle>{w.playersTitle(players.length)}</SectionTitle>
                {players.map((p, i) => (
                  <View key={i} style={styles.nameRow}>
                    <Avatar index={i} bot={false} size={30} />
                    <TextInput
                      value={p}
                      onChangeText={(v) => setPlayers(players.map((x, j) => (j === i ? v : x)))}
                      placeholder={w.playerN(i + 1)}
                      placeholderTextColor={colors.textMuted}
                      accessibilityLabel={w.playerN(i + 1)}
                      maxLength={20}
                      style={styles.nameInput}
                    />
                    {players.length > MIN_PARTY ? (
                      <IconButton
                        icon="close"
                        label={w.removePlayer(i + 1)}
                        color={colors.textMuted}
                        onPress={() => setPlayers(players.filter((_, j) => j !== i))}
                        style={styles.remove}
                      />
                    ) : null}
                  </View>
                ))}
                {players.length < MAX_PARTY ? (
                  <Button label={w.addPlayer} icon="plus" variant="ghost" height={48} onPress={() => setPlayers([...players, ''])} />
                ) : null}
              </View>
              <View style={styles.section}>
                <SectionTitle>{w.secondsTitle}</SectionTitle>
                <View style={styles.row}>
                  {SECONDS_OPTIONS.map((s) => (
                    <Choice key={s} label={w.secondsOption(s)} selected={seconds === s} onPress={() => updateSettings({ seconds: s })} style={{ flex: 1 }} />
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
    paddingLeft: 12,
    paddingRight: 6,
    borderRadius: radius.sm,
    borderWidth: 1,
    borderColor: colors.lineStrong,
    backgroundColor: colors.surface,
  },
  nameInput: { flex: 1, minWidth: 0, color: colors.text, fontFamily: fonts.body, fontSize: 16, paddingVertical: 0 },
  remove: { width: 40, height: 40, borderWidth: 0, borderBottomWidth: 0, backgroundColor: colors.surfaceMuted },
  error: { textAlign: 'center', marginBottom: 8 },
});
