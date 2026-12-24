import * as Haptics from 'expo-haptics';
import { useKeepAwake } from 'expo-keep-awake';
import { useRouter } from 'expo-router';
import { useEffect, useRef, useState, type ComponentRef } from 'react';
import { KeyboardAvoidingView, Pressable, ScrollView, StyleSheet, TextInput, useWindowDimensions, View } from 'react-native';

import { Avatar } from '@/components/avatars';
import { sharedStyles, TopBar, useCountdown, useQuitGuard, VersusCards } from '@/components/game';
import { Icon } from '@/components/Icon';
import { Blanks, Car, CarWord, Link, TileBank, type CarTone } from '@/components/train';
import { Button, Screen, T } from '@/components/ui';
import { shuffle } from '@/game/engine';
import { useGame } from '@/game/GameContext';
import {
  cardsFor,
  cardText,
  checkWords,
  duelWinner,
  finderIndex,
  isFull,
  isRight,
  placedTiles,
  POINTS,
  setterIndex,
  TRAIN_WORDS,
  trainKey,
  wantedTiles,
  wordText,
  type DuelState,
  type SoloState,
} from '@/game/train/engine';
import { useTrain } from '@/game/train/TrainContext';
import type { TrainStrings } from '@/i18n/train';
import { num, type Lang } from '@/i18n/strings';
import { colors, fonts, radius } from '@/theme';

type Common = { w: TrainStrings; lang: Lang; onQuit: () => void; onHome: () => void };
type SoloProps = Common & { game: SoloState };
type DuelProps = Common & { game: DuelState };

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

  const turn = `${game.round}-${game.half}`;
  switch (game.phase) {
    case 'set':
      return <SetPhase key={`set-${turn}`} game={game} {...common} />;
    case 'ready':
      return <ReadyPhase game={game} {...common} />;
    case 'ride':
      return <DuelRide key={`ride-${turn}`} game={game} {...common} />;
    case 'result':
      return <ResultPhase game={game} {...common} />;
    case 'round':
      return <RoundPhase game={game} {...common} />;
    case 'final':
      return <DuelFinal game={game} {...common} />;
  }
}

/* Solo: spell the hidden cars, one after the other ------------------ */

type RideProps = SoloProps & {
  /** Duel only: the clock, and what to do when it stops. */
  clock?: { seconds: number; label: string; onDone: (used: number) => void };
};

