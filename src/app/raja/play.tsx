import * as Haptics from 'expo-haptics';
import { useKeepAwake } from 'expo-keep-awake';
import { useRouter } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';

import { Avatar } from '@/components/avatars';
import { CardChip, FootNote, HoldButton, RevealCard, sharedStyles, TopBar, useQuitGuard } from '@/components/game';
import { Icon } from '@/components/Icon';
import { RoleBadge, ROLE_STYLE } from '@/components/roles';
import { Button, Screen, T } from '@/components/ui';
import { useGame } from '@/game/GameContext';
import { botCatch, botLine, SAY_OPTIONS, type Line } from '@/game/raja/bots';
import { ranking, roleIndex, suspects, type RajaState, type Role } from '@/game/raja/engine';
import { useRaja } from '@/game/raja/RajaContext';
import { num, type Lang } from '@/i18n/strings';
import type { RajaStrings } from '@/i18n/raja';
import { colors, radius } from '@/theme';

type PhaseProps = { game: RajaState; r: RajaStrings; lang: Lang; onQuit: () => void };

export default function RajaPlay() {
  useKeepAwake();
  const router = useRouter();
  const { lang } = useGame();
  const { game, r, end } = useRaja();
  const { quit, goHome } = useQuitGuard(end);

  const hadGameOnMount = useRef(!!game);
  useEffect(() => {
    if (!hadGameOnMount.current) router.replace('/raja/setup');
  }, [router]);

  if (!game) return null;
  const common = { game, r, lang, onQuit: quit };

  switch (game.phase) {
    case 'deal':
      return <DealPhase key={`deal-${game.round.number}-${game.revealIndex}`} {...common} />;
    case 'showdown':
      return game.bot[roleIndex(game.round, game.catcher)] ? (
        <BotCatcherShowdown key={`show-${game.round.number}`} {...common} />
      ) : (
        <ShowdownPhase key={`show-${game.round.number}`} {...common} />
      );
    case 'result':
      return <ResultPhase key={`result-${game.round.number}`} {...common} />;
    case 'final':
      return <FinalPhase {...common} onHome={goHome} />;
  }
}

/* Deal: each player secretly reads their slip ----------------------- */

function DealPhase({ game, r, lang, onQuit }: PhaseProps) {
  const { t } = useGame();
  const { dispatch } = useRaja();
  const [holding, setHolding] = useState(false);
  const [seen, setSeen] = useState(false);

  const index = game.revealIndex;
  const name = game.players[index];
  const role = game.round.roles[index];
  const style = ROLE_STYLE[role];
  const humans = game.bot.flatMap((b, i) => (b ? [] : [i]));
  const pos = humans.indexOf(index);
  const isLast = pos === humans.length - 1;
  const solo = humans.length === 1;
  const tip =
    role === 'raja' ? r.tipRaja : role === 'chor' ? r.tipChor(game.catcher) : role === game.catcher ? r.tipCatcher : r.tipSafe;

  return (
    <Screen>
      <TopBar
        label={solo ? r.roundOf(game.round.number, game.totalRounds) : `${r.roundOf(game.round.number, game.totalRounds)} · ${r.slipOf(pos + 1, humans.length)}`}
        onQuit={onQuit}
      />
      {!solo && (
        <View style={styles.dots}>
          {humans.map((p, k) => (
            <View
              key={p}
              style={[styles.dot, { backgroundColor: k < pos ? colors.mint : k === pos ? colors.marigold : colors.line }]}
            />
          ))}
        </View>
      )}

      <View style={styles.top}>
        {holding ? (
          <RevealCard color={style.color} tilt={-2}>
            <T font="bodyBold" size={13} color={colors.ink} style={{ position: 'absolute', top: 18, left: 22, opacity: 0.7 }}>
              {r.slip}
            </T>
            <Icon name={style.icon} size={84} color={colors.ink} strokeWidth={1.6} />
            <T font="display" size={58} color={colors.ink} style={{ lineHeight: 70 }}>
              {r.role[role]}
            </T>
            <CardChip>{r.pointsLabel(game.points[role])}</CardChip>
            <T font="bodyMedium" size={15} color={colors.ink} style={sharedStyles.center}>
              {tip}
            </T>
          </RevealCard>
        ) : solo ? (
          <View style={{ alignItems: 'center', gap: 4 }}>
            <T font="display" size={52} color={colors.marigold} style={[sharedStyles.center, { lineHeight: 64 }]}>
              {r.soloSlip}
            </T>
            <T size={16} color={colors.textSoft} style={sharedStyles.center}>
              {r.soloSlipSub}
            </T>
          </View>
        ) : (
          <View style={{ alignItems: 'center' }}>
            <T size={18} color={colors.textMuted}>
              {t.passTo}
            </T>
            <T font="display" size={60} color={colors.marigold} style={[sharedStyles.center, { lineHeight: 74 }]} numberOfLines={1} adjustsFontSizeToFit>
              {name}
            </T>
            <T size={16} color={colors.textSoft} style={sharedStyles.center}>
              {t.passToSuffix}
            </T>
          </View>
        )}
      </View>

      <View style={{ alignItems: 'center', gap: 16 }}>
        <HoldButton
          label={t.hold}
          sub={r.toRead}
          holding={holding}
          onPressIn={() => {
            setHolding(true);
            setSeen(true);
          }}
          onPressOut={() => setHolding(false)}
        />
        {seen && !holding ? (
          <Button
            label={isLast ? r.seenStart : r.seenPass}
            icon="arrow"
            variant="outline"
            onPress={() => dispatch({ type: 'nextReveal' })}
            style={{ alignSelf: 'stretch' }}
          />
        ) : (
          <FootNote text={r.releaseHides} />
        )}
      </View>
    </Screen>
  );
}

