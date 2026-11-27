import * as Haptics from 'expo-haptics';
import { useKeepAwake } from 'expo-keep-awake';
import { useRouter } from 'expo-router';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';

import {
  CardChip,
  FootNote,
  HoldButton,
  initials,
  RevealCard,
  sharedStyles,
  TopBar,
  useCountdown,
  useQuitGuard,
} from '@/components/game';
import { Icon } from '@/components/Icon';
import { MAFIA_STYLE, NIGHT_BG } from '@/components/mafiaRoles';
import { Button, IconButton, Screen, T } from '@/components/ui';
import { useGame } from '@/game/GameContext';
import {
  aliveIndexes,
  mafiaLeft,
  nightTargets,
  voiceSteps,
  type MafiaRole,
  type MafiaState,
  type VoiceStep,
} from '@/game/mafia/engine';
import { useMafia } from '@/game/mafia/MafiaContext';
import { useNarrator, type Line } from '@/game/mafia/narrator';
import type { MafiaStrings } from '@/i18n/mafia';
import { colors, radius } from '@/theme';

type Say = (line: Line) => void;
type PhaseProps = { game: MafiaState; m: MafiaStrings; onQuit: () => void; say: Say };

export default function MafiaPlay() {
  useKeepAwake();
  const router = useRouter();
  const { lang } = useGame();
  const { game, m, end } = useMafia();
  const { quit, goHome } = useQuitGuard(end);
  const [muted, setMuted] = useState(false);
  const say = useNarrator(lang, !!game && game.nightMode === 'voice' && !muted);

  const hadGameOnMount = useRef(!!game);
  useEffect(() => {
    if (!hadGameOnMount.current) router.replace('/mafia/setup');
  }, [router]);

  if (!game) return null;
  const common = { game, m, onQuit: quit, say };
  const sound =
    game.nightMode === 'voice' ? (
      <IconButton
        icon={muted ? 'speakerOff' : 'speaker'}
        label={muted ? m.unmute : m.mute}
        onPress={() => setMuted((x) => !x)}
        color={colors.textMuted}
      />
    ) : null;

  switch (game.phase) {
    case 'deal':
      return <DealPhase key={`deal-${game.dealIndex}`} {...common} />;
    case 'night':
      return game.nightMode === 'pass' ? (
        <PassTurn key={`night-${game.day}-${game.turn}`} {...common} />
      ) : (
        <VoiceStepPhase key={`voice-${game.day}-${game.voiceStep}`} {...common} sound={sound} />
      );
    case 'morning':
      return <MorningPhase key={`morning-${game.day}`} {...common} />;
    case 'day':
      return <DayPhase key={`day-${game.day}`} {...common} />;
    case 'voteResult':
      return <VoteResultPhase key={`out-${game.day}`} {...common} />;
    case 'final':
      return <FinalPhase {...common} onHome={goHome} />;
  }
}

/* Deal: each player secretly sees their role ------------------------ */

