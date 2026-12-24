import * as Haptics from 'expo-haptics';
import { useKeepAwake } from 'expo-keep-awake';
import { useRouter } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';

import { Avatar } from '@/components/avatars';
import { sharedStyles, TimerRing, TopBar, useCountdown, useQuitGuard } from '@/components/game';
import { Icon } from '@/components/Icon';
import { Blanks, Car, CarWord, Hearts, Link, TileBank, type CarTone } from '@/components/train';
import { Button, Screen, T } from '@/components/ui';
import { useGame } from '@/game/GameContext';
import {
  isFull,
  isRight,
  LIVES,
  placedTiles,
  POINTS,
  trainKey,
  wantedTiles,
  type PartyState,
  type SoloState,
} from '@/game/train/engine';
import { useTrain } from '@/game/train/TrainContext';
import type { TrainStrings } from '@/i18n/train';
import { num, type Lang } from '@/i18n/strings';
import { colors, radius } from '@/theme';

type Common = { w: TrainStrings; lang: Lang; onQuit: () => void; onHome: () => void };
type SoloProps = Common & { game: SoloState };
type PartyProps = Common & { game: PartyState };

export default function TrainPlay() {
  useKeepAwake();
  const router = useRouter();
  const { lang } = useGame();
  const { game, w, end } = useTrain();
  const { quit, goHome } = useQuitGuard(end);

  const hadGameOnMount = useRef(!!game);
  useEffect(() => {
    if (!hadGameOnMount.current) router.replace('/train/setup');
  }, [router]);

  if (!game) return null;
  const common = { w, lang, onQuit: quit, onHome: goHome };

  if (game.mode === 'solo') {
    if (game.phase === 'final') return <SoloFinal game={game} {...common} />;
    return <Ride key={game.index} game={game} {...common} />;
  }
  if (game.phase === 'final') return <PartyFinal game={game} {...common} />;
  if (game.phase === 'ready') return <PartyReady key={`ready-${game.turn}`} game={game} {...common} />;
  return <PartyTurn key={`turn-${game.turn}`} game={game} {...common} />;
}

/** Tiles are capital letters in English; a finished word reads normally. */
function wordText(tiles: string[], lang: Lang) {
  const s = tiles.join('');
  return lang === 'en' ? s[0] + s.slice(1).toLowerCase() : s;
}

/* Solo: spell the hidden cars, one after the other ------------------ */