/* Showdown: Raja and the catcher are revealed, the catcher picks ---- */

function ShowdownPhase({ game, r, onQuit }: PhaseProps) {
  const { dispatch } = useRaja();
  const [picked, setPicked] = useState<number | null>(null);

  const rajaIdx = roleIndex(game.round, 'raja');
  const catcherIdx = roleIndex(game.round, game.catcher);
  const other = game.catcher === 'police' ? 'mantri' : 'police';
  const catcherName = game.players[catcherIdx];
  const options = suspects(game.round, game.catcher);
  const [lines] = useState<Record<number, Line>>(() =>
    Object.fromEntries(options.filter((i) => game.bot[i]).map((i) => [i, botLine(game, i)])),
  );
  const anyBotSuspect = options.some((i) => game.bot[i]);

  return (
    <Screen>
      <TopBar label={r.roundOf(game.round.number, game.totalRounds)} onQuit={onQuit} />
      <ScrollView contentContainerStyle={{ gap: 20, paddingBottom: 12 }} showsVerticalScrollIndicator={false}>
        <View style={styles.revealedRow}>
          {[
            { idx: rajaIdx, role: 'raja' as const },
            { idx: catcherIdx, role: game.catcher },
          ].map(({ idx, role }) => (
            <View
              key={role}
              style={[styles.revealed, { borderColor: ROLE_STYLE[role].color, backgroundColor: `${ROLE_STYLE[role].color}1F` }]}
            >
              <RoleBadge role={role} size={40} />
              <View style={{ flex: 1 }}>
                <T size={13} color={ROLE_STYLE[role].text}>
                  {r.role[role]}
                </T>
                <T font="bodyBold" size={17} numberOfLines={1}>
                  {game.players[idx]}
                </T>
              </View>
            </View>
          ))}
        </View>

        <View style={{ alignItems: 'center', gap: 2, paddingTop: 4 }}>
          <T size={16} color={colors.textSoft}>
            {r.order}
          </T>
          <T
            font="display"
            size={40}
            color={ROLE_STYLE[game.catcher].color}
            style={[sharedStyles.center, { lineHeight: 50 }]}
            accessibilityRole="header"
          >
            {r.ask(catcherName)}
          </T>
          <T size={15} color={colors.textMuted} style={sharedStyles.center}>
            {anyBotSuspect ? r.listen : r.hintTwo(other)}
          </T>
        </View>

        <View style={styles.suspects} accessibilityRole="radiogroup" accessibilityLabel={r.pickLabel}>
          {options.map((i) => {
            const on = picked === i;
            return (
              <Pressable
                key={i}
                accessibilityRole="radio"
                accessibilityState={{ checked: on }}
                accessibilityLabel={game.players[i]}
                onPress={() => {
                  setPicked(i);
                  Haptics.selectionAsync().catch(() => {});
                }}
                style={[styles.suspect, on && styles.suspectOn]}
              >
                {on && (
                  <View style={styles.check}>
                    <Icon name="check" size={15} color={colors.ink} strokeWidth={3.2} />
                  </View>
                )}
                {lines[i] && (
                  <View style={styles.speech}>
                    <T font="bodySemi" size={14} style={{ lineHeight: 20 }}>
                      {lineText(r, lines[i], other, game.players[options.find((x) => x !== i)!])}
                    </T>
                  </View>
                )}
                {game.bot[i] ? (
                  <Avatar name={game.players[i]} index={i} bot size={64} />
                ) : (
                  <View style={[styles.hiddenSlip, on && { borderColor: colors.coral }]}>
                    <T font="display" size={46} color={on ? colors.coralText : colors.textMuted} style={{ lineHeight: 56 }}>
                      ?
                    </T>
                  </View>
                )}
                <T font={on ? 'bodyBold' : 'bodySemi'} size={19} numberOfLines={1}>
                  {game.players[i]}
                </T>
              </Pressable>
            );
          })}
        </View>

        {anyBotSuspect && game.botLevel === 'easy' && (
          <T size={14} color="#B9C9FF" style={sharedStyles.center}>
            {r.easyTell}
          </T>
        )}
        <T size={14} color={colors.textMuted} style={sharedStyles.center}>
          {r.warning(catcherName, game.points[game.catcher])}
        </T>
      </ScrollView>

      <Button
        label={picked == null ? r.pickOne : r.catchBtn(game.players[picked])}
        variant="danger"
        disabled={picked == null}
        onPress={() => {
          if (picked == null) return;
          const right = game.round.roles[picked] === 'chor';
          Haptics.notificationAsync(
            right ? Haptics.NotificationFeedbackType.Success : Haptics.NotificationFeedbackType.Error,
          ).catch(() => {});
          dispatch({ type: 'accuse', index: picked });
        }}
      />
    </Screen>
  );
}

