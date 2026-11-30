/**
 * Imposter screens for games with computer players: clues are picked on
 * screen and shown as a chat, everyone votes in secret and the votes are
 * counted, and a caught imposter guesses the word from four choices.
 */
import * as Haptics from 'expo-haptics';
import { useEffect, useRef, useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  TextInput,
  View,
  type ScrollViewInstance,
} from 'react-native';

import { Avatar } from '@/components/avatars';
import { TopBar } from '@/components/game';
import { Icon } from '@/components/Icon';
import { Button, Screen, T } from '@/components/ui';
import {
  alreadySaid,
  botClue,
  botGuess,
  botVote,
  clueChoices,
  guessChoices,
  namesTheWord,
  tally,
  topicWord,
} from '@/game/bots';
import { clueText, type Clue } from '@/game/clues';
import { categoryById, currentCluer, humanIndexes, type GameState } from '@/game/engine';
import { useGame } from '@/game/GameContext';
import type { Lang, Strings } from '@/i18n/strings';
import { colors, fonts, radius } from '@/theme';

type PhaseProps = { game: GameState; t: Strings; lang: Lang; onQuit: () => void };


function topicName(game: GameState, lang: Lang) {
  return categoryById(game.round.categoryId)?.name[lang] ?? '';
}

function TopicChip({ game, t, lang }: { game: GameState; t: Strings; lang: Lang }) {
  return (
    <View style={styles.topicChip}>
      <T font="bodyBold" size={14} color={colors.ink}>
        {t.categoryLabel(topicName(game, lang))}
      </T>
    </View>
  );
}

/** The person's own card in small: the secret word, or "you're the imposter". */
function SecretCard({ game, t, lang, player, toggle }: { game: GameState; t: Strings; lang: Lang; player: number; toggle?: boolean }) {
  const [shown, setShown] = useState(true);
  const imposter = game.round.imposters.includes(player);
  return (
    <View style={[styles.secret, imposter && { borderColor: colors.coral, backgroundColor: 'rgba(255,107,107,0.10)' }]}>
      <View style={{ flex: 1 }}>
        <T size={13} color={colors.textMuted}>
          {imposter ? t.youAreImposterShort : t.yourSecretWord}
        </T>
        {shown ? (
          <T font="display" size={24} color={imposter ? colors.coralText : colors.marigold} style={{ lineHeight: 32 }} numberOfLines={1}>
            {imposter ? (game.showHint ? t.categoryLabel(topicName(game, lang)) : '?') : game.round.word[lang]}
          </T>
        ) : (
          <T font="display" size={24} color={colors.textMuted} style={{ lineHeight: 32 }}>
            • • •
          </T>
        )}
      </View>
      {toggle && (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={shown ? t.hideCard : t.showCard}
          onPress={() => setShown((s) => !s)}
          style={styles.roundButton}
        >
          <Icon name={shown ? 'eyeOff' : 'eye'} size={20} color={colors.textSoft} />
        </Pressable>
      )}
    </View>
  );
}

/* ------------------------------------------------------------------ */
/* Clues as a chat                                                     */
/* ------------------------------------------------------------------ */