function DealPhase({ game, m, onQuit }: PhaseProps) {
  const { t } = useGame();
  const { dispatch } = useMafia();
  const [holding, setHolding] = useState(false);
  const [seen, setSeen] = useState(false);

  const index = game.dealIndex;
  const role = game.roles[index];
  const style = MAFIA_STYLE[role];
  const isLast = index === game.players.length - 1;
  const partners = game.players.filter((_, i) => i !== index && game.roles[i] === 'mafia');

  return (
    <Screen>
      <TopBar label={m.playerOf(index + 1, game.players.length)} onQuit={onQuit} />
      <View style={styles.dots}>
        {game.players.map((p, i) => (
          <View key={p} style={[styles.dot, { backgroundColor: i < index ? colors.mint : i === index ? colors.marigold : colors.line }]} />
        ))}
      </View>

      <View style={styles.top}>
        {holding ? (
          <RevealCard color={style.color} tilt={-2}>
            <T font="bodyBold" size={13} color={colors.ink} style={{ position: 'absolute', top: 18, left: 22, opacity: 0.75 }}>
              {m.yourRole}
            </T>
            <Icon name={style.icon} size={84} color={colors.ink} strokeWidth={1.5} />
            <T font="display" size={56} color={colors.ink} style={{ lineHeight: 68 }}>
              {m.role[role]}
            </T>
            <T font="bodyMedium" size={15} color={colors.ink} style={sharedStyles.center}>
              {m.tip[role]}
            </T>
            {role === 'mafia' && <CardChip>{partners.length ? m.partners(partners.join(', ')) : m.noPartner}</CardChip>}
          </RevealCard>
        ) : (
          <View style={{ alignItems: 'center' }}>
            <T size={18} color={colors.textMuted}>
              {t.passTo}
            </T>
            <T
              font="display"
              size={60}
              color={colors.marigold}
              style={[sharedStyles.center, { lineHeight: 74 }]}
              numberOfLines={1}
              adjustsFontSizeToFit
            >
              {game.players[index]}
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
          sub={m.toRead}
          holding={holding}
          onPressIn={() => {
            setHolding(true);
            setSeen(true);
          }}
          onPressOut={() => setHolding(false)}
        />
        {seen && !holding ? (
          <Button
            label={isLast ? m.seenStart : m.seenPass}
            icon="arrow"
            variant="outline"
            onPress={() => dispatch({ type: 'nextDeal' })}
            style={{ alignSelf: 'stretch' }}
          />
        ) : (
          <FootNote text={m.releaseHides} />
        )}
      </View>
    </Screen>
  );
}

/* Night, pass-the-phone: everyone alive takes a secret turn --------- */

function PassTurn({ game, m, onQuit }: PhaseProps) {
  const { dispatch } = useMafia();
  const [stage, setStage] = useState<'handover' | 'choose' | 'checked'>('handover');
  const [picked, setPicked] = useState<number | null>(null);

  const actor = game.turnOrder[game.turn];
  const name = game.players[actor];
  const role = game.roles[actor];
  const isLast = game.turn === game.turnOrder.length - 1;
  const label = `${m.nightOf(game.day)} · ${m.turnOf(game.turn + 1, game.turnOrder.length)}`;

  if (stage === 'handover') {
    return (
      <Screen bg={NIGHT_BG}>
        <TopBar label={label} onQuit={onQuit} />
        <View style={[styles.top, { alignItems: 'center', gap: 8 }]}>
          <Icon name="moon" size={72} color="#C9C2FF" strokeWidth={1.6} />
          <T
            font="display"
            size={40}
            color={colors.marigold}
            style={[sharedStyles.center, { lineHeight: 52 }]}
            numberOfLines={2}
            adjustsFontSizeToFit
          >
            {m.giveTo(name)}
          </T>
          <T size={16} color={colors.textSoft}>
            {m.giveSub}
          </T>
        </View>
        <Button label={m.itsMe(name)} icon="eye" variant="outline" onPress={() => setStage('choose')} />
      </Screen>
    );
  }

  if (stage === 'checked' && picked != null) {
    const isMafia = game.roles[picked] === 'mafia';
    return (
      <Screen bg={NIGHT_BG}>
        <TopBar label={label} onQuit={onQuit} />
        <View style={styles.top}>
          <RevealCard color={isMafia ? colors.coral : colors.mint} tilt={-2}>
            <Icon name={isMafia ? 'hat' : 'shield'} size={84} color={colors.ink} strokeWidth={1.5} />
            <T font="display" size={40} color={colors.ink} style={[sharedStyles.center, { lineHeight: 52 }]}>
              {isMafia ? m.checkIs(game.players[picked]) : m.checkNot(game.players[picked])}
            </T>
            <T font="bodyMedium" size={15} color={colors.ink}>
              {m.checkSub}
            </T>
          </RevealCard>
        </View>
        <Button
          label={isLast ? m.doneLast : m.doneTurn}
          icon="arrow"
          variant="outline"
          onPress={() => dispatch({ type: 'turnDone', target: picked })}
        />
      </Screen>
    );
  }

  const targets = nightTargets(game, role, actor);
  const partnerPicks = role === 'mafia' ? game.mafiaPicks : [];
  const partners = role === 'mafia' ? aliveIndexes(game).filter((i) => i !== actor && game.roles[i] === 'mafia') : [];

  function confirm() {
    if (picked == null) return;
    Haptics.selectionAsync().catch(() => {});
    if (role === 'police') setStage('checked');
    else dispatch({ type: 'turnDone', target: picked });
  }

  return (
    <Screen bg={NIGHT_BG}>
      <TopBar
        label={label}
        onQuit={onQuit}
        right={
          <View style={[styles.roleTag, { backgroundColor: MAFIA_STYLE[role].color }]}>
            <T font="bodyBold" size={13} color={colors.ink}>
              {m.youAre(m.role[role])}
            </T>
          </View>
        }
      />
      <ScrollView contentContainerStyle={{ gap: 14, paddingBottom: 12 }} showsVerticalScrollIndicator={false}>
        <View style={{ gap: 2 }}>
          <T size={16} color={colors.textSoft}>
            {m.yourTurn(name)}
          </T>
          <T font="display" size={32} style={{ lineHeight: 42 }} accessibilityRole="header">
            {m.ask[role]}
          </T>
        </View>

        {partnerPicks.map((p) => (
          <View key={p.by} style={styles.partnerPick}>
            <Icon name="hat" size={20} color={colors.coralText} />
            <T size={14} style={{ flex: 1 }}>
              {m.partnerPicked(game.players[p.by], game.players[p.target])}
            </T>
          </View>
        ))}

        <PlayerGrid
          game={game}
          options={targets}
          extra={partners}
          extraTag={m.partnerTag}
          picked={picked}
          onPick={setPicked}
          tone={role === 'mafia' ? colors.coral : MAFIA_STYLE[role].color}
          label={m.ask[role]}
        />

        <FootNote icon="eyeOff" text={role === 'villager' ? m.villagerNote : m.sameScreen} />
      </ScrollView>

      <Button
        label={picked == null ? m.pickOne : m.confirm(game.players[picked])}
        variant={role === 'mafia' ? 'danger' : 'primary'}
        icon="arrow"
        disabled={picked == null}
        onPress={confirm}
      />
    </Screen>
  );
}

/* Night, narrator: the phone calls each role in turn ---------------- */

const WAKE: Record<VoiceStep, Line> = { mafia: 'mafia_wake', doctor: 'doctor_wake', police: 'police_wake' };
const SLEEP: Record<VoiceStep, Line> = { mafia: 'mafia_sleep', doctor: 'doctor_sleep', police: 'police_sleep' };

function VoiceStepPhase({ game, m, onQuit, say, sound }: PhaseProps & { sound: ReactNode }) {
  const { dispatch } = useMafia();
  const [picked, setPicked] = useState<number | null>(null);
  const [checked, setChecked] = useState(false);
  const [closing, setClosing] = useState(false);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);

  const step = game.voiceStep;
  const steps = voiceSteps(game.roles);
  const holder = game.roles.findIndex((r, i) => r === step && game.alive[i]);
  const nobody = holder < 0; // the role's player has died: keep up the act, then move on
  const targets = nobody ? [] : nightTargets(game, step, step === 'mafia' ? null : holder);
  const tone = MAFIA_STYLE[step].color;

  const later = (fn: () => void, ms: number) => {
    timers.current.push(setTimeout(fn, ms));
  };

  useEffect(() => {
    const own = timers.current;
    if (step === steps[0]) {
      say('night');
      own.push(setTimeout(() => say(WAKE[step]), 3600));
    } else {
      say(WAKE[step]);
    }
    if (nobody) {
      const wait = 6000 + Math.random() * 3000;
      own.push(setTimeout(() => say(SLEEP[step]), wait));
      own.push(setTimeout(() => dispatch({ type: 'voiceDone', target: null }), wait + 2600));
    }
    return () => own.forEach(clearTimeout);
    // Runs once per step: this component is keyed by night and step.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function close() {
    if (picked == null) return;
    if (step === 'police' && !checked) {
      setChecked(true);
      return;
    }
    setClosing(true);
    say(SLEEP[step]);
    later(() => dispatch({ type: 'voiceDone', target: picked }), 2600);
  }

  const result =
    step === 'police' && checked && picked != null
      ? game.roles[picked] === 'mafia'
        ? m.checkIs(game.players[picked])
        : m.checkNot(game.players[picked])
      : null;

  return (
    <Screen bg="#07060F">
      <TopBar label={`${m.nightOf(game.day)} · ${m.voiceMode}`} onQuit={onQuit} right={sound} />
      <View style={styles.dots}>
        {steps.map((s) => (
          <View key={s} style={[styles.stepDot, { backgroundColor: s === step ? tone : '#241F45' }]} />
        ))}
      </View>

      <View style={[styles.top, { alignItems: 'center', gap: 14 }]}>
        <View style={[styles.voiceRing, { borderColor: `${tone}73`, backgroundColor: `${tone}1A` }]}>
          <Icon name={nobody || closing ? 'moon' : 'speaker'} size={52} color={MAFIA_STYLE[step].text} strokeWidth={1.8} />
        </View>
        <T font="display" size={36} color={MAFIA_STYLE[step].text} style={[sharedStyles.center, { lineHeight: 46 }]}>
          {m.wake[step]}
        </T>
        {result && picked != null ? (
          <View style={[styles.resultPill, { backgroundColor: game.roles[picked] === 'mafia' ? colors.coral : colors.mint }]}>
            <T font="display" size={26} color={colors.ink} style={[sharedStyles.center, { lineHeight: 34 }]}>
              {result}
            </T>
          </View>
        ) : (
          <T size={16} color={colors.textSoft} style={[sharedStyles.center, { lineHeight: 24 }]}>
            {m.wakeSub[step]}
          </T>
        )}
      </View>

      {nobody || closing ? (
        <FootNote icon="eyeOff" text={m.waiting} />
      ) : (
        <View style={{ gap: 10 }}>
          {!checked && (
            <View style={styles.voicePanel}>
              <T size={14} color={colors.textMuted}>
                {m.tapName(m.role[step])}
              </T>
              <PlayerGrid game={game} options={targets} picked={picked} onPick={setPicked} tone={tone} label={m.ask[step]} compact />
            </View>
          )}
          <Button
            label={step === 'police' && !checked ? (picked == null ? m.pickOne : m.confirm(game.players[picked])) : m.sleep}
            variant={step === 'mafia' ? 'danger' : 'primary'}
            disabled={picked == null}
            height={56}
            onPress={close}
          />
        </View>
      )}
    </Screen>
  );
}

/* Morning news ------------------------------------------------------- */

function MorningPhase({ game, m, onQuit, say }: PhaseProps) {
  const { dispatch } = useMafia();
  const killed = game.killed;

  useEffect(() => {
    say('morning');
    const id = setTimeout(() => say(killed == null ? 'nobody_died' : 'someone_died'), 3000);
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning).catch(() => {});
    return () => clearTimeout(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <Screen>
      <TopBar label={m.dayOf(game.day)} onQuit={onQuit} />
      <ScrollView contentContainerStyle={{ gap: 18, paddingBottom: 12 }} showsVerticalScrollIndicator={false}>
        <View style={{ alignItems: 'center', gap: 4 }}>
          <Icon name="sun" size={72} color={colors.marigold} strokeWidth={1.8} />
          <T font="display" size={38} color={colors.marigold} style={{ lineHeight: 48 }} accessibilityRole="header">
            {m.morning}
          </T>
          <T size={16} color={colors.textSoft}>
            {m.morningSub}
          </T>
        </View>

        <View style={[sharedStyles.panel, { alignItems: 'center', padding: 22, borderRadius: 28 }]}>
          {killed == null ? (
            <>
              <Icon name="medic" size={56} color={MAFIA_STYLE.doctor.text} strokeWidth={1.8} />
              <T font="display" size={28} color={colors.mint} style={{ lineHeight: 38 }}>
                {m.nobodyDied}
              </T>
              <T size={15} color={colors.textMuted} style={sharedStyles.center}>
                {m.nobodyDiedSub}
              </T>
            </>
          ) : (
            <>
              <View style={styles.deadAvatar}>
                <T font="display" size={32} color={colors.textMuted} style={{ lineHeight: 42 }}>
                  {initials(game.players[killed])}
                </T>
                <View style={styles.strike} />
              </View>
              <T font="display" size={28} style={[sharedStyles.center, { lineHeight: 38 }]}>
                {m.died(game.players[killed])}
              </T>
              <T size={15} color={colors.textMuted} style={sharedStyles.center}>
                {m.diedSub(game.players[killed])}
              </T>
            </>
          )}
        </View>

        <Counts game={game} m={m} />
      </ScrollView>

      <Button
        label={game.winner ? m.seeResult : m.startDiscuss(game.discussSeconds)}
        icon="play"
        onPress={() => dispatch({ type: 'toDay' })}
      />
    </Screen>
  );
}

function Counts({ game, m }: { game: MafiaState; m: MafiaStrings }) {
  return (
    <View style={sharedStyles.row2}>
      <View style={styles.countTile}>
        <T size={13} color={colors.textMuted}>
          {m.aliveCount}
        </T>
        <T font="display" size={28} color={colors.mint} style={{ lineHeight: 36 }}>
          {m.people(aliveIndexes(game).length)}
        </T>
      </View>
      <View style={styles.countTile}>
        <T size={13} color={colors.textMuted}>
          {m.mafiaCountLeft}
        </T>
        <T font="display" size={28} color={colors.coralText} style={{ lineHeight: 36 }}>
          {m.people(mafiaLeft(game))}
        </T>
      </View>
    </View>
  );
}

/* Day: discussion timer and the vote ------------------------------- */

function DayPhase({ game, m, onQuit, say }: PhaseProps) {
  const { dispatch } = useMafia();
  const [picked, setPicked] = useState<number | null>(null);
  const left = useCountdown(game.discussSeconds);
  const alive = aliveIndexes(game);

  useEffect(() => {
    say('discuss');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useEffect(() => {
    if (left === 0) say('vote');
  }, [left, say]);

  return (
    <Screen>
      <TopBar
        label={m.dayAlive(game.day, alive.length)}
        onQuit={onQuit}
        right={
          <View style={[styles.timerPill, left === 0 && { borderColor: colors.coral, backgroundColor: 'rgba(255,107,107,0.14)' }]}>
            <Icon name="clock" size={16} color={left === 0 ? colors.coralText : colors.mint} strokeWidth={2.4} />
            <T font="displayBold" size={17} color={left === 0 ? colors.coralText : colors.mint}>
              {left === 0 ? m.timeUp : m.timeLeft(left)}
            </T>
          </View>
        }
      />
      <ScrollView contentContainerStyle={{ gap: 14, paddingBottom: 12 }} showsVerticalScrollIndicator={false}>
        <View style={{ alignItems: 'center', gap: 2, paddingTop: 4 }}>
          <T font="display" size={34} color={colors.coral} style={{ lineHeight: 44 }} accessibilityRole="header">
            {m.whoIsMafia}
          </T>
          <T size={15} color={colors.textSoft} style={sharedStyles.center}>
            {m.voteSub}
          </T>
        </View>

        <PlayerGrid game={game} options={alive} showDead picked={picked} onPick={setPicked} tone={colors.coral} label={m.pickLabel} />

        <Button label={m.skipVote} variant="ghost" height={48} onPress={() => dispatch({ type: 'vote', target: null })} />
      </ScrollView>

      <Button
        label={picked == null ? m.pickOne : m.voteOut(game.players[picked])}
        variant="danger"
        disabled={picked == null}
        onPress={() => {
          if (picked == null) return;
          Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning).catch(() => {});
          dispatch({ type: 'vote', target: picked });
        }}
      />
    </Screen>
  );
}

function VoteResultPhase({ game, m, onQuit }: PhaseProps) {
  const { dispatch } = useMafia();
  const out = game.votedOut!;
  return (
    <Screen>
      <TopBar label={m.dayOf(game.day)} onQuit={onQuit} />
      <View style={[styles.top, { gap: 18 }]}>
        <View style={[sharedStyles.panel, { alignItems: 'center', padding: 22, borderRadius: 28 }]}>
          <View style={styles.deadAvatar}>
            <T font="display" size={32} color={colors.textMuted} style={{ lineHeight: 42 }}>
              {initials(game.players[out])}
            </T>
            <View style={styles.strike} />
          </View>
          <T font="display" size={30} style={[sharedStyles.center, { lineHeight: 40 }]} accessibilityRole="header">
            {m.votedOut(game.players[out])}
          </T>
          <T size={15} color={colors.textMuted} style={sharedStyles.center}>
            {m.votedOutSub}
          </T>
        </View>
        <Counts game={game} m={m} />
      </View>
      <Button
        label={game.winner ? m.seeResult : m.nextNight}
        icon={game.winner ? 'arrow' : undefined}
        onPress={() => dispatch({ type: 'toNight' })}
      />
    </Screen>
  );
}

/* Final: winner and everyone's real role --------------------------- */

function FinalPhase({ game, m, say, onHome }: PhaseProps & { onHome: () => void }) {
  const { dispatch, settings } = useMafia();
  const village = game.winner === 'village';
  const order = [...game.players.keys()].sort((a, b) => {
    const rank = (r: MafiaRole) => ['mafia', 'doctor', 'police', 'villager'].indexOf(r);
    return rank(game.roles[a]) - rank(game.roles[b]) || a - b;
  });

  useEffect(() => {
    say(village ? 'village_wins' : 'mafia_wins');
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <Screen>
      <ScrollView contentContainerStyle={{ gap: 14, paddingBottom: 12 }} showsVerticalScrollIndicator={false}>
        <T font="bodySemi" size={15} color={colors.textMuted} style={sharedStyles.center}>
          {m.gameOver(game.day)}
        </T>
        <View style={{ alignItems: 'center', gap: 4 }}>
          <Icon name={village ? 'house' : 'hat'} size={68} color={village ? colors.mint : colors.coral} strokeWidth={1.6} />
          <T
            font="display"
            size={38}
            color={village ? colors.mint : colors.coral}
            style={[sharedStyles.center, { lineHeight: 48 }]}
            accessibilityRole="header"
          >
            {village ? m.villageWins : m.mafiaWins}
          </T>
          <T size={15} color={colors.textSoft}>
            {village ? m.villageWinsSub : m.mafiaWinsSub}
          </T>
        </View>

        <T font="bodySemi" size={15} color={colors.textMuted} accessibilityRole="header">
          {m.whoWasWho}
        </T>
        <View style={sharedStyles.list}>
          {order.map((i, k) => {
            const fate = game.fates[i];
            const role = game.roles[i];
            return (
              <View key={i} style={[sharedStyles.listRow, { minHeight: 50 }, k < order.length - 1 && sharedStyles.divider]}>
                <T
                  font="bodySemi"
                  size={16}
                  color={fate ? colors.textMuted : colors.text}
                  style={[{ flex: 1 }, fate ? { textDecorationLine: 'line-through' } : null]}
                  numberOfLines={1}
                >
                  {game.players[i]}
                </T>
                <T size={12} color={fate ? colors.textMuted : '#8AF0C2'}>
                  {fate ? (fate.how === 'night' ? m.fateNight(fate.day) : m.fateVote(fate.day)) : m.fateAlive}
                </T>
                <View style={[styles.rolePill, { backgroundColor: MAFIA_STYLE[role].color }]}>
                  <T font="bodyBold" size={13} color={colors.ink}>
                    {m.role[role]}
                  </T>
                </View>
              </View>
            );
          })}
        </View>
      </ScrollView>

      <View style={sharedStyles.row2}>
        <Button label={m.home} variant="ghost" height={56} onPress={onHome} style={{ flex: 1 }} />
        <Button label={m.again} height={56} onPress={() => dispatch({ type: 'start', settings })} style={{ flex: 2 }} />
      </View>
    </Screen>
  );
}

/* Player picker ------------------------------------------------------ */

function PlayerGrid({
  game,
  options,
  extra = [],
  extraTag,
  showDead,
  picked,
  onPick,
  tone,
  label,
  compact,
}: {
  game: MafiaState;
  options: number[];
  /** Shown greyed out with `extraTag` (the mafia's partners). */
  extra?: number[];
  extraTag?: string;
  /** Also show dead players, greyed out. */
  showDead?: boolean;
  picked: number | null;
  onPick: (i: number) => void;
  tone: string;
  label: string;
  compact?: boolean;
}) {
  const shown = game.players
    .map((_, i) => i)
    .filter((i) => options.includes(i) || extra.includes(i) || (showDead && !game.alive[i]));

  return (
    <View style={styles.grid} accessibilityRole="radiogroup" accessibilityLabel={label}>
      {shown.map((i) => {
        const enabled = options.includes(i);
        const on = picked === i;
        const dead = !game.alive[i];
        const note = !enabled ? (dead ? null : extraTag) : null;
        return (
          <Pressable
            key={i}
            accessibilityRole="radio"
            accessibilityState={{ checked: on, disabled: !enabled }}
            accessibilityLabel={game.players[i]}
            disabled={!enabled}
            onPress={() => {
              onPick(i);
              Haptics.selectionAsync().catch(() => {});
            }}
            style={[
              styles.cell,
              compact && { height: 50 },
              !enabled && styles.cellOff,
              on && { borderWidth: 2, borderColor: tone, backgroundColor: `${tone}29` },
            ]}
          >
            <View style={[styles.avatar, { backgroundColor: enabled ? colors.avatars[i % colors.avatars.length] : colors.surfaceMuted }]}>
              <T font="bodyBold" size={14} color={enabled ? colors.ink : colors.textMuted}>
                {initials(game.players[i])}
              </T>
            </View>
            <View style={{ flex: 1 }}>
              <T
                font={on ? 'bodyBold' : 'bodySemi'}
                size={16}
                color={enabled ? colors.text : colors.textMuted}
                numberOfLines={1}
                style={dead ? { textDecorationLine: 'line-through' } : null}
              >
                {game.players[i]}
              </T>
              {note ? (
                <T size={12} color={colors.coralText} style={{ lineHeight: 16 }}>
                  {note}
                </T>
              ) : null}
            </View>
            {on && (
              <View style={[styles.check, { backgroundColor: tone }]}>
                <Icon name="check" size={13} color={colors.ink} strokeWidth={3.4} />
              </View>
            )}
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  dots: { flexDirection: 'row', justifyContent: 'center', gap: 6, marginTop: 8, flexWrap: 'wrap' },
  dot: { width: 24, height: 6, borderRadius: radius.pill },
  stepDot: { flex: 1, height: 6, borderRadius: radius.pill },
  top: { flex: 1, justifyContent: 'center', alignItems: 'stretch', paddingVertical: 16 },
  roleTag: { paddingHorizontal: 12, paddingVertical: 3, borderRadius: radius.pill },
  partnerPick: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 10,
    paddingHorizontal: 14,
    borderRadius: 14,
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: colors.coral,
    backgroundColor: 'rgba(255,107,107,0.10)',
  },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  cell: {
    width: '48%',
    flexGrow: 1,
    height: 62,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 12,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.lineStrong,
    backgroundColor: colors.surface,
  },
  cellOff: { backgroundColor: 'transparent', borderStyle: 'dashed', borderColor: colors.line },
  avatar: { width: 34, height: 34, borderRadius: radius.pill, alignItems: 'center', justifyContent: 'center' },
  check: { width: 22, height: 22, borderRadius: radius.pill, alignItems: 'center', justifyContent: 'center' },
  voiceRing: {
    width: 140,
    height: 140,
    borderRadius: radius.pill,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  voicePanel: { gap: 10, padding: 14, borderRadius: 18, backgroundColor: '#110F24', borderWidth: 1, borderColor: '#241F45' },
  deadAvatar: {
    width: 80,
    height: 80,
    borderRadius: radius.pill,
    backgroundColor: colors.surfaceMuted,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  strike: {
    position: 'absolute',
    width: 96,
    height: 5,
    borderRadius: 3,
    backgroundColor: colors.coral,
    transform: [{ rotate: '45deg' }],
  },
  countTile: {
    flex: 1,
    padding: 14,
    borderRadius: 18,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.line,
  },
  timerPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    height: 36,
    paddingHorizontal: 12,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.mint,
    backgroundColor: 'rgba(61,220,151,0.14)',
  },
  resultPill: { paddingHorizontal: 22, paddingVertical: 8, borderRadius: radius.lg },
  rolePill: { width: 84, alignItems: 'center', paddingVertical: 3, borderRadius: radius.pill },
});