function Ride({ game, w, lang, onQuit, clock }: RideProps) {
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

  const left = useCountdown(clock?.seconds ?? 0, !!clock && !arrived);
  const over = !!clock && (arrived || left === 0);
  useEffect(() => {
    if (over && clock) clock.onDone(clock.seconds - left);
    // Only when the clock stops; the duel ignores a second call.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [over]);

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
        label={clock ? clock.label : w.trainOf(game.index + 1, game.trains.length)}
        onQuit={onQuit}
        right={
          <View style={styles.score} accessible accessibilityLabel={w.points(game.score)}>
            <T font="display" size={18} color={colors.ink} style={{ lineHeight: 26 }}>
              {num(game.score, lang)}
            </T>
          </View>
        }
      />
      {clock ? (
        <View style={styles.clock} accessible accessibilityLabel={w.secondsLeft(left)}>
          <View style={styles.clockTrack}>
            <View style={[styles.clockFill, { width: `${(left / clock.seconds) * 100}%` }, left <= 10 && { backgroundColor: colors.coral }]} />
          </View>
          <T font="display" size={18} color={left <= 10 ? colors.coralText : colors.ink} style={styles.clockText}>
            {w.secondsShort(left)}
          </T>
        </View>
      ) : null}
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
                <CarWord word={wordText(tiles)} tone={tone} height={carH} />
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

/* Duel: build the train, from cards or by typing --------------------- */

const CARDS_SHOWN = 6;

function SetPhase(props: DuelProps) {
  const [typing, setTyping] = useState(false);
  const [start, setStart] = useState<string[]>([]);
  if (typing) return <TypeTrain {...props} start={start} onCards={() => setTyping(false)} />;
  return (
    <PickTrain
      {...props}
      onType={(words) => {
        setStart(words);
        setTyping(true);
      }}
    />
  );
}

function SetHead({ game, title, sub }: { game: DuelState; title: string; sub: string }) {
  return (
    <View style={styles.setHead}>
      <Avatar index={setterIndex(game)} bot={false} size={48} />
      <View style={{ flex: 1 }}>
        <T font="display" size={24} color={colors.accentDark} style={{ lineHeight: 34 }} accessibilityRole="header">
          {title}
        </T>
        <T size={14} color={colors.textMuted}>
          {sub}
        </T>
      </View>
    </View>
  );
}

function PickTrain({ game, w, lang, onQuit, onType }: DuelProps & { onType: (words: string[]) => void }) {
  const { dispatch } = useTrain();
  const small = useWindowDimensions().height < 740;
  const count = TRAIN_WORDS[game.level];
  const [words, setWords] = useState<string[]>([]);
  const [deck, setDeck] = useState(() => shuffle(cardsFor(lang, game.level, [])));
  const [page, setPage] = useState(0);
  const setter = setterIndex(game);
  const other = game.players[finderIndex(game)];
  const full = words.length === count;
  const cards = deck.slice(page * CARDS_SHOWN, (page + 1) * CARDS_SHOWN);

  function choose(next: string[]) {
    Haptics.selectionAsync().catch(() => {});
    setWords(next);
    setDeck(shuffle(cardsFor(lang, game.level, next)));
    setPage(0);
  }

  return (
    <Screen style={{ gap: 10 }}>
      <TopBar label={w.roundOf(game.round, game.totalRounds)} onQuit={onQuit} />
      <SetHead game={game} title={w.setTitle(game.players[setter])} sub={w.setSub(other)} />
      <ScrollView style={{ flex: 1 }} contentContainerStyle={{ paddingBottom: 4 }} showsVerticalScrollIndicator={false}>
        {Array.from({ length: count }, (_, i) => {
          const hidden = i > 0 && i < count - 1;
          const word = words[i];
          return (
            <View key={i}>
              {i > 0 ? <Link height={small ? 12 : 18} /> : null}
              <Car
                tone={word ? (hidden ? 'skipped' : 'given') : i === words.length ? 'active' : 'waiting'}
                height={small ? 34 : 46}
                label={`${w.wordN(i + 1)}, ${hidden ? w.willHide : w.willShow}: ${word ? cardText(word) : w.empty}`}
              >
                {word ? (
                  <T font="display" size={small ? 19 : 22} color={hidden ? colors.ink : colors.onAccent} style={{ lineHeight: small ? 26 : 32 }}>
                    {cardText(word)}
                  </T>
                ) : (
                  <T font="bodySemi" size={13} color={colors.textMuted}>
                    {hidden ? w.willHide : w.willShow}
                  </T>
                )}
              </Car>
            </View>
          );
        })}
      </ScrollView>

      <T font="bodyBold" size={16} color={full ? colors.mintText : colors.text} style={sharedStyles.center} accessibilityLiveRegion="polite">
        {full ? w.trainReady : words.length ? w.pickNext(cardText(words[words.length - 1])) : w.pickFirst}
      </T>
      {full ? null : (
        <View style={styles.cards}>
          {cards.map((x) => (
            <Pressable
              key={x}
              accessibilityRole="button"
              accessibilityLabel={cardText(x)}
              onPress={() => choose([...words, x])}
              style={({ pressed }) => [styles.card, pressed && { opacity: 0.75, transform: [{ scale: 0.97 }] }]}
            >
              <T font="displayBold" size={18} style={{ lineHeight: 28 }} numberOfLines={1} adjustsFontSizeToFit>
                {cardText(x)}
              </T>
            </Pressable>
          ))}
        </View>
      )}
      <View style={sharedStyles.row2}>
        <Button
          label=""
          accessibilityLabel={w.undo}
          icon="erase"
          variant="ghost"
          height={46}
          disabled={!words.length}
          onPress={() => choose(words.slice(0, -1))}
          style={{ width: 60 }}
        />
        {deck.length > CARDS_SHOWN ? (
          <Button
            label={w.otherCards}
            variant="ghost"
            height={46}
            onPress={() => setPage((page + 1) * CARDS_SHOWN >= deck.length ? 0 : page + 1)}
            style={{ flex: 1 }}
          />
        ) : null}
        <Button label={w.typeOwn} variant="ghost" height={46} onPress={() => onType(words.map(cardText))} style={{ flex: 1 }} />
      </View>
      <Button label={w.setBtn(other)} icon="arrow" disabled={!full} onPress={() => dispatch({ type: 'setWords', words })} />
    </Screen>
  );
}

function TypeTrain({ game, w, onQuit, start, onCards }: DuelProps & { start: string[]; onCards: () => void }) {
  const { dispatch } = useTrain();
  const count = TRAIN_WORDS[game.level];
  const [words, setWords] = useState<string[]>(() => Array.from({ length: count }, (_, i) => start[i] ?? ''));
  const [error, setError] = useState<{ index: number; text: string } | null>(null);
  const inputs = useRef<(ComponentRef<typeof TextInput> | null)[]>([]);
  const setter = setterIndex(game);
  const other = game.players[finderIndex(game)];

  function submit() {
    const bad = checkWords(words);
    if (!bad) return dispatch({ type: 'setWords', words });
    setError({ index: bad.index, text: w.problem[bad.problem] });
    inputs.current[bad.index]?.focus();
  }

  return (
    <Screen>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior="padding">
        <TopBar label={w.roundOf(game.round, game.totalRounds)} onQuit={onQuit} />
        <ScrollView contentContainerStyle={styles.setBody} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
          <SetHead game={game} title={w.setTitle(game.players[setter])} sub={w.typeSub(other)} />
          {words.map((word, i) => {
            const hidden = i > 0 && i < count - 1;
            const bad = error?.index === i;
            return (
              <View key={i}>
                <View style={[styles.wordRow, hidden ? styles.wordHidden : styles.wordShown, bad && { borderColor: colors.coral }]}>
                  <TextInput
                    ref={(el) => {
                      inputs.current[i] = el;
                    }}
                    value={word}
                    onChangeText={(v) => {
                      setWords(words.map((x, j) => (j === i ? v : x)));
                      setError(null);
                    }}
                    placeholder={w.wordN(i + 1)}
                    placeholderTextColor={colors.textMuted}
                    accessibilityLabel={`${w.wordN(i + 1)}, ${hidden ? w.willHide : w.willShow}`}
                    autoCorrect={false}
                    autoComplete="off"
                    maxLength={24}
                    returnKeyType={i === count - 1 ? 'done' : 'next'}
                    submitBehavior={i === count - 1 ? 'blurAndSubmit' : 'submit'}
                    onSubmitEditing={() => inputs.current[i + 1]?.focus()}
                    style={styles.wordInput}
                  />
                  <View style={[styles.wordTag, { backgroundColor: hidden ? colors.marigold : colors.accentSoft }]}>
                    <T font="bodySemi" size={12} color={hidden ? colors.ink : colors.accentDark} style={{ lineHeight: 18 }}>
                      {hidden ? w.willHide : w.willShow}
                    </T>
                  </View>
                </View>
                {bad ? (
                  <T font="bodySemi" size={13} color={colors.coralText} style={{ marginTop: 4 }} accessibilityLiveRegion="polite">
                    {error.text}
                  </T>
                ) : null}
              </View>
            );
          })}
          <Button label={w.useCards} variant="ghost" height={48} onPress={onCards} />
        </ScrollView>
        <Button label={w.setBtn(other)} icon="arrow" onPress={submit} style={{ marginTop: 10 }} />
      </KeyboardAvoidingView>
    </Screen>
  );
}

/* Duel: hand over, then find the words ------------------------------ */

function ReadyPhase({ game, w, onQuit }: DuelProps) {
  const { dispatch } = useTrain();
  const finder = finderIndex(game);
  return (
    <Screen>
      <TopBar label={w.roundOf(game.round, game.totalRounds)} onQuit={onQuit} />
      <View style={styles.middle}>
        <Avatar index={finder} bot={false} size={96} />
        <View style={{ alignItems: 'center', alignSelf: 'stretch' }}>
          <T size={18} color={colors.textMuted}>
            {w.passTo}
          </T>
          <T font="display" size={48} color={colors.accent} style={[sharedStyles.center, { lineHeight: 62 }]} numberOfLines={1} adjustsFontSizeToFit>
            {game.players[finder]}
          </T>
          {w.passToSuffix ? (
            <T size={16} color={colors.textSoft}>
              {w.passToSuffix}
            </T>
          ) : null}
        </View>
        <T size={16} color={colors.textSoft} style={sharedStyles.center}>
          {w.readyNote(game.players[setterIndex(game)], game.seconds)}
        </T>
      </View>
      <Button label={w.ready} icon="play" onPress={() => dispatch({ type: 'go' })} />
    </Screen>
  );
}

function DuelRide({ game, ...common }: DuelProps) {
  const { dispatch } = useTrain();
  if (!game.ride) return null;
  return (
    <Ride
      {...common}
      game={game.ride}
      clock={{
        seconds: game.seconds,
        label: `${game.players[finderIndex(game)]} · ${common.w.roundOf(game.round, game.totalRounds)}`,
        onDone: (used) => dispatch({ type: 'finish', used }),
      }}
    />
  );
}

/* Duel: what was found, the round, the winner ----------------------- */

function ResultPhase({ game, w, onQuit }: DuelProps) {
  const { dispatch } = useTrain();
  const small = useWindowDimensions().height < 740;
  if (!game.ride) return null;
  const { results, trains, score } = game.ride;
  const train = trains[0];
  const finder = game.players[finderIndex(game)];
  const hidden = train.banks.length;
  const found = results.filter((r) => r !== 'skipped').length;
  const all = found === hidden;
  const timeUp = results.length < hidden;

  return (
    <Screen style={{ gap: 12 }}>
      <TopBar label={w.roundOf(game.round, game.totalRounds)} onQuit={onQuit} />
      <ScrollView contentContainerStyle={{ gap: 14, paddingBottom: 8 }} showsVerticalScrollIndicator={false}>
        <View style={[sharedStyles.banner, { backgroundColor: all ? colors.mint : timeUp ? colors.coral : colors.marigold }]}>
          <T font="display" size={28} color={colors.ink} style={[sharedStyles.center, { lineHeight: 38 }]} accessibilityRole="header">
            {all ? w.foundAll(finder) : timeUp ? w.timeUp : finder}
          </T>
          <T font="bodySemi" size={16} color={colors.ink} style={sharedStyles.center}>
            {all ? w.inSeconds(game.used) : w.found(found, hidden)}
          </T>
          <T font="display" size={22} color={colors.ink} style={{ lineHeight: 32 }}>
            {w.points(score)}
          </T>
        </View>
        <View>
          {train.words.map((tiles, i) => {
            const r = results[i - 1];
            const given = i === 0 || i === train.words.length - 1;
            const tone: CarTone = given ? 'given' : r && r !== 'skipped' ? 'solved' : 'skipped';
            return (
              <View key={i}>
                {i > 0 ? <Link phrase={train.joined[i - 1]} height={small ? 18 : 22} /> : null}
                <CarWord word={wordText(tiles)} tone={tone} height={small ? 38 : 46} />
              </View>
            );
          })}
        </View>
      </ScrollView>
      <Button
        label={game.half === 0 ? w.nowSets(finder) : game.round >= game.totalRounds ? w.seeWinner : w.seeRound}
        icon="arrow"
        onPress={() => dispatch({ type: 'next' })}
      />
    </Screen>
  );
}

function RoundPhase({ game, w, onQuit }: DuelProps) {
  const { dispatch } = useTrain();
  return (
    <Screen>
      <TopBar label={w.roundOf(game.round, game.totalRounds)} onQuit={onQuit} />
      <View style={styles.middle}>
        <T font="display" size={34} color={colors.accent} style={[sharedStyles.center, { lineHeight: 46 }]} accessibilityRole="header">
          {w.scoreNow}
        </T>
        <VersusCards names={game.players} winner={duelWinner(game)} lines={(i) => [w.points(game.scores[i]), w.thisRound(game.roundScores[i])]} />
      </View>
      <Button label={w.nextRound} icon="arrow" onPress={() => dispatch({ type: 'next' })} />
    </Screen>
  );
}

function DuelFinal({ game, w, onHome }: DuelProps) {
  const { dispatch } = useTrain();
  const winner = duelWinner(game);
  useEffect(() => {
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
  }, []);
  return (
    <Screen>
      <View style={styles.middle}>
        <T font="bodySemi" size={15} color={colors.textMuted}>
          {w.roundsDone(game.totalRounds)}
        </T>
        <Icon name="crown" size={92} color={colors.gold} strokeWidth={1.5} />
        <T font="display" size={42} color={colors.accent} style={[sharedStyles.center, { lineHeight: 54 }]} accessibilityRole="header">
          {winner == null ? w.tie : w.winner(game.players[winner])}
        </T>
        {game.scores[0] === game.scores[1] ? (
          <T size={16} color={colors.textSoft} style={sharedStyles.center}>
            {winner == null ? w.tieSub : w.byTime}
          </T>
        ) : null}
        <VersusCards names={game.players} winner={winner} lines={(i) => [w.points(game.scores[i]), w.totalTime(game.times[i])]} />
      </View>
      <View style={sharedStyles.row2}>
        <Button label={w.home} variant="ghost" height={56} onPress={onHome} style={{ flex: 1 }} />
        <Button
          label={w.again}
          height={56}
          onPress={() =>
            dispatch({ type: 'startDuel', level: game.level, players: game.players, seconds: game.seconds, rounds: game.totalRounds })
          }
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
  clock: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  clockTrack: { flex: 1, height: 12, borderRadius: 6, backgroundColor: '#E3DEF7', overflow: 'hidden' },
  clockFill: { height: 12, borderRadius: 6, backgroundColor: colors.mint },
  clockText: { minWidth: 52, textAlign: 'right', lineHeight: 26 },
  cards: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 8 },
  card: {
    width: '31.5%',
    height: 52,
    paddingHorizontal: 6,
    borderRadius: radius.sm,
    borderWidth: 1,
    borderBottomWidth: 4,
    borderColor: '#5FB4E8',
    backgroundColor: '#D9F0FF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  setBody: { gap: 10, paddingTop: 4, paddingBottom: 8 },
  setHead: { flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 4 },
  wordRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    height: 54,
    paddingLeft: 16,
    paddingRight: 10,
    borderRadius: 16,
    borderWidth: 2,
    backgroundColor: colors.surface,
  },
  wordShown: { borderColor: colors.accent },
  wordHidden: { borderColor: '#E0A400' },
  wordInput: { flex: 1, minWidth: 0, color: colors.text, fontFamily: fonts.bodySemi, fontSize: 18, paddingVertical: 0 },
  wordTag: { paddingHorizontal: 10, paddingVertical: 2, borderRadius: radius.pill },
});