function Ride({ game, w, lang, onQuit }: SoloProps) {
  const { dispatch, settings, updateSettings } = useTrain();
  const train = game.trains[game.index];
  const arrived = game.phase === 'arrived';
  const wrong = !arrived && isFull(game) && !isRight(game);
  const clean = game.results.every((r) => r === 'clean');
  const lastTrain = game.index + 1 >= game.trains.length;
  const last = train.words.length - 1;
  const hidden = train.banks.length;
  // Small phones get slimmer cars, so the last word (a clue) stays on screen.
  const small = useWindowDimensions().height < 740;
  const carH = small ? 38 : 50;

  // A wrong word shows for a moment, then the tiles go back.
  useEffect(() => {
    if (!wrong) return;
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error).catch(() => {});
    const id = setTimeout(() => dispatch({ type: 'clear' }), 900);
    return () => clearTimeout(id);
  }, [wrong, dispatch]);

  const done = game.results.length;
  useEffect(() => {
    if (done > 0) Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
  }, [done]);

  function next() {
    if (lastTrain) {
      const key = trainKey(lang, game.level);
      if (game.score > (settings.best[key] ?? 0)) updateSettings({ best: { ...settings.best, [key]: game.score } });
    }
    dispatch({ type: 'nextTrain' });
  }

  return (
    <Screen style={{ gap: 10 }}>
      <TopBar
        label={w.trainOf(game.index + 1, game.trains.length)}
        onQuit={onQuit}
        right={
          <View style={styles.score} accessible accessibilityLabel={w.points(game.score)}>
            <T font="display" size={18} color={colors.ink} style={{ lineHeight: 26 }}>
              {num(game.score, lang)}
            </T>
          </View>
        }
      />
      {arrived ? (
        <View style={{ alignItems: 'center' }}>
          <T font="display" size={28} color={colors.accentDark} style={[sharedStyles.center, { lineHeight: 38 }]} accessibilityRole="header">
            {w.arrived}
          </T>
          <T size={15} color={colors.textMuted}>
            {clean ? w.arrivedClean : w.arrivedHelp}
          </T>
        </View>
      ) : (
        <T size={14} color={wrong ? colors.coralText : colors.textMuted} font={wrong ? 'bodyBold' : 'body'} style={sharedStyles.center} accessibilityLiveRegion="polite">
          {wrong ? w.wrong : w.rule}
        </T>
      )}

      <ScrollView style={{ flex: 1 }} contentContainerStyle={{ paddingBottom: 8 }} showsVerticalScrollIndicator={false}>
        {train.words.map((tiles, i) => {
          const h = i - 1;
          const given = i === 0 || i === last;
          const solved = given || h < game.results.length;
          const active = !arrived && !given && h === game.car;
          const prevKnown = i === 1 || i - 2 < game.results.length;
          const linked = i > 0 && solved && prevKnown;
          const tone: CarTone = given ? 'given' : solved ? (game.results[h] === 'skipped' ? 'skipped' : 'solved') : active ? 'active' : 'waiting';
          const lead = game.level === 'easy' ? 1 : 0;
          const shown = active ? [...tiles.slice(0, lead), ...placedTiles(game)] : tiles.slice(0, lead);
          return (
            <View key={i}>
              {i > 0 ? <Link phrase={linked ? train.joined[i - 1] : undefined} height={small ? 18 : 22} /> : null}
              {solved ? (
                <CarWord word={wordText(tiles, lang)} tone={tone} height={carH} />
              ) : (
                <Car tone={tone} height={carH} label={`${w.hiddenWord(tiles.length)}: ${tiles.map((_, k) => shown[k] ?? w.empty).join(' ')}`}>
                  <Blanks tiles={shown} total={tiles.length} fixed={lead + (active ? game.locked : 0)} wrong={active && wrong} height={small ? 30 : 38} />
                </Car>
              )}
            </View>
          );
        })}
        {arrived && clean ? (
          <View style={[sharedStyles.panel, styles.bonus]}>
            <T font="bodySemi" size={16}>
              {w.bonus}
            </T>
            <T font="display" size={22} color={colors.accentDark}>
              +{num(POINTS.bonus, lang)}
            </T>
          </View>
        ) : null}
      </ScrollView>

      {arrived ? (
        <Button label={lastTrain ? w.seeScore : w.nextTrain} icon="arrow" onPress={next} />
      ) : (
        <>
          <TileBank
            tiles={train.banks[Math.min(game.car, hidden - 1)]}
            used={game.placed}
            disabled={game.placed.length >= wantedTiles(game).length}
            onPick={(tile) => {
              Haptics.selectionAsync().catch(() => {});
              dispatch({ type: 'place', tile });
            }}
          />
          <View style={sharedStyles.row2}>
            <Button
              label=""
              accessibilityLabel={w.erase}
              icon="erase"
              variant="ghost"
              height={48}
              disabled={wrong || game.placed.length <= game.locked}
              onPress={() => dispatch({ type: 'erase' })}
              style={{ width: 64 }}
            />
            <Button label={w.hint} icon="bulb" variant="ghost" height={48} disabled={wrong} onPress={() => dispatch({ type: 'hint' })} style={{ flex: 1.5 }} />
            <Button label={w.skip} variant="ghost" height={48} disabled={wrong} onPress={() => dispatch({ type: 'skip' })} style={{ flex: 1 }} />
          </View>
        </>
      )}
    </Screen>
  );
}

