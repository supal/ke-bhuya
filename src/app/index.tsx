import { useRouter } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';

import { Avatar } from '@/components/avatars';
import { Icon, type IconName } from '@/components/Icon';
import { Mascot } from '@/components/Mascot';
import { Screen, T } from '@/components/ui';
import { useGame } from '@/game/GameContext';
import { charadesStrings } from '@/i18n/charades';
import { numberStrings } from '@/i18n/number';
import { rajaStrings } from '@/i18n/raja';
import type { Lang } from '@/i18n/strings';
import { colors, radius } from '@/theme';

export default function Home() {
  const router = useRouter();
  const { t, lang, updateSettings } = useGame();
  const r = rajaStrings[lang];
  const c = charadesStrings[lang];
  const n = numberStrings[lang];

  return (
    <Screen>
      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        <View style={styles.header}>
          <Mascot size={58} bubble />
          <View style={{ flex: 1 }}>
            <T font="display" size={30} color={colors.text} style={{ lineHeight: 38 }} accessibilityRole="header">
              {t.appName}
            </T>
            <T size={13} color={colors.textMuted} style={{ lineHeight: 18 }}>
              {t.tagline}
            </T>
          </View>
          <LangToggle lang={lang} onChange={(l) => updateSettings({ lang: l })} />
        </View>

        <T font="displayBold" size={20} color={colors.text}>
          {t.chooseGame}
        </T>

        {/* The most-played game gets the big card. */}
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`${t.imposterTitle}. ${t.imposterDesc}`}
          onPress={() => router.push('/imposter/setup')}
          style={({ pressed }) => [styles.hero, pressed && styles.pressed]}
        >
          <View style={styles.heroDeco} />
          <View style={styles.chip}>
            <T font="bodyBold" size={12} color={colors.ink}>
              {t.mostPopular}
            </T>
          </View>
          <View style={styles.heroBody}>
            <View style={{ flex: 1, gap: 2 }}>
              <T font="display" size={28} color={colors.onAccent} style={{ lineHeight: 36 }}>
                {t.imposterTitle}
              </T>
              <T size={14} color="#E6DEFF" style={{ lineHeight: 20 }}>
                {t.imposterDesc}
              </T>
            </View>
            <Mascot size={96} look={-4} />
          </View>
          <View style={styles.heroFoot}>
            <View style={styles.heroMeta}>
              <T font="bodySemi" size={13} color={colors.onAccent}>
                {t.playersRange}
              </T>
              <T size={13} color="#E6DEFF">
                ·
              </T>
              <Icon name="robot" size={15} color={colors.onAccent} strokeWidth={2.2} />
              <T font="bodySemi" size={13} color={colors.onAccent}>
                {t.soloOk}
              </T>
            </View>
            <View style={styles.heroGo}>
              <Icon name="arrow" size={22} color={colors.accent} strokeWidth={2.6} />
            </View>
          </View>
        </Pressable>

        <View style={styles.tiles}>
          <GameTile
            icon="crown"
            bg={colors.marigold}
            edge="#E0A400"
            title={r.title}
            meta={r.playersMeta}
            solo={t.soloOk}
            desc={r.desc}
            onPress={() => router.push('/raja/setup')}
          />
          <GameTile
            icon="hand"
            bg={colors.coral}
            edge="#D9503D"
            title={c.title}
            meta={t.teamsOnly}
            desc={c.desc}
            onPress={() => router.push('/charades/setup')}
          />
        </View>

        <View style={styles.sectionHead}>
          <T font="displayBold" size={20} color={colors.text}>
            {n.puzzles}
          </T>
          <View style={styles.newChip}>
            <T font="bodyBold" size={12} color={colors.ink}>
              {n.isNew}
            </T>
          </View>
        </View>

        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`${n.title}. ${n.desc}. ${n.meta}`}
          onPress={() => router.push('/number/setup')}
          style={({ pressed }) => [styles.puzzle, pressed && styles.pressed]}
        >
          <View style={[styles.tileIcon, { marginBottom: 0 }]}>
            <Icon name="lock" size={26} color={colors.ink} strokeWidth={2} />
          </View>
          <View style={{ flex: 1, gap: 2 }}>
            <T font="display" size={19} color={colors.ink} style={{ lineHeight: 25 }}>
              {n.title}
            </T>
            <T size={13} color={colors.ink} style={{ lineHeight: 18 }}>
              {n.desc}
            </T>
            <T font="bodySemi" size={12} color={colors.ink} style={{ lineHeight: 17 }}>
              {`${n.meta} · ${t.soloOk}`}
            </T>
          </View>
          <Icon name="chevron" size={20} color={colors.ink} strokeWidth={2.6} />
        </Pressable>

        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`${t.soloBannerTitle} ${t.soloBannerSub}`}
          onPress={() => router.push({ pathname: '/imposter/setup', params: { mode: 'solo' } })}
          style={({ pressed }) => [styles.soloRow, pressed && styles.pressed]}
        >
          <View style={styles.soloAvatars}>
            <Avatar index={2} bot size={34} />
            <View style={{ marginLeft: -12 }}>
              <Avatar index={3} bot size={34} />
            </View>
          </View>
          <View style={{ flex: 1 }}>
            <T font="displayBold" size={17} style={{ lineHeight: 23 }}>
              {t.soloBannerTitle}
            </T>
            <T size={13} color={colors.textMuted} style={{ lineHeight: 18 }}>
              {t.soloBannerSub}
            </T>
          </View>
          <View style={styles.soloGo}>
            <Icon name="chevron" size={20} color={colors.accent} strokeWidth={2.6} />
          </View>
        </Pressable>

        <Pressable
          accessibilityRole="button"
          onPress={() => router.push('/how-to-play')}
          style={({ pressed }) => [styles.helpLink, pressed && { opacity: 0.7 }]}
        >
          <Icon name="help" size={20} color={colors.accentDark} />
          <T font="bodyBold" size={16} color={colors.accentDark}>
            {t.howToPlay}
          </T>
        </Pressable>
      </ScrollView>
    </Screen>
  );
}

