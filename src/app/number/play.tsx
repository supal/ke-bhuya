import * as Haptics from 'expo-haptics';
import { useKeepAwake } from 'expo-keep-awake';
import { useRouter } from 'expo-router';
import { useEffect, useRef, useState, type ComponentRef } from 'react';
import { ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';

import { Avatar } from '@/components/avatars';
import { sharedStyles, TopBar, useQuitGuard } from '@/components/game';
import { Icon } from '@/components/Icon';
import { EntryRow, GuessRow, Keypad, Legend, SecretPlate } from '@/components/number';
import { SoloStatsRow } from '@/components/numberStats';
import { Button, Screen, T } from '@/components/ui';
import { BOT_NAMES } from '@/game/bots';
import { useGame } from '@/game/GameContext';
import {
  addResult,
  CODE_LENGTH,
  duelWinner,
  guesserIndex,
  hiderIndex,
  isSolved,
  MAX_TRIES,
  randomCode,
  roundWinner,
  ruledOut,
  type NumberState,
} from '@/game/number/engine';
import { useNumber } from '@/game/number/NumberContext';
import type { NumberStrings } from '@/i18n/number';
import type { Lang } from '@/i18n/strings';
import { colors, radius } from '@/theme';

type PhaseProps = { game: NumberState; n: NumberStrings; lang: Lang; onQuit: () => void };

/** The computer that hides the number in solo. Index 3 is the teal avatar. */
const BOT_AVATAR = 3;

export default function NumberPlay() {
  useKeepAwake();
  const router = useRouter();
  const { lang } = useGame();
  const { game, n, end } = useNumber();
  const { quit, goHome } = useQuitGuard(end);

  const hadGameOnMount = useRef(!!game);
  useEffect(() => {
    if (!hadGameOnMount.current) router.replace('/number/setup');
  }, [router]);

  if (!game) return null;
  const common = { game, n, lang, onQuit: quit };
  const turn = `${game.round}-${game.half}`;

  switch (game.phase) {
    case 'hide':
      return <HidePhase key={`hide-${turn}`} {...common} />;
    case 'guess':
      return <GuessPhase key={`guess-${turn}`} {...common} />;
    case 'reveal':
      return <RevealPhase key={`reveal-${turn}`} {...common} onHome={goHome} />;
    case 'round':
      return <RoundPhase {...common} />;
    case 'final':
      return <FinalPhase {...common} onHome={goHome} />;
  }
}

/* Hide: one player types a number while the other looks away -------- */

function HidePhase({ game, n, lang, onQuit }: PhaseProps) {
  const { dispatch } = useNumber();
  const [code, setCode] = useState('');
  const hider = hiderIndex(game);
  const other = game.players[guesserIndex(game)];

  return (
    <Screen>
      <TopBar label={n.roundHalf(game.round, game.totalRounds)} onQuit={onQuit} />
      <ScrollView contentContainerStyle={styles.hideBody} showsVerticalScrollIndicator={false}>
        <View style={{ alignItems: 'center', gap: 4 }}>
          <Avatar index={hider} bot={false} size={64} />
          <T font="display" size={28} color={colors.accentDark} style={[sharedStyles.center, { lineHeight: 38 }]} accessibilityRole="header">
            {n.hideTitle(game.players[hider])}
          </T>
          <T size={16} color={colors.textMuted} style={sharedStyles.center}>
            {n.hideSub(other)}
          </T>
        </View>
        <SecretPlate code={code} lang={lang} label={n.secretWas} />
        <Keypad code={code} onChange={setCode} lang={lang} n={n} />
        <View style={sharedStyles.row2}>
          <Button label={n.erase} icon="erase" variant="ghost" height={48} disabled={!code} onPress={() => setCode(code.slice(0, -1))} style={{ flex: 1 }} />
          <Button label={n.random} icon="refresh" variant="ghost" height={48} onPress={() => setCode(randomCode())} style={{ flex: 1.4 }} />
        </View>
      </ScrollView>
      <Button
        label={n.hideBtn(other)}
        icon="arrow"
        disabled={code.length < CODE_LENGTH}
        onPress={() => dispatch({ type: 'hide', code })}
        style={{ marginTop: 12 }}
      />
    </Screen>
  );
}

/* Guess: type, check, read the clues -------------------------------- */

function GuessPhase({ game, n, lang, onQuit }: PhaseProps) {
  const { dispatch, settings, updateSettings } = useNumber();
  const { height: screenH } = useWindowDimensions();
  const [code, setCode] = useState('');
  const scroll = useRef<ComponentRef<typeof ScrollView>>(null);

  const solo = game.mode === 'solo';
  const max = MAX_TRIES[game.level];
  const hider = hiderIndex(game);
  const hiderName = solo ? BOT_NAMES[0][lang] : game.players[hider];
  const full = code.length === CODE_LENGTH;
  const repeat = full && game.guesses.some((g) => g.code === code);
  const last = game.guesses.length === max - 1;
  const rowH = screenH < 700 ? 42 : 50;

  function check() {
    if (!full || repeat) return;
    const solved = code === game.secret;
    const tryNo = game.guesses.length + 1;
    Haptics.notificationAsync(
      solved
        ? Haptics.NotificationFeedbackType.Success
        : tryNo === max
          ? Haptics.NotificationFeedbackType.Error
          : Haptics.NotificationFeedbackType.Warning,
    ).catch(() => {});
    if (solo && (solved || tryNo === max)) {
      const stats = settings.stats;
      updateSettings({ stats: { ...stats, [game.level]: addResult(stats[game.level], solved ? tryNo : null) } });
    }
    dispatch({ type: 'guess', code });
    setCode('');
  }

  return (
    <Screen style={{ gap: 10 }}>
      <TopBar
        label={`${solo ? '' : `${n.roundHalf(game.round, game.totalRounds)} · `}${n.tryOf(game.guesses.length + 1, max)}`}
        onQuit={onQuit}
      />
      <View style={styles.hidBy}>
        <Avatar index={solo ? BOT_AVATAR : hider} bot={solo} size={40} />
        <View style={{ flex: 1 }}>
          <T font="bodyBold" size={15}>
            {n.hidBy(hiderName)}
          </T>
          <T size={14} color={colors.textMuted}>
            {solo ? n.guessSolo : n.guessNow(game.players[guesserIndex(game)])}
          </T>
        </View>
      </View>

      <ScrollView
        ref={scroll}
        style={{ flex: 1 }}
        contentContainerStyle={{ gap: 8, paddingBottom: 4 }}
        showsVerticalScrollIndicator={false}
        onContentSizeChange={() => scroll.current?.scrollToEnd({ animated: true })}
      >
        {game.guesses.map((g) => (
          <GuessRow key={g.code} guess={g} level={game.level} lang={lang} n={n} height={rowH} />
        ))}
        <EntryRow code={code} lang={lang} height={rowH} pad={game.level === 'hard'} />
        {repeat || last ? (
          <T font="bodySemi" size={14} color={colors.coralText} style={sharedStyles.center} accessibilityLiveRegion="polite">
            {repeat ? n.already : n.lastTry}
          </T>
        ) : null}
      </ScrollView>

      <Legend n={n} level={game.level} />
      <Keypad code={code} onChange={setCode} out={ruledOut(game)} lang={lang} n={n} />
      <View style={sharedStyles.row2}>
        <Button
          label=""
          accessibilityLabel={n.erase}
          icon="erase"
          variant="ghost"
          height={56}
          disabled={!code}
          onPress={() => setCode(code.slice(0, -1))}
          style={{ width: 76 }}
        />
        <Button label={n.check} icon="check" height={56} disabled={!full || repeat} onPress={check} style={{ flex: 1 }} />
      </View>
    </Screen>
  );
}

/* Reveal: the number, and the tries that led to it ------------------ */

function RevealPhase({ game, n, lang, onQuit, onHome }: PhaseProps & { onHome: () => void }) {
  const { dispatch, settings } = useNumber();
  const solo = game.mode === 'solo';
  const solved = isSolved(game);
  const guesser = game.players[guesserIndex(game)];
  const lastRound = game.round >= game.totalRounds;

  return (
    <Screen style={{ gap: 12 }}>
      <TopBar label={solo ? n.level[game.level] : n.roundHalf(game.round, game.totalRounds)} onQuit={solo ? onHome : onQuit} />
      <ScrollView contentContainerStyle={{ gap: 14, paddingBottom: 8 }} showsVerticalScrollIndicator={false}>
        <View style={[sharedStyles.banner, { backgroundColor: solved ? colors.mint : colors.coral }]}>
          <T font="display" size={32} color={colors.ink} style={[sharedStyles.center, { lineHeight: 42 }]} accessibilityRole="header">
            {solved ? (solo ? n.foundSolo : n.foundBy(guesser)) : n.lost}
          </T>
          <T font="bodySemi" size={16} color={colors.ink} style={sharedStyles.center}>
            {solved ? n.foundSub(game.guesses.length) : n.lostSub}
          </T>
        </View>
        <SecretPlate code={game.secret} lang={lang} label={n.secretWas} size={60} />
        {solo && <SoloStatsRow stats={settings.stats[game.level]} n={n} lang={lang} />}
        <View style={{ gap: 6 }}>
          {game.guesses.map((g) => (
            <GuessRow key={g.code} guess={g} level={game.level} lang={lang} n={n} height={42} />
          ))}
        </View>
      </ScrollView>
      {solo ? (
        <View style={sharedStyles.row2}>
          <Button label={n.home} variant="ghost" height={56} onPress={onHome} style={{ flex: 1 }} />
          <Button
            label={n.newNumber}
            height={56}
            onPress={() => dispatch({ type: 'start', mode: 'solo', level: game.level, players: game.players, rounds: 1 })}
            style={{ flex: 2 }}
          />
        </View>
      ) : (
        <Button
          label={game.half === 0 ? n.nowHides(guesser) : lastRound ? n.seeWinner : n.seeRound}
          icon="arrow"
          onPress={() => dispatch({ type: 'next' })}
        />
      )}
    </Screen>
  );
}

/* Round result: both players' tries side by side -------------------- */

function DuelCards({ game, n, winner, lines }: { game: NumberState; n: NumberStrings; winner: number | null; lines: (i: number) => [string, string] }) {
  return (
    <View style={styles.duel}>
      {[0, 1].map((i) => {
        const [big, small] = lines(i);
        return (
          <View key={i} style={[styles.duelCard, winner === i && styles.duelWin]}>
            <Avatar index={i} bot={false} size={56} />
            <T font="bodyBold" size={17} numberOfLines={1}>
              {game.players[i]}
            </T>
            <T font="display" size={24} color={colors.accentDark} style={[sharedStyles.center, { lineHeight: 34 }]} numberOfLines={1} adjustsFontSizeToFit>
              {big}
            </T>
            <T size={13} color={colors.textMuted} style={sharedStyles.center}>
              {small}
            </T>
          </View>
        );
      })}
    </View>
  );
}

function RoundPhase({ game, n, onQuit }: PhaseProps) {
  const { dispatch } = useNumber();
  const max = MAX_TRIES[game.level];
  const winner = roundWinner(game.tries);
  return (
    <Screen>
      <TopBar label={n.roundHalf(game.round, game.totalRounds)} onQuit={onQuit} />
      <View style={styles.middle}>
        <T font="display" size={34} color={colors.accent} style={[sharedStyles.center, { lineHeight: 46 }]} accessibilityRole="header">
          {winner == null ? n.roundTie : n.roundWon(game.players[winner])}
        </T>
        <DuelCards game={game} n={n} winner={winner} lines={(i) => [n.triesCount(game.tries[i] ?? 0, max), n.roundsWon(game.wins[i])]} />
        <T size={15} color={colors.textMuted} style={sharedStyles.center}>
          {n.fewerWins}
        </T>
      </View>
      <Button label={n.nextRound} icon="arrow" onPress={() => dispatch({ type: 'next' })} />
    </Screen>
  );
}

function FinalPhase({ game, n, onHome }: PhaseProps & { onHome: () => void }) {
  const { dispatch } = useNumber();
  const winner = duelWinner(game);
  const max = MAX_TRIES[game.level];
  const levelOnRounds = game.wins[0] === game.wins[1];

  useEffect(() => {
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
  }, []);

  return (
    <Screen>
      <View style={styles.middle}>
        <View style={{ alignItems: 'center', gap: 6 }}>
          <T font="bodySemi" size={15} color={colors.textMuted}>
            {n.roundsDone(game.totalRounds)}
          </T>
          <Icon name="crown" size={92} color={colors.gold} strokeWidth={1.5} />
          <T font="display" size={42} color={colors.accent} style={[sharedStyles.center, { lineHeight: 54 }]} accessibilityRole="header">
            {winner == null ? n.tie : n.winner(game.players[winner])}
          </T>
          {levelOnRounds ? (
            <T size={16} color={colors.textSoft} style={sharedStyles.center}>
              {winner == null ? n.tieSub : n.byTries}
            </T>
          ) : null}
        </View>
        <DuelCards game={game} n={n} winner={winner} lines={(i) => [n.winsShort(game.wins[i]), n.totalTries(game.totals[i])]} />
        {game.missed ? (
          <T size={13} color={colors.textMuted} style={sharedStyles.center}>
            {n.missRule(max + 1)}
          </T>
        ) : null}
      </View>
      <View style={sharedStyles.row2}>
        <Button label={n.home} variant="ghost" height={56} onPress={onHome} style={{ flex: 1 }} />
        <Button
          label={n.again}
          height={56}
          onPress={() => dispatch({ type: 'start', mode: 'duel', level: game.level, players: game.players, rounds: game.totalRounds })}
          style={{ flex: 2 }}
        />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  hideBody: { flexGrow: 1, gap: 18, paddingTop: 8 },
  hidBy: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 8,
    paddingHorizontal: 14,
    borderRadius: radius.md,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderBottomWidth: 4,
    borderColor: colors.line,
  },
  middle: { flex: 1, justifyContent: 'center', gap: 20 },
  duel: { flexDirection: 'row', gap: 12 },
  duelCard: {
    flex: 1,
    alignItems: 'center',
    gap: 4,
    paddingVertical: 18,
    paddingHorizontal: 10,
    borderRadius: radius.lg,
    borderWidth: 2,
    borderBottomWidth: 5,
    borderColor: colors.line,
    backgroundColor: colors.surface,
  },
  duelWin: { borderColor: '#E0A400', backgroundColor: '#FFF4D1' },
});