function SoloFinal({ game, w, lang, onHome }: SoloProps) {
  const { settings, startSolo } = useTrain();
  const best = settings.best[trainKey(lang, game.level)] ?? 0;
  const isBest = game.score > 0 && game.score >= best;
  return (
    <Screen>
      <View style={styles.middle}>
        <T font="bodySemi" size={15} color={colors.textMuted}>
          {`${w.runDone(game.trains.length)} · ${w.level[game.level]}`}
        </T>
        <Icon name="train" size={96} color={colors.accent} strokeWidth={1.5} />
        <T font="display" size={52} color={colors.accent} style={{ lineHeight: 66 }} accessibilityRole="header">
          {w.points(game.score)}
        </T>
        <T font="bodySemi" size={17} color={isBest ? colors.mintText : colors.textSoft}>
          {isBest ? w.newBest : w.best(best)}
        </T>
      </View>
      <View style={sharedStyles.row2}>
        <Button label={w.home} variant="ghost" height={56} onPress={onHome} style={{ flex: 1 }} />
        <Button label={w.again} height={56} onPress={() => startSolo(game.level)} style={{ flex: 2 }} />
      </View>
    </Screen>
  );
}

/* Party: say it aloud, the group decides ---------------------------- */

function Players({ game, w }: { game: PartyState; w: TrainStrings }) {
  return (
    <View style={styles.players}>
      {game.players.map((p, i) => (
        <View
          key={p}
          style={[styles.player, i === game.current && styles.playerOn, game.lives[i] === 0 && { opacity: 0.4 }]}
          accessible
          accessibilityLabel={w.livesLeft(p, game.lives[i])}
        >
          <Avatar index={i} bot={false} size={34} />
          <T font="bodySemi" size={13} numberOfLines={1} style={{ maxWidth: 72 }}>
            {p}
          </T>
          <Hearts lives={game.lives[i]} total={LIVES} size={13} />
        </View>
      ))}
    </View>
  );
}

function StartWord({ game, w }: { game: PartyState; w: TrainStrings }) {
  return (
    <View style={{ alignSelf: 'stretch', gap: 6 }}>
      <T size={14} color={colors.textMuted} style={sharedStyles.center}>
        {w.startWord}
      </T>
      <CarWord word={game.start} tone="given" height={60} />
    </View>
  );
}

function PartyReady({ game, w, onQuit }: PartyProps) {
  const { dispatch } = useTrain();
  const lost = game.lostBy;
  return (
    <Screen style={{ gap: 12 }}>
      <TopBar label={w.title} onQuit={onQuit} />
      <Players game={game} w={w} />
      <ScrollView contentContainerStyle={styles.middle} showsVerticalScrollIndicator={false}>
        {lost != null ? (
          <View style={styles.lost}>
            <T font="bodyBold" size={16} color={colors.coralText} style={sharedStyles.center} accessibilityLiveRegion="polite">
              {game.lives[lost] > 0 ? w.lostLife(game.players[lost]) : w.isOut(game.players[lost])}
            </T>
            <T size={14} color={colors.textSoft} style={sharedStyles.center}>
              {w.newTrain}
            </T>
          </View>
        ) : null}
        <View style={{ alignItems: 'center', alignSelf: 'stretch' }}>
          <T size={18} color={colors.textMuted}>
            {w.passTo}
          </T>
          <T font="display" size={48} color={colors.accent} style={[sharedStyles.center, { lineHeight: 62 }]} numberOfLines={1} adjustsFontSizeToFit>
            {game.players[game.current]}
          </T>
          {w.passToSuffix ? (
            <T size={16} color={colors.textSoft}>
              {w.passToSuffix}
            </T>
          ) : null}
        </View>
      </ScrollView>
      <Button label={w.ready} icon="arrow" onPress={() => dispatch({ type: 'go' })} />
    </Screen>
  );
}