export function BotCluesPhase({ game, t, lang, onQuit }: PhaseProps) {
  const scroll = useRef<ScrollViewInstance>(null);
  const who = currentCluer(game);
  const humans = humanIndexes(game);
  const solo = humans.length === 1;
  const n = game.players.length;
  const pass = Math.floor(game.clueIndex / n) + 1;

  // Turn t was played by clueOrder[t % n]; it was their (t / n)-th clue.
  const feed = Array.from({ length: game.clueIndex }, (_, turn) => {
    const p = game.round.clueOrder[turn % n];
    return { p, clue: game.round.clues[p][Math.floor(turn / n)] };
  });

  return (
    <Screen>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <TopBar label={t.cluePass(pass, game.round.clueRounds)} onQuit={onQuit} right={<TopicChip game={game} t={t} lang={lang} />} />
        {solo && (
          <View style={{ marginBottom: 10 }}>
            <SecretCard game={game} t={t} lang={lang} player={humans[0]} toggle />
          </View>
        )}

        <ScrollView
          ref={scroll}
          style={{ flex: 1 }}
          contentContainerStyle={{ gap: 10, paddingVertical: 4 }}
          onContentSizeChange={() => scroll.current?.scrollToEnd({ animated: true })}
          showsVerticalScrollIndicator={false}
        >
          {feed.map(({ p, clue }, k) => (
            <View key={k} style={styles.feedRow}>
              <Avatar name={game.players[p]} index={p} bot={game.bot[p]} size={34} />
              <View style={{ flexShrink: 1, gap: 2 }}>
                <T size={13} color={colors.textMuted}>
                  {humans.length === 1 && p === humans[0] ? `${game.players[p]} (${t.you})` : game.players[p]}
                </T>
                <View style={styles.bubble}>
                  <T font="bodyBold" size={17}>
                    {clueText(game.round.categoryId, clue, lang)}
                  </T>
                </View>
              </View>
            </View>
          ))}
          {game.bot[who] && <BotTurn key={game.clueIndex} game={game} who={who} t={t} />}
        </ScrollView>

        {!game.bot[who] && <HumanCluePanel key={game.clueIndex} game={game} who={who} solo={solo} t={t} lang={lang} />}
      </KeyboardAvoidingView>
    </Screen>
  );
}