/** What a suspect's line reads as. */
function lineText(r: RajaStrings, line: Line, innocentRole: Role, otherName: string) {
  if (line === 'confident') return r.lineConfident(innocentRole);
  if (line === 'nervous') return r.lineNervous(innocentRole);
  if (line === 'blame') return r.lineBlame(otherName);
  return r.lineSilent;
}

/* Showdown with a computer catcher: suspects speak, then it decides --- */

function BotCatcherShowdown({ game, r, onQuit }: PhaseProps) {
  const { dispatch } = useRaja();
  const catcherIdx = roleIndex(game.round, game.catcher);
  const catcherName = game.players[catcherIdx];
  const rajaIdx = roleIndex(game.round, 'raja');
  const [a, b] = suspects(game.round, game.catcher);
  const innocent: Role = game.catcher === 'police' ? 'mantri' : 'police';
  const people = game.bot.filter((x) => !x).length;
  const speakers = [a, b].filter((i) => !game.bot[i]);

  const [lines, setLines] = useState<Record<number, Line>>(() =>
    Object.fromEntries([a, b].filter((i) => game.bot[i]).map((i) => [i, botLine(game, i)])),
  );
  const [turn, setTurn] = useState(0);
  const [picked, setPicked] = useState<Line | null>(null);
  const choosing = turn < speakers.length;
  const me = speakers[turn];
  const otherOf = (i: number) => (i === a ? b : a);

  useEffect(() => {
    if (choosing) return;
    const id = setTimeout(() => {
      const accused = botCatch(game, lines);
      const right = game.round.roles[accused] === 'chor';
      Haptics.notificationAsync(right ? Haptics.NotificationFeedbackType.Success : Haptics.NotificationFeedbackType.Error).catch(
        () => {},
      );
      dispatch({ type: 'accuse', index: accused });
    }, 2200);
    return () => clearTimeout(id);
  }, [choosing, game, lines, dispatch]);

  const myRole = me != null ? game.round.roles[me] : null;
  const humanIsRaja = people === 1 && !game.bot[rajaIdx];

  return (
    <Screen>
      <TopBar label={r.roundOf(game.round.number, game.totalRounds)} onQuit={onQuit} />
      <ScrollView contentContainerStyle={{ gap: 14, paddingBottom: 12 }} showsVerticalScrollIndicator={false}>
        <View style={styles.revealedRow}>
          {[
            { idx: rajaIdx, role: 'raja' as const },
            { idx: catcherIdx, role: game.catcher },
          ].map(({ idx, role }) => (
            <View
              key={role}
              style={[styles.revealed, { borderColor: ROLE_STYLE[role].color, backgroundColor: `${ROLE_STYLE[role].color}1F` }]}
            >
              <RoleBadge role={role} size={40} />
              <View style={{ flex: 1 }}>
                <T size={13} color={ROLE_STYLE[role].text}>
                  {r.role[role]}
                </T>
                <T font="bodyBold" size={16} numberOfLines={1}>
                  {game.players[idx]}
                </T>
              </View>
            </View>
          ))}
        </View>

        <View style={styles.thinker}>
          <Avatar name={catcherName} index={catcherIdx} bot size={56} />
          <View style={{ flex: 1, gap: 6 }}>
            <T size={14} color={ROLE_STYLE[game.catcher].text} accessibilityLiveRegion="polite">
              {r.deciding(catcherName)}
            </T>
            <View style={styles.speechInline}>
              <T font="bodySemi" size={15}>
                {r.pondering(game.players[a], game.players[b])}
              </T>
            </View>
          </View>
        </View>

        {[a, b].map((i) => (
          <View key={i} style={styles.suspectLine}>
            <Avatar name={game.players[i]} index={i} bot={game.bot[i]} size={40} />
            <View style={{ flex: 1, gap: 4 }}>
              <T size={13} color={colors.textMuted}>
                {game.players[i]}
              </T>
              <View style={styles.speechInline}>
                <T font="bodySemi" size={15} color={lines[i] ? colors.text : colors.textMuted}>
                  {lines[i] ? lineText(r, lines[i], innocent, game.players[otherOf(i)]) : '…'}
                </T>
              </View>
            </View>
          </View>
        ))}

        {choosing && me != null ? (
          <View style={{ gap: 10 }}>
            {people === 1 && myRole ? (
              <View style={[styles.mySlip, myRole === 'chor' && { borderColor: colors.coral, backgroundColor: 'rgba(255,107,107,0.12)' }]}>
                <T font="displayBold" size={20} color={myRole === 'chor' ? colors.coralText : ROLE_STYLE[myRole].text}>
                  {r.yourSlipIs(myRole)}
                </T>
                <T size={14} color={colors.textSoft}>
                  {myRole === 'chor' ? r.stakeChor(catcherName, game.points[game.catcher]) : r.stakeSafe}
                </T>
              </View>
            ) : null}
            <T font="bodySemi" size={15} color={colors.textMuted} accessibilityRole="header">
              {people === 1 ? r.whatToSay(catcherName) : r.sayAs(game.players[me])}
            </T>
            <View style={{ gap: 8 }} accessibilityRole="radiogroup">
              {SAY_OPTIONS.map((line) => {
                const on = picked === line;
                return (
                  <Pressable
                    key={line}
                    accessibilityRole="radio"
                    accessibilityState={{ checked: on }}
                    onPress={() => {
                      setPicked(line);
                      Haptics.selectionAsync().catch(() => {});
                    }}
                    style={[styles.sayOption, on && styles.sayOptionOn]}
                  >
                    <T font={on ? 'bodyBold' : 'bodySemi'} size={16}>
                      {line === 'silent' ? r.saySilent : lineText(r, line, innocent, game.players[otherOf(me)])}
                    </T>
                  </Pressable>
                );
              })}
            </View>
          </View>
        ) : humanIsRaja ? (
          <FootNote icon="eye" text={r.watchRaja} />
        ) : null}
      </ScrollView>

      {choosing && me != null && (
        <Button
          label={r.sayIt}
          icon="arrow"
          disabled={picked == null}
          onPress={() => {
            if (picked == null) return;
            setLines({ ...lines, [me]: picked });
            setPicked(null);
            setTurn(turn + 1);
          }}
        />
      )}
    </Screen>
  );
}