function GameTile({
  icon,
  bg,
  edge,
  title,
  meta,
  desc,
  solo,
  onPress,
}: {
  icon: IconName;
  bg: string;
  /** Darker bottom edge, so the tile reads as something to press. */
  edge: string;
  title: string;
  meta: string;
  desc: string;
  /** Label for the "can be played solo" tag, if the game can. */
  solo?: string;
  onPress: () => void;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${title}. ${desc}. ${meta}`}
      onPress={onPress}
      style={({ pressed }) => [styles.tile, { backgroundColor: bg, borderColor: edge }, pressed && styles.pressed]}
    >
      <View style={styles.tileIcon}>
        <Icon name={icon} size={26} color={colors.ink} strokeWidth={2} />
      </View>
      <T font="display" size={19} color={colors.ink} style={{ lineHeight: 25 }}>
        {title}
      </T>
      <View style={{ flex: 1 }} />
      <T font="bodySemi" size={12} color={colors.ink} style={{ opacity: 0.8, lineHeight: 17 }}>
        {meta}
      </T>
      {solo ? (
        <View style={styles.tileTag}>
          <Icon name="robot" size={13} color={colors.ink} strokeWidth={2.2} />
          <T font="bodyBold" size={11} color={colors.ink}>
            {solo}
          </T>
        </View>
      ) : null}
    </Pressable>
  );
}

function LangToggle({ lang, onChange }: { lang: Lang; onChange: (l: Lang) => void }) {
  const options: { id: Lang; label: string }[] = [
    { id: 'bn', label: 'বাং' },
    { id: 'en', label: 'EN' },
  ];
  return (
    <View style={styles.langGroup} accessibilityRole="radiogroup">
      {options.map((o) => {
        const on = o.id === lang;
        return (
          <Pressable
            key={o.id}
            accessibilityRole="radio"
            accessibilityLabel={o.id === 'bn' ? 'বাংলা' : 'English'}
            accessibilityState={{ selected: on }}
            onPress={() => onChange(o.id)}
            style={[styles.langOption, on && { backgroundColor: colors.accent }]}
          >
            <T font="bodyBold" size={14} color={on ? colors.onAccent : colors.textMuted}>
              {o.label}
            </T>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  scroll: { flexGrow: 1, gap: 16, paddingBottom: 8 },
  header: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingTop: 4 },
  pressed: { opacity: 0.9, transform: [{ scale: 0.98 }] },
  hero: {
    overflow: 'hidden',
    borderRadius: radius.xl,
    backgroundColor: colors.accent,
    padding: 18,
    gap: 6,
    shadowColor: colors.accent,
    shadowOpacity: 0.3,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 8 },
    elevation: 6,
  },
  heroDeco: {
    position: 'absolute',
    right: -40,
    top: -40,
    width: 170,
    height: 170,
    borderRadius: 85,
    backgroundColor: '#7D5CFF',
  },
  chip: {
    alignSelf: 'flex-start',
    backgroundColor: colors.marigold,
    paddingHorizontal: 10,
    paddingVertical: 2,
    borderRadius: radius.pill,
  },
  heroBody: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  heroFoot: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  heroMeta: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 6, flex: 1 },
  heroGo: {
    width: 46,
    height: 46,
    borderRadius: 23,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  tiles: { flexDirection: 'row', gap: 12 },
  tile: {
    flex: 1,
    minHeight: 178,
    borderRadius: radius.lg,
    borderBottomWidth: 5,
    padding: 14,
    gap: 6,
  },
  tileIcon: {
    width: 44,
    height: 44,
    borderRadius: 14,
    backgroundColor: 'rgba(255,255,255,0.7)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 2,
  },
  tileTag: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 1,
    borderRadius: radius.pill,
    backgroundColor: 'rgba(255,255,255,0.6)',
  },
  sectionHead: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  newChip: { backgroundColor: colors.teal, paddingHorizontal: 10, paddingVertical: 2, borderRadius: radius.pill },
  puzzle: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 14,
    borderRadius: radius.lg,
    borderBottomWidth: 5,
    borderColor: '#5FB4E8',
    backgroundColor: colors.blue,
  },
  soloRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 14,
    borderRadius: radius.lg,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderBottomWidth: 4,
    borderColor: colors.line,
  },
  soloAvatars: { flexDirection: 'row', alignItems: 'center' },
  soloGo: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: colors.accentSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  helpLink: {
    marginTop: 'auto',
    alignSelf: 'center',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    height: 48,
    paddingHorizontal: 20,
  },
  langGroup: {
    flexDirection: 'row',
    gap: 2,
    padding: 3,
    borderRadius: radius.pill,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.line,
  },
  langOption: {
    height: 32,
    minWidth: 40,
    paddingHorizontal: 8,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
