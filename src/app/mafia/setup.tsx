import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Switch, TextInput, View } from 'react-native';

import { Icon, type IconName } from '@/components/Icon';
import { MafiaBadge } from '@/components/mafiaRoles';
import { Button, Choice, IconButton, Screen, SectionTitle, T } from '@/components/ui';
import { useGame } from '@/game/GameContext';
import { DISCUSS_OPTIONS, MAFIA_OPTIONS, MAX_PLAYERS, validateMafia, type NightMode } from '@/game/mafia/engine';
import { useMafia } from '@/game/mafia/MafiaContext';
import { colors, fonts, radius } from '@/theme';

export default function MafiaSetup() {
  const router = useRouter();
  const { t, settings: shared } = useGame();
  const { m, settings, updateSettings, dispatch } = useMafia();
  const [name, setName] = useState('');
  const [error, setError] = useState<string | null>(null);
  const { players, mafiaCount, doctor, police, nightMode, discussSeconds } = settings;

  // First visit: borrow the Imposter player list.
  useEffect(() => {
    if (players.length === 0 && shared.players.length > 0) {
      updateSettings({ players: shared.players.slice(0, MAX_PLAYERS) });
    }
    // Only on first mount.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function addPlayer() {
    const trimmed = name.trim().replace(/\s+/g, ' ');
    if (!trimmed) return;
    if (players.length >= MAX_PLAYERS) return setError(m.errCount);
    if (players.some((p) => p.toLowerCase() === trimmed.toLowerCase())) return setError(m.errDuplicate);
    updateSettings({ players: [...players, trimmed] });
    setName('');
    setError(null);
  }

  function removePlayer(index: number) {
    updateSettings({ players: players.filter((_, i) => i !== index) });
    setError(null);
  }

  function start() {
    const problem = validateMafia(settings);
    if (problem) return setError(m[problem]);
    dispatch({ type: 'start', settings });
    router.push('/mafia/play');
  }

  return (
    <Screen style={{ paddingBottom: 12 }}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <View style={styles.header}>
          <IconButton icon="back" label={t.back} onPress={() => router.back()} />
          <T font="displayBold" size={24} accessibilityRole="header">
            {m.title}
          </T>
        </View>

        <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
          <View style={styles.section}>
            <SectionTitle>{m.players(players.length)}</SectionTitle>
            {players.length > 0 && (
              <View style={styles.chips}>
                {players.map((p, i) => (
                  <View key={p} style={styles.playerChip}>
                    <T font="bodyMedium" size={16}>
                      {p}
                    </T>
                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel={t.removePlayer(p)}
                      onPress={() => removePlayer(i)}
                      hitSlop={6}
                      style={styles.chipRemove}
                    >
                      <Icon name="close" size={16} color={colors.textMuted} strokeWidth={2.4} />
                    </Pressable>
                  </View>
                ))}
              </View>
            )}
            <View style={styles.addRow}>
              <TextInput
                value={name}
                onChangeText={setName}
                onSubmitEditing={addPlayer}
                placeholder={t.addPlaceholder}
                placeholderTextColor={colors.textMuted}
                accessibilityLabel={t.newPlayerLabel}
                returnKeyType="done"
                submitBehavior="submit"
                maxLength={20}
                style={styles.input}
              />
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={t.addPlayer}
                onPress={addPlayer}
                style={({ pressed }) => [styles.addButton, pressed && { opacity: 0.8 }]}
              >
                <Icon name="plus" size={22} color={colors.ink} strokeWidth={2.6} />
              </Pressable>
            </View>
          </View>

          <View style={styles.section}>
            <SectionTitle>{m.mafiaCount}</SectionTitle>
            <View style={styles.row}>
              {MAFIA_OPTIONS.map((n) => (
                <Choice
                  key={n}
                  label={m.countOpt(n)}
                  selected={mafiaCount === n}
                  tone="coral"
                  onPress={() => {
                    updateSettings({ mafiaCount: n });
                    setError(null);
                  }}
                  style={{ flex: 1 }}
                />
              ))}
            </View>
          </View>

          <View style={styles.toggles}>
            <RoleToggle role="doctor" title={m.role.doctor} subtitle={m.doctorSub} value={doctor} onChange={(v) => updateSettings({ doctor: v })} divider />
            <RoleToggle role="police" title={m.role.police} subtitle={m.policeSub} value={police} onChange={(v) => updateSettings({ police: v })} />
          </View>

          <View style={styles.section}>
            <SectionTitle>{m.nightMode}</SectionTitle>
            <View style={styles.row} accessibilityRole="radiogroup">
              <ModeCard
                icon="users"
                title={m.modePass}
                sub={m.modePassSub}
                selected={nightMode === 'pass'}
                onPress={() => updateSettings({ nightMode: 'pass' as NightMode })}
              />
              <ModeCard
                icon="speaker"
                title={m.modeVoice}
                sub={m.modeVoiceSub}
                selected={nightMode === 'voice'}
                onPress={() => updateSettings({ nightMode: 'voice' as NightMode })}
              />
            </View>
          </View>

          <View style={styles.section}>
            <SectionTitle>{m.discuss}</SectionTitle>
            <View style={styles.row}>
              {DISCUSS_OPTIONS.map((s) => (
                <Choice
                  key={s}
                  label={m.minutes(s)}
                  selected={discussSeconds === s}
                  onPress={() => updateSettings({ discussSeconds: s })}
                  style={{ flex: 1, height: 44 }}
                />
              ))}
            </View>
          </View>
        </ScrollView>

        {error && (
          <T font="bodySemi" size={15} color={colors.coralText} style={styles.error} accessibilityLiveRegion="polite">
            {error}
          </T>
        )}
        <Button label={m.start} icon="play" onPress={start} />
      </KeyboardAvoidingView>
    </Screen>
  );
}

function RoleToggle({
  role,
  title,
  subtitle,
  value,
  onChange,
  divider,
}: {
  role: 'doctor' | 'police';
  title: string;
  subtitle: string;
  value: boolean;
  onChange: (v: boolean) => void;
  divider?: boolean;
}) {
  return (
    <View style={[styles.toggleRow, divider && { borderBottomWidth: 1, borderBottomColor: colors.line }]}>
      <MafiaBadge role={role} />
      <View style={{ flex: 1 }}>
        <T font="bodySemi" size={16}>
          {title}
        </T>
        <T size={13} color={colors.textMuted}>
          {subtitle}
        </T>
      </View>
      <Switch
        value={value}
        onValueChange={onChange}
        accessibilityLabel={title}
        trackColor={{ false: colors.surfaceMuted, true: colors.mint }}
        thumbColor={value ? colors.ink : colors.textMuted}
      />
    </View>
  );
}

function ModeCard({
  icon,
  title,
  sub,
  selected,
  onPress,
}: {
  icon: IconName;
  title: string;
  sub: string;
  selected: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable
      accessibilityRole="radio"
      accessibilityState={{ checked: selected }}
      accessibilityLabel={`${title}. ${sub}`}
      onPress={onPress}
      style={({ pressed }) => [styles.modeCard, selected && styles.modeCardOn, pressed && { opacity: 0.85 }]}
    >
      <Icon name={icon} size={24} color={selected ? colors.marigold : colors.textMuted} />
      <T font="bodyBold" size={16}>
        {title}
      </T>
      <T size={12} color={colors.textSoft} style={{ lineHeight: 17 }}>
        {sub}
      </T>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 12 },
  scroll: { gap: 20, paddingBottom: 16 },
  section: { gap: 10 },
  row: { flexDirection: 'row', gap: 8 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  playerChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    height: 40,
    paddingLeft: 14,
    paddingRight: 4,
    borderRadius: radius.pill,
    backgroundColor: colors.surfaceRaised,
    borderWidth: 1,
    borderColor: colors.lineStrong,
  },
  chipRemove: { width: 32, height: 32, alignItems: 'center', justifyContent: 'center' },
  addRow: { flexDirection: 'row', gap: 8 },
  input: {
    flex: 1,
    height: 48,
    paddingHorizontal: 16,
    borderRadius: radius.sm,
    borderWidth: 1,
    borderColor: colors.lineStrong,
    backgroundColor: colors.surface,
    color: colors.text,
    fontFamily: fonts.body,
    fontSize: 16,
  },
  addButton: {
    width: 48,
    height: 48,
    borderRadius: radius.sm,
    backgroundColor: colors.marigold,
    alignItems: 'center',
    justifyContent: 'center',
  },
  toggles: { borderRadius: radius.md, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.line },
  toggleRow: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 12, paddingHorizontal: 14 },
  modeCard: {
    flex: 1,
    padding: 12,
    gap: 4,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.lineStrong,
    backgroundColor: colors.surface,
  },
  modeCardOn: { borderWidth: 2, borderColor: colors.marigold, backgroundColor: 'rgba(255,182,39,0.12)' },
  error: { textAlign: 'center', marginBottom: 8 },
});