function PartyTurn({ game, w, lang, onQuit }: PartyProps) {
  const { dispatch } = useTrain();
  const left = useCountdown(game.seconds);
  const first = game.cars === 1;
  // The next player's screen appears under the same thumb: ignore quick double taps.
  const [armed, setArmed] = useState(false);
  useEffect(() => {
    const id = setTimeout(() => setArmed(true), 600);
    return () => clearTimeout(id);
  }, []);

  return (
    <Screen style={{ gap: 12 }}>
      <TopBar label={`${w.trainNow} · ${w.cars(game.cars)}`} onQuit={onQuit} />
      <Players game={game} w={w} />
      <ScrollView contentContainerStyle={styles.middle} showsVerticalScrollIndicator={false}>
        <TimerRing left={left} total={game.seconds} lang={lang} unit={w.seconds} timeUp={w.timeUp} a11yLabel={w.secondsLeft(left)} />
        <View style={{ alignItems: 'center', gap: 2 }}>
          <T font="display" size={30} color={colors.accentDark} style={[sharedStyles.center, { lineHeight: 40 }]} accessibilityRole="header">
            {w.yourTurn(game.players[game.current])}
          </T>
          <T size={16} color={colors.textSoft} style={sharedStyles.center}>
            {first ? w.sayFirst(game.start) : w.sayNext}
          </T>
        </View>
        {first ? <StartWord game={game} w={w} /> : null}
      </ScrollView>
      <View style={{ gap: 10 }}>
        {left > 0 ? (
          <Button label={w.agree} icon="check" disabled={!armed} onPress={() => dispatch({ type: 'agree' })} />
        ) : null}
        <Button
          label={w.miss}
          icon="close"
          variant={left > 0 ? 'ghost' : 'danger'}
          height={left > 0 ? 52 : 60}
          disabled={!armed}
          onPress={() => {
            Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error).catch(() => {});
            dispatch({ type: 'miss', lang });
          }}
        />
      </View>
    </Screen>
  );
}

function PartyFinal({ game, w, lang, onHome }: PartyProps) {
  const { dispatch } = useTrain();
  useEffect(() => {
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
  }, []);
  return (
    <Screen>
      <View style={styles.middle}>
        <Icon name="crown" size={92} color={colors.gold} strokeWidth={1.5} />
        <T font="display" size={42} color={colors.accent} style={[sharedStyles.center, { lineHeight: 54 }]} accessibilityRole="header">
          {w.winner(game.players[game.current])}
        </T>
        <T size={16} color={colors.textSoft}>
          {w.lastOne}
        </T>
        <Players game={game} w={w} />
        <View style={[sharedStyles.panel, styles.bonus, { alignSelf: 'stretch' }]}>
          <T font="bodySemi" size={16}>
            {w.longest}
          </T>
          <T font="display" size={22} color={colors.accentDark}>
            {w.cars(game.longest)}
          </T>
        </View>
      </View>
      <View style={sharedStyles.row2}>
        <Button label={w.home} variant="ghost" height={56} onPress={onHome} style={{ flex: 1 }} />
        <Button
          label={w.again}
          height={56}
          onPress={() => dispatch({ type: 'startParty', lang, players: game.players, seconds: game.seconds })}
          style={{ flex: 2 }}
        />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  score: {
    minWidth: 46,
    height: 46,
    paddingHorizontal: 10,
    borderRadius: 16,
    borderBottomWidth: 3,
    borderColor: '#E0A400',
    backgroundColor: colors.marigold,
    alignItems: 'center',
    justifyContent: 'center',
  },
  bonus: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 12 },
  middle: { flexGrow: 1, alignItems: 'center', justifyContent: 'center', gap: 16 },
  players: { alignSelf: 'stretch', flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 6 },
  player: {
    alignItems: 'center',
    gap: 2,
    width: '23%',
    paddingVertical: 6,
    borderRadius: 16,
    borderWidth: 2,
    borderColor: 'transparent',
  },
  playerOn: { borderColor: colors.accent, backgroundColor: colors.surface },
  lost: { alignSelf: 'stretch', padding: 12, borderRadius: radius.md, backgroundColor: '#FFE9E5', gap: 2 },
});