/** A computer player "thinking", then giving its clue. */
function BotTurn({ game, who, t }: { game: GameState; who: number; t: Strings }) {
  const { dispatch } = useGame();
  useEffect(() => {
    const id = setTimeout(() => dispatch({ type: 'giveClue', clue: botClue(game, who) }), 1000 + Math.random() * 900);
    return () => clearTimeout(id);
    // Once per turn: this component is keyed by the turn.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return (
    <View style={[styles.feedRow, { opacity: 0.75 }]} accessibilityLiveRegion="polite">
      <Avatar name={game.players[who]} index={who} bot size={34} />
      <View style={[styles.bubble, { flexDirection: 'row', gap: 6, alignItems: 'center' }]}>
        <T size={15} color={colors.textMuted}>
          {t.thinking(game.players[who])}
        </T>
      </View>
    </View>
  );
}

function HumanCluePanel({ game, who, solo, t, lang }: { game: GameState; who: number; solo: boolean; t: Strings; lang: Lang }) {
  const { dispatch } = useGame();
  const [handedOver, setHandedOver] = useState(solo);
  const [choices] = useState<Clue[]>(() => clueChoices(game, who));
  const [picked, setPicked] = useState<number | null>(null);
  const [writing, setWriting] = useState(false);
  const [typed, setTyped] = useState('');
  const [error, setError] = useState<string | null>(null);
  const name = game.players[who];
  const imposter = game.round.imposters.includes(who);

  if (!handedOver) {
    return (
      <View style={styles.panel}>
        <T font="display" size={26} color={colors.marigold} style={{ lineHeight: 34 }}>
          {t.giveTo(name)}
        </T>
        <T size={14} color={colors.textMuted}>
          {t.lookAway}
        </T>
        <Button label={t.itsMe(name)} icon="eye" variant="outline" height={52} onPress={() => setHandedOver(true)} />
      </View>
    );
  }

  const label = writing
    ? typed.trim()
      ? t.giveClue(typed.trim())
      : t.pickClue
    : picked == null
      ? t.pickClue
      : t.giveClue(clueText(game.round.categoryId, choices[picked], lang));

  function give() {
    if (writing) {
      const text = typed.trim().replace(/\s+/g, ' ');
      if (!text) return;
      if (!imposter && namesTheWord(game.round.word, text)) return setError(t.noNamingWord);
      if (alreadySaid(game, text)) return setError(t.alreadySaid);
      dispatch({ type: 'giveClue', clue: { kind: 'typed', text } });
    } else if (picked != null) {
      dispatch({ type: 'giveClue', clue: choices[picked] });
    }
    Haptics.selectionAsync().catch(() => {});
  }

  return (
    <View style={styles.panel}>
      {!solo && <SecretCard game={game} t={t} lang={lang} player={who} />}
      <View>
        <T font="displayBold" size={21}>
          {t.yourTurn(name)}
        </T>
        <T size={14} color={colors.textSoft}>
          {imposter ? t.pickClueImposter : t.pickClueFor(game.round.word[lang])}
        </T>
      </View>

      {writing ? (
        <TextInput
          value={typed}
          onChangeText={(v) => {
            setTyped(v);
            setError(null);
          }}
          onSubmitEditing={give}
          autoFocus
          placeholder={t.typePlaceholder}
          placeholderTextColor={colors.textMuted}
          accessibilityLabel={t.writeOwn}
          maxLength={30}
          returnKeyType="done"
          style={styles.input}
        />
      ) : (
        <View style={styles.choiceGrid} accessibilityRole="radiogroup" accessibilityLabel={t.clueOptions}>
          {choices.map((c, i) => {
            const on = picked === i;
            return (
              <Pressable
                key={i}
                accessibilityRole="radio"
                accessibilityState={{ checked: on }}
                onPress={() => {
                  setPicked(i);
                  Haptics.selectionAsync().catch(() => {});
                }}
                style={[styles.choice, on && styles.choiceOn]}
              >
                <T font={on ? 'bodyBold' : 'bodySemi'} size={16} color={on ? colors.ink : colors.text} style={{ textAlign: 'center' }}>
                  {clueText(game.round.categoryId, c, lang)}
                </T>
              </Pressable>
            );
          })}
        </View>
      )}

      <Pressable
        accessibilityRole="button"
        onPress={() => {
          setWriting((w) => !w);
          setError(null);
        }}
        style={styles.writeOwn}
      >
        <Icon name={writing ? 'back' : 'pencil'} size={18} color={colors.textSoft} />
        <T font="bodySemi" size={15} color={colors.textSoft}>
          {writing ? t.clueOptions : t.writeOwn}
        </T>
      </Pressable>

      {error ? (
        <T font="bodySemi" size={14} color={colors.coralText} accessibilityLiveRegion="polite">
          {error}
        </T>
      ) : !imposter ? (
        <T size={13} color={colors.textMuted}>
          {t.obviousTip}
        </T>
      ) : null}

      <Button label={label} icon="arrow" height={54} disabled={writing ? !typed.trim() : picked == null} onPress={give} />
    </View>
  );
}

/* ------------------------------------------------------------------ */
/* Secret votes, then the count                                        */
/* ------------------------------------------------------------------ */

type Result = { votes: number[]; counts: number[]; accused: number; tie: boolean };

export function BotVotePhase({ game, t, lang, onQuit }: PhaseProps) {
  const { dispatch } = useGame();
  const humans = humanIndexes(game);
  const solo = humans.length === 1;
  const [turn, setTurn] = useState(0);
  const [handedOver, setHandedOver] = useState(solo);
  const [humanVotes, setHumanVotes] = useState<Record<number, number>>({});
  const [picked, setPicked] = useState<number | null>(null);
  const [result, setResult] = useState<Result | null>(null);

  const voter = humans[turn];

  function cast() {
    if (picked == null) return;
    Haptics.selectionAsync().catch(() => {});
    const nextVotes = { ...humanVotes, [voter]: picked };
    setHumanVotes(nextVotes);
    setPicked(null);
    if (turn + 1 < humans.length) {
      setTurn(turn + 1);
      setHandedOver(false);
      return;
    }
    const votes = game.players.map((_, i) => (game.bot[i] ? botVote(game, i) : nextVotes[i]));
    const tieBreak = solo ? nextVotes[humans[0]] : null;
    const { counts, accused } = tally(votes, game.players.length, tieBreak);
    const top = Math.max(...counts);
    setResult({ votes, counts, accused, tie: counts.filter((c) => c === top).length > 1 });
  }

  const clueLine = (p: number) =>
    t.clueLine(game.round.clues[p].map((c) => clueText(game.round.categoryId, c, lang)).join(' · '));

  if (!result && !handedOver) {
    return (
      <Screen>
        <TopBar label="" onQuit={onQuit} />
        <View style={styles.handover}>
          <Icon name="eyeOff" size={56} color={colors.textMuted} strokeWidth={1.6} />
          <T font="display" size={36} color={colors.marigold} style={{ lineHeight: 46, textAlign: 'center' }}>
            {t.giveTo(game.players[voter])}
          </T>
          <T size={16} color={colors.textSoft}>
            {t.lookAway}
          </T>
        </View>
        <Button label={t.itsMe(game.players[voter])} icon="eye" variant="outline" onPress={() => setHandedOver(true)} />
      </Screen>
    );
  }

  const rows = game.players.map((_, i) => i).filter((i) => result || i !== voter);

  return (
    <Screen>
      <TopBar label={result || solo ? '' : t.voteAs(game.players[voter])} onQuit={onQuit} />
      <View style={{ alignItems: 'center', marginBottom: 12 }}>
        <T font="display" size={40} color={colors.coral} style={{ lineHeight: 50 }} accessibilityRole="header">
          {t.whoIs}
        </T>
        <T size={15} color={colors.textSoft} style={{ textAlign: 'center' }}>
          {t.voteSubBots}
        </T>
      </View>

      <ScrollView contentContainerStyle={{ gap: 8, paddingBottom: 8 }} accessibilityRole={result ? undefined : 'radiogroup'}>
        {rows.map((i) => {
          const on = result ? result.accused === i : picked === i;
          const voters = result ? result.votes.flatMap((v, j) => (v === i ? [game.players[j]] : [])) : [];
          const self = solo && i === humans[0];
          return (
            <Pressable
              key={i}
              accessibilityRole={result ? undefined : 'radio'}
              accessibilityState={result ? undefined : { checked: on }}
              accessibilityLabel={game.players[i]}
              disabled={!!result}
              onPress={() => {
                setPicked(i);
                Haptics.selectionAsync().catch(() => {});
              }}
              style={[styles.voteRow, self && styles.voteRowSelf, on && styles.voteRowOn]}
            >
              <Avatar name={game.players[i]} index={i} bot={game.bot[i]} size={40} />
              <View style={{ flex: 1 }}>
                <T font={on ? 'bodyBold' : 'bodySemi'} size={17} numberOfLines={1}>
                  {self ? `${game.players[i]} (${t.you})` : game.players[i]}
                </T>
                <T size={14} color={on ? '#FFB3B3' : colors.textMuted} numberOfLines={2}>
                  {clueLine(i)}
                </T>
              </View>
              {result && (
                <View style={{ alignItems: 'flex-end', maxWidth: 120 }}>
                  <T font="bodyBold" size={14} color={on ? colors.coralText : colors.text}>
                    {t.votes(result.counts[i])}
                  </T>
                  {voters.length > 0 && (
                    <T size={12} color={colors.textMuted} numberOfLines={2} style={{ textAlign: 'right' }}>
                      {t.votedBy(voters.join(', '))}
                    </T>
                  )}
                </View>
              )}
            </Pressable>
          );
        })}
      </ScrollView>

      {result ? (
        <>
          <View style={styles.infoNote}>
            <Icon name="robot" size={20} color="#9DB4FF" />
            <T size={14} color={colors.textSoft} style={{ flex: 1, lineHeight: 20 }}>
              {result.tie ? t.tieVotes(game.players[result.accused]) : t.votesIn(game.players[result.accused])}
            </T>
          </View>
          <Button
            label={t.expose(game.players[result.accused])}
            variant="danger"
            onPress={() => {
              Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
              dispatch({ type: 'vote', index: result.accused });
            }}
          />
        </>
      ) : (
        <Button
          label={picked == null ? t.pickSomeone : t.castVote(game.players[picked])}
          variant="danger"
          disabled={picked == null}
          onPress={cast}
          style={{ marginTop: 8 }}
        />
      )}
    </Screen>
  );
}

/* ------------------------------------------------------------------ */
/* Last chance                                                         */
/* ------------------------------------------------------------------ */

/** The caught imposter guesses: a computer works it out, a person picks one of four words. */
export function BotLastChance({ game, t, lang }: { game: GameState; t: Strings; lang: Lang }) {
  const caught = game.votedIndex ?? 0;
  return game.bot[caught] ? (
    <ComputerGuess game={game} t={t} lang={lang} who={caught} />
  ) : (
    <PersonGuess game={game} t={t} lang={lang} who={caught} />
  );
}

function ComputerGuess({ game, t, lang, who }: { game: GameState; t: Strings; lang: Lang; who: number }) {
  const { dispatch } = useGame();
  const [guess] = useState(() => botGuess(game, who));
  const [shown, setShown] = useState(false);
  const right = guess === game.round.word.bn;

  useEffect(() => {
    const id = setTimeout(() => setShown(true), 1600);
    return () => clearTimeout(id);
  }, []);

  return (
    <View style={styles.guessPanel}>
      <T font="displayBold" size={20} color={colors.marigold}>
        {t.lastChance}
      </T>
      <View style={[styles.feedRow, { alignItems: 'center' }]}>
        <Avatar name={game.players[who]} index={who} bot size={40} />
        <T size={16} color={colors.textSoft} style={{ flex: 1 }} accessibilityLiveRegion="polite">
          {shown ? t.botGuessed(game.players[who], topicWord(game.round.categoryId, guess)[lang]) : t.botGuessing(game.players[who])}
        </T>
      </View>
      {shown && (
        <>
          <View style={[styles.verdict, { backgroundColor: right ? colors.coral : colors.mint }]}>
            <T font="display" size={26} color={colors.ink} style={{ lineHeight: 34 }}>
              {right ? t.right : t.wrong}
            </T>
          </View>
          <Button label={t.seeResult} icon="arrow" height={52} onPress={() => dispatch({ type: 'lastChance', guessedRight: right })} />
        </>
      )}
    </View>
  );
}

function PersonGuess({ game, t, lang, who }: { game: GameState; t: Strings; lang: Lang; who: number }) {
  const { dispatch } = useGame();
  const [options] = useState(() => guessChoices(game, who));
  const [picked, setPicked] = useState<string | null>(null);
  const solo = humanIndexes(game).length === 1;
  const heard = game.round.clues.flatMap((list, p) => (p === who ? [] : list));
  const unique = [...new Set(heard.map((c) => clueText(game.round.categoryId, c, lang)))];

  return (
    <View style={styles.guessPanel}>
      <T font="displayBold" size={20} color={colors.marigold}>
        {t.lastChance}
      </T>
      <T size={15} color={colors.textSoft}>
        {solo ? t.youCaught : t.theyGuess(game.players[who])}
      </T>

      <View style={{ gap: 6 }}>
        <T size={13} color={colors.textMuted}>
          {t.heardClues}
        </T>
        <View style={styles.cluePills}>
          {unique.map((c) => (
            <View key={c} style={styles.cluePill}>
              <T font="bodySemi" size={14}>
                {c}
              </T>
            </View>
          ))}
        </View>
      </View>

      <T font="bodySemi" size={15} color={colors.textMuted} accessibilityRole="header">
        {t.whatWasWord}
      </T>
      <View style={styles.choiceGrid} accessibilityRole="radiogroup" accessibilityLabel={t.whatWasWord}>
        {options.map((w) => {
          const on = picked === w;
          return (
            <Pressable
              key={w}
              accessibilityRole="radio"
              accessibilityState={{ checked: on }}
              onPress={() => {
                setPicked(w);
                Haptics.selectionAsync().catch(() => {});
              }}
              style={[styles.guessChoice, on && styles.choiceOn]}
            >
              <T font="displayBold" size={19} color={on ? colors.ink : colors.text} style={{ textAlign: 'center' }} numberOfLines={2}>
                {topicWord(game.round.categoryId, w)[lang]}
              </T>
            </Pressable>
          );
        })}
      </View>
      <Button
        label={picked ? t.thatsIt(topicWord(game.round.categoryId, picked)[lang]) : t.pickAWord}
        disabled={!picked}
        height={52}
        onPress={() => {
          if (!picked) return;
          dispatch({ type: 'lastChance', guessedRight: picked === game.round.word.bn });
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  topicChip: { backgroundColor: colors.marigold, paddingHorizontal: 12, paddingVertical: 2, borderRadius: radius.pill },
  secret: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 8,
    paddingHorizontal: 14,
    borderRadius: 16,
    backgroundColor: colors.surfaceRaised,
    borderWidth: 1,
    borderColor: colors.lineStrong,
  },
  roundButton: {
    width: 44,
    height: 44,
    borderRadius: radius.pill,
    backgroundColor: colors.surfaceMuted,
    alignItems: 'center',
    justifyContent: 'center',
  },
  feedRow: { flexDirection: 'row', alignItems: 'flex-end', gap: 10 },
  bubble: {
    alignSelf: 'flex-start',
    paddingVertical: 6,
    paddingHorizontal: 14,
    borderRadius: 16,
    borderTopLeftRadius: 4,
    backgroundColor: colors.surfaceRaised,
    borderWidth: 1,
    borderColor: colors.lineStrong,
  },
  panel: {
    gap: 10,
    marginTop: 10,
    padding: 14,
    borderRadius: radius.lg,
    borderWidth: 2,
    borderColor: colors.marigold,
    backgroundColor: 'rgba(255,182,39,0.10)',
  },
  choiceGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  choice: {
    width: '48%',
    flexGrow: 1,
    minHeight: 46,
    paddingHorizontal: 8,
    borderRadius: radius.sm,
    borderWidth: 1,
    borderColor: colors.lineStrong,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  choiceOn: { backgroundColor: colors.marigold, borderColor: colors.marigold },
  writeOwn: {
    height: 44,
    borderRadius: radius.sm,
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: colors.lineStrong,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  input: {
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
  handover: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 10 },
  voteRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    minHeight: 64,
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: colors.lineStrong,
    backgroundColor: colors.surface,
  },
  voteRowSelf: { borderStyle: 'dashed', backgroundColor: 'transparent' },
  voteRowOn: { borderWidth: 3, borderStyle: 'solid', borderColor: colors.coral, backgroundColor: 'rgba(255,107,107,0.14)' },
  infoNote: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 12,
    marginVertical: 10,
    borderRadius: radius.sm,
    backgroundColor: 'rgba(124,156,255,0.10)',
    borderWidth: 1,
    borderColor: 'rgba(124,156,255,0.35)',
  },
  guessPanel: {
    borderRadius: radius.lg,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.line,
    padding: 16,
    gap: 12,
  },
  verdict: { borderRadius: radius.sm, alignItems: 'center', paddingVertical: 6 },
  cluePills: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  cluePill: { paddingHorizontal: 12, paddingVertical: 3, borderRadius: radius.pill, backgroundColor: colors.surfaceMuted },
  guessChoice: {
    width: '48%',
    flexGrow: 1,
    minHeight: 64,
    paddingHorizontal: 8,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: colors.lineStrong,
    backgroundColor: colors.surfaceRaised,
    alignItems: 'center',
    justifyContent: 'center',
  },
});