/* Round result + running totals ------------------------------------ */

function ResultPhase({ game, r, lang, onQuit }: PhaseProps) {
  const { dispatch } = useRaja();
  const { roles, accused, gained } = game.round;
  const chorIdx = roleIndex(game.round, 'chor');
  const catcherIdx = roleIndex(game.round, game.catcher);
  const right = accused === chorIdx;
  const isLast = game.round.number >= game.totalRounds;
  const order = (['raja', 'mantri', 'police', 'chor'] as const).map((role) => roles.indexOf(role));

  return (
    <Screen>
      <TopBar label={r.roundOf(game.round.number, game.totalRounds)} onQuit={onQuit} />
      <ScrollView contentContainerStyle={{ gap: 16, paddingBottom: 12 }} showsVerticalScrollIndicator={false}>
        <View style={[sharedStyles.banner, { backgroundColor: right ? colors.mint : colors.coral }]}>
          <T font="display" size={34} color={colors.ink} style={{ lineHeight: 44 }} accessibilityRole="header">
            {right ? r.caught : r.missed}
          </T>
          <T font="bodySemi" size={16} color={colors.ink} style={sharedStyles.center}>
            {right ? r.caughtSub(game.players[catcherIdx], game.players[chorIdx]) : r.missedSub(game.players[chorIdx])}
          </T>
        </View>

        <View style={{ gap: 8 }}>
          <T font="bodySemi" size={15} color={colors.textMuted} accessibilityRole="header">
            {r.thisRound}
          </T>
          <View style={sharedStyles.list}>
            {order.map((p, k) => {
              const role = roles[p];
              const note =
                p === catcherIdx ? (right ? r.noteRight : r.noteWrong) : role === 'chor' ? (right ? r.noteCaught : r.noteEscaped) : null;
              return (
                <View key={p} style={[sharedStyles.listRow, { minHeight: 54 }, k < 3 && sharedStyles.divider]}>
                  <RoleBadge role={role} size={32} />
                  <View style={{ flex: 1 }}>
                    <T font="bodySemi" size={16}>
                      {game.players[p]}
                    </T>
                    <T size={13} color={colors.textMuted}>
                      {note ? `${r.role[role]} · ${note}` : r.role[role]}
                    </T>
                  </View>
                  <T font="displayBold" size={20} color={ROLE_STYLE[role].text}>
                    +{num(gained?.[p] ?? 0, lang)}
                  </T>
                </View>
              );
            })}
          </View>
        </View>

        <View style={{ gap: 8 }}>
          <T font="bodySemi" size={15} color={colors.textMuted} accessibilityRole="header">
            {r.totalAfter(game.round.number)}
          </T>
          <Scoreboard game={game} lang={lang} />
        </View>
      </ScrollView>

      <Button label={isLast ? r.seeWinner : r.nextRound} icon="arrow" onPress={() => dispatch({ type: 'next' })} />
    </Screen>
  );
}

