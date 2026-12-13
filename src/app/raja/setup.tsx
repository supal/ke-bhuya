import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';

import { Avatar } from '@/components/avatars';
import { parseDigits } from '@/components/game';
import { Icon } from '@/components/Icon';
import { RoleBadge, ROLE_STYLE } from '@/components/roles';
import { Button, Choice, IconButton, Screen, SectionTitle, T } from '@/components/ui';
import { BOT_NAMES } from '@/game/bots';
import { BOT_LEVELS, type Seat } from '@/game/engine';
import { useGame } from '@/game/GameContext';
import { ROLES, ROUND_OPTIONS, validateRaja } from '@/game/raja/engine';
import { useRaja } from '@/game/raja/RajaContext';
import { num } from '@/i18n/strings';
import { colors, fonts, radius } from '@/theme';

export default function RajaSetup() {
  const router = useRouter();
  const { t, lang, settings: shared } = useGame();
  const { r, settings, updateSettings, dispatch } = useRaja();
  const [error, setError] = useState<string | null>(null);
  const { players, points, catcher, rounds, bots, botLevel } = settings;
  const anyBot = bots.some(Boolean);

  // Computer seats take robot names in seat order.
  const seats: Seat[] = players.map((p, i) => {
    if (!bots[i]) return { name: p, bot: false };
    const k = bots.slice(0, i).filter(Boolean).length;
    return { name: BOT_NAMES[k][lang], bot: true };
  });

  function setBots(next: boolean[]) {
    updateSettings({ bots: next });
    setError(null);
  }

  // First visit: borrow the first four names from the Imposter player list.
  useEffect(() => {
    if (players.every((p) => !p) && shared.players.length > 0) {
      updateSettings({ players: [0, 1, 2, 3].map((i) => shared.players[i] ?? '') });
    }
    // Only on first mount.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function setPlayer(i: number, name: string) {
    updateSettings({ players: players.map((p, j) => (j === i ? name : p)) });
    setError(null);
  }

  function start() {
    const problem = validateRaja(seats);
    if (problem) return setError(r[problem]);
    dispatch({ type: 'start', settings, seats });
    router.push('/raja/play');
  }

  return (
    <Screen style={{ paddingBottom: 12 }}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <View style={styles.header}>
          <IconButton icon="back" label={t.back} onPress={() => router.back()} />
          <T font="displayBold" size={22} accessibilityRole="header" style={{ flex: 1 }} numberOfLines={1} adjustsFontSizeToFit>
            {r.title}
          </T>
        </View>

        <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
          <View style={styles.section}>
            <SectionTitle>{r.players}</SectionTitle>
            <View style={styles.grid2}>
              <Choice
                label={r.soloQuick}
                selected={bots.join() === 'false,true,true,true'}
                onPress={() => setBots([false, true, true, true])}
                style={{ flex: 1 }}
              />
              <Choice label={r.allPeople} selected={!anyBot} onPress={() => setBots([false, false, false, false])} style={{ flex: 1 }} />
            </View>
            <View style={{ gap: 8 }}>
              {seats.map((seat, i) => (
                <View key={i} style={[styles.seatRow, seat.bot && styles.seatBot]}>
                  {seat.bot ? (
                    <>
                      <Avatar name={seat.name} index={i} bot size={30} />
                      <T font="bodySemi" size={16} style={{ flex: 1 }} numberOfLines={1}>
                        {seat.name}
                      </T>
                    </>
                  ) : (
                    <>
                      <T size={13} color={colors.textMuted} style={{ width: 18, textAlign: 'center' }}>
                        {num(i + 1, lang)}
                      </T>
                      <TextInput
                        value={players[i]}
                        onChangeText={(v) => setPlayer(i, v)}
                        placeholder={r.playerN(i + 1)}
                        placeholderTextColor={colors.textMuted}
                        accessibilityLabel={r.playerN(i + 1)}
                        maxLength={20}
                        style={styles.nameInput}
                      />
                    </>
                  )}
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={seat.bot ? r.makeHuman(i + 1) : r.makeBot(i + 1)}
                    onPress={() => setBots(bots.map((b, j) => (j === i ? !b : b)))}
                    hitSlop={4}
                    style={[styles.seatToggle, seat.bot && { backgroundColor: colors.teal }]}
                  >
                    <Icon name={seat.bot ? 'person' : 'robot'} size={20} color={seat.bot ? colors.ink : colors.mintText} />
                  </Pressable>
                </View>
              ))}
            </View>
            {anyBot && (
              <T size={13} color={colors.textMuted}>
                {r.botNote}
              </T>
            )}
          </View>

          {anyBot && (
            <View style={styles.section}>
              <SectionTitle>{t.botLevelTitle}</SectionTitle>
              <View style={styles.grid2}>
                {BOT_LEVELS.map((lv) => (
                  <Choice
                    key={lv}
                    label={t.botLevel[lv]}
                    selected={botLevel === lv}
                    onPress={() => updateSettings({ botLevel: lv })}
                    style={[{ flex: 1 }, botLevel === lv && { backgroundColor: colors.teal, borderColor: colors.teal }]}
                  />
                ))}
              </View>
            </View>
          )}

          <View style={styles.section}>
            <SectionTitle>{r.pointsTitle}</SectionTitle>
            <View style={styles.grid2}>
              {ROLES.map((role) => (
                <View key={role} style={styles.pointTile}>
                  <RoleBadge role={role} />
                  <View style={{ flex: 1 }}>
                    <T font="bodySemi" size={14}>
                      {r.role[role]}
                    </T>
                    <TextInput
                      value={num(points[role], lang)}
                      onChangeText={(v) => updateSettings({ points: { ...points, [role]: parseDigits(v) } })}
                      keyboardType="number-pad"
                      accessibilityLabel={r.pointsOf(role)}
                      maxLength={5}
                      style={[styles.pointInput, { color: ROLE_STYLE[role].text }]}
                    />
                  </View>
                </View>
              ))}
            </View>
            <T size={13} color={colors.textMuted}>
              {r.wrongRule}
            </T>
          </View>

          <View style={styles.section}>
            <SectionTitle>{r.whoCatches}</SectionTitle>
            <View style={styles.grid2}>
              {(['police', 'mantri'] as const).map((c) => (
                <Choice
                  key={c}
                  label={r.role[c]}
                  selected={catcher === c}
                  onPress={() => updateSettings({ catcher: c })}
                  style={[{ flex: 1 }, catcher === c && { backgroundColor: ROLE_STYLE[c].color, borderColor: ROLE_STYLE[c].color }]}
                />
              ))}
            </View>
          </View>

          <View style={styles.section}>
            <SectionTitle>{r.rounds}</SectionTitle>
            <View style={styles.grid2}>
              {ROUND_OPTIONS.map((n) => (
                <Choice key={n} label={num(n, lang)} selected={rounds === n} onPress={() => updateSettings({ rounds: n })} style={{ flex: 1 }} />
              ))}
            </View>
          </View>
        </ScrollView>

        {error && (
          <T font="bodySemi" size={15} color={colors.coralText} style={styles.error} accessibilityLiveRegion="polite">
            {error}
          </T>
        )}
        <Button label={r.start} icon="play" onPress={start} />
      </KeyboardAvoidingView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 12 },
  scroll: { gap: 20, paddingBottom: 16 },
  section: { gap: 10 },
  grid2: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  nameField: {
    width: '48.5%',
    flexGrow: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    height: 48,
    paddingHorizontal: 12,
    borderRadius: radius.sm,
    borderWidth: 1,
    borderColor: colors.lineStrong,
    backgroundColor: colors.surface,
  },
  nameInput: { flex: 1, minWidth: 0, color: colors.text, fontFamily: fonts.body, fontSize: 16, paddingVertical: 0 },
  seatRow: {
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
  seatBot: { backgroundColor: colors.tealSoft, borderColor: '#9FE3DA', paddingLeft: 10 },
  seatToggle: {
    width: 40,
    height: 40,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.surfaceMuted,
  },
  pointTile: {
    width: '48.5%',
    flexGrow: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 16,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.line,
  },
  pointInput: { fontFamily: fonts.displayBold, fontSize: 20, paddingVertical: 0, height: 30 },
  error: { textAlign: 'center', marginBottom: 8 },
});