function Scoreboard({ game, lang }: { game: RajaState; lang: Lang }) {
  const rows = ranking(game.players, game.scores);
  return (
    <View style={sharedStyles.list}>
      {rows.map((row, k) => (
        <View key={row.name} style={[sharedStyles.listRow, k < rows.length - 1 && sharedStyles.divider]}>
          <T font="bodyBold" size={15} color={k === 0 ? colors.marigold : colors.textMuted} style={{ width: 20 }}>
            {num(k + 1, lang)}
          </T>
          <T font={k === 0 ? 'bodySemi' : 'body'} size={16} style={{ flex: 1 }}>
            {row.name}
          </T>
          <T font="display" size={19} color={k === 0 ? colors.marigold : colors.text}>
            {num(row.score, lang)}
          </T>
        </View>
      ))}
    </View>
  );
}

/* Final: podium ------------------------------------------------------ */

function FinalPhase({ game, r, lang, onHome }: PhaseProps & { onHome: () => void }) {
  const { dispatch, settings } = useRaja();
  const rows = ranking(game.players, game.scores);
  const top = rows[0];
  const tied = rows.filter((x) => x.score === top.score);
  const podium = [rows[1], rows[0], rows[2]];
  const heights = [120, 170, 90];

  useEffect(() => {
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
  }, []);

  return (
    <Screen style={{ alignItems: 'center', gap: 10, paddingTop: 28 }}>
      <T font="bodySemi" size={15} color={colors.textMuted}>
        {r.roundsDone(game.totalRounds)}
      </T>
      <Icon name="crown" size={92} color={colors.marigold} strokeWidth={1.5} />
      <T font="display" size={44} color={colors.marigold} style={[sharedStyles.center, { lineHeight: 56 }]} accessibilityRole="header">
        {tied.length > 1 ? r.tie : r.winner(top.name)}
      </T>
      <T size={17} color={colors.textSoft} style={sharedStyles.center}>
        {tied.length > 1 ? r.tieSub(tied.map((x) => x.name).join(', ')) : r.winnerSub(top.score)}
      </T>

      <View style={styles.podium} accessibilityLabel={r.topThree}>
        {podium.map((row, k) => {
          const first = k === 1;
          return (
            <View key={row.name} style={{ flex: 1, alignItems: 'center', gap: 6 }}>
              <T font={first ? 'bodyBold' : 'bodySemi'} size={first ? 17 : 16} color={first ? colors.marigold : colors.text} numberOfLines={1}>
                {row.name}
              </T>
              <T font="displayBold" size={first ? 20 : 18} color={first ? colors.marigold : colors.textSoft}>
                {num(row.score, lang)}
              </T>
              <View style={[styles.step, { height: heights[k] }, first ? { backgroundColor: colors.marigold, borderWidth: 0 } : null]}>
                <T font="display" size={first ? 36 : 30} color={first ? colors.ink : colors.textMuted} style={{ lineHeight: 44 }}>
                  {num(rows.indexOf(row) + 1, lang)}
                </T>
              </View>
            </View>
          );
        })}
      </View>
      <View style={[sharedStyles.listRow, styles.fourth]}>
        <T font="bodyBold" size={15} color={colors.textMuted} style={{ width: 20 }}>
          {num(4, lang)}
        </T>
        <T size={16} style={{ flex: 1 }}>
          {rows[3].name}
        </T>
        <T font="displayBold" size={19}>
          {num(rows[3].score, lang)}
        </T>
      </View>

      <View style={[sharedStyles.row2, { marginTop: 'auto', alignSelf: 'stretch' }]}>
        <Button label={r.home} variant="ghost" height={56} onPress={onHome} style={{ flex: 1 }} />
        <Button label={r.again} height={56} onPress={() => dispatch({ type: 'start', settings, seats: game.players.map((name, i) => ({ name, bot: game.bot[i] })) })} style={{ flex: 2 }} />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  speech: {
    alignSelf: 'stretch',
    paddingVertical: 8,
    paddingHorizontal: 10,
    borderRadius: 14,
    borderBottomLeftRadius: 4,
    backgroundColor: colors.surfaceMuted,
  },
  speechInline: {
    alignSelf: 'flex-start',
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: 14,
    borderTopLeftRadius: 4,
    backgroundColor: colors.surfaceMuted,
  },
  thinker: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 14,
    borderRadius: radius.lg,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.line,
  },
  suspectLine: { flexDirection: 'row', alignItems: 'flex-start', gap: 10 },
  mySlip: {
    gap: 2,
    padding: 12,
    borderRadius: 16,
    borderWidth: 2,
    borderStyle: 'dashed',
    borderColor: colors.lineStrong,
  },
  sayOption: {
    minHeight: 52,
    justifyContent: 'center',
    paddingVertical: 8,
    paddingHorizontal: 14,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.lineStrong,
    backgroundColor: colors.surface,
  },
  sayOptionOn: { borderWidth: 2, borderColor: colors.marigold, backgroundColor: 'rgba(255,182,39,0.14)' },
  dots: { flexDirection: 'row', justifyContent: 'center', gap: 8, marginTop: 8 },
  dot: { width: 40, height: 6, borderRadius: radius.pill },
  top: { flex: 1, justifyContent: 'center', alignItems: 'stretch', paddingVertical: 16 },
  revealedRow: { flexDirection: 'row', gap: 10 },
  revealed: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 12,
    borderRadius: 16,
    borderWidth: 2,
  },
  suspects: { flexDirection: 'row', gap: 12 },
  suspect: {
    flex: 1,
    minHeight: 220,
    paddingVertical: 14,
    borderRadius: 24,
    borderWidth: 1,
    borderColor: colors.lineStrong,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    paddingHorizontal: 8,
  },
  suspectOn: { borderWidth: 3, borderColor: colors.coral, backgroundColor: 'rgba(255,107,107,0.14)' },
  check: {
    position: 'absolute',
    top: -10,
    right: -6,
    width: 26,
    height: 26,
    borderRadius: radius.pill,
    backgroundColor: colors.coral,
    alignItems: 'center',
    justifyContent: 'center',
  },
  hiddenSlip: {
    width: 84,
    height: 108,
    borderRadius: 14,
    backgroundColor: colors.surfaceMuted,
    borderWidth: 2,
    borderStyle: 'dashed',
    borderColor: colors.lineStrong,
    alignItems: 'center',
    justifyContent: 'center',
  },
  podium: { flexDirection: 'row', alignItems: 'flex-end', gap: 10, alignSelf: 'stretch', marginTop: 16 },
  step: {
    alignSelf: 'stretch',
    borderTopLeftRadius: 16,
    borderTopRightRadius: 16,
    borderBottomLeftRadius: 6,
    borderBottomRightRadius: 6,
    backgroundColor: colors.surfaceMuted,
    borderWidth: 1,
    borderColor: colors.lineStrong,
    alignItems: 'center',
    paddingTop: 10,
  },
  fourth: {
    alignSelf: 'stretch',
    borderRadius: 14,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.line,
  },
});
