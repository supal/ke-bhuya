import { shuffle } from '@/game/engine';

export type MafiaRole = 'mafia' | 'doctor' | 'police' | 'villager';
export type NightMode = 'pass' | 'voice';
export type VoiceStep = 'mafia' | 'doctor' | 'police';
export type Winner = 'village' | 'mafia';

export const MIN_PLAYERS = 5;
export const MAX_PLAYERS = 12;
export const MAFIA_OPTIONS = [1, 2, 3];
export const DISCUSS_OPTIONS = [120, 180, 300];

export type MafiaSettings = {
  players: string[];
  mafiaCount: number;
  doctor: boolean;
  police: boolean;
  nightMode: NightMode;
  /** Length of the day's discussion, in seconds. */
  discussSeconds: number;
};

/** How and when a player left the game. */
export type Fate = { how: 'night' | 'vote'; day: number } | null;

export type MafiaPhase = 'deal' | 'night' | 'morning' | 'day' | 'voteResult' | 'final';

export type MafiaState = {
  players: string[];
  roles: MafiaRole[];
  alive: boolean[];
  fates: Fate[];
  nightMode: NightMode;
  discussSeconds: number;
  phase: MafiaPhase;
  dealIndex: number;
  /** Night N comes before day N. */
  day: number;

  /** Pass-the-phone night: everyone alive takes a turn, in seat order. */
  turnOrder: number[];
  turn: number;
  /** Narrator night: the role being called. */
  voiceStep: VoiceStep;

  mafiaPicks: { by: number; target: number }[];
  save: number | null;
  check: number | null;

  killed: number | null;
  votedOut: number | null;
  winner: Winner | null;
};

export type MafiaAction =
  | { type: 'start'; settings: MafiaSettings }
  | { type: 'nextDeal' }
  /** Pass mode: the current player's choice (null for no choice). */
  | { type: 'turnDone'; target: number | null }
  /** Narrator mode: the called role's choice (null if nobody chose). */
  | { type: 'voiceDone'; target: number | null }
  /** After the morning news. */
  | { type: 'toDay' }
  /** The day's vote; null skips it. */
  | { type: 'vote'; target: number | null }
  /** After a vote result. */
  | { type: 'toNight' };

export function dealRoles(count: number, mafiaCount: number, doctor: boolean, police: boolean): MafiaRole[] {
  const roles: MafiaRole[] = [];
  for (let i = 0; i < mafiaCount; i++) roles.push('mafia');
  if (doctor) roles.push('doctor');
  if (police) roles.push('police');
  while (roles.length < count) roles.push('villager');
  return shuffle(roles);
}

export function aliveIndexes(s: Pick<MafiaState, 'alive'>) {
  return s.alive.flatMap((a, i) => (a ? [i] : []));
}

export function mafiaLeft(s: Pick<MafiaState, 'alive' | 'roles'>) {
  return s.roles.filter((r, i) => r === 'mafia' && s.alive[i]).length;
}

export function checkWinner(s: Pick<MafiaState, 'alive' | 'roles'>): Winner | null {
  const mafia = mafiaLeft(s);
  const others = aliveIndexes(s).length - mafia;
  if (mafia === 0) return 'village';
  if (mafia >= others) return 'mafia';
  return null;
}

/** The roles called in narrator mode, in order. */
export function voiceSteps(roles: MafiaRole[]): VoiceStep[] {
  return (['mafia', 'doctor', 'police'] as const).filter((r) => roles.includes(r));
}

/** Who `actor` may pick tonight: mafia can't pick mafia, others can't pick themselves (the doctor may). */
export function nightTargets(s: MafiaState, role: MafiaRole, actor: number | null): number[] {
  return aliveIndexes(s).filter((i) => {
    if (role === 'mafia') return s.roles[i] !== 'mafia';
    if (role === 'doctor') return true;
    return i !== actor;
  });
}

/** The mafia's victim: the most-picked target; a tie goes to the earliest pick. */
export function mafiaTarget(picks: { target: number }[]): number | null {
  if (picks.length === 0) return null;
  const counts = new Map<number, number>();
  for (const p of picks) counts.set(p.target, (counts.get(p.target) ?? 0) + 1);
  const best = Math.max(...counts.values());
  return picks.find((p) => counts.get(p.target) === best)!.target;
}

function startNight(s: MafiaState, day: number): MafiaState {
  return {
    ...s,
    phase: 'night',
    day,
    turnOrder: aliveIndexes(s),
    turn: 0,
    voiceStep: 'mafia',
    mafiaPicks: [],
    save: null,
    check: null,
    killed: null,
    votedOut: null,
  };
}

function endNight(s: MafiaState): MafiaState {
  const target = mafiaTarget(s.mafiaPicks);
  const killed = target != null && target !== s.save ? target : null;
  const alive = s.alive.map((a, i) => a && i !== killed);
  const fates = s.fates.map((f, i) => (i === killed ? { how: 'night' as const, day: s.day } : f));
  const next = { ...s, alive, fates, killed, phase: 'morning' as const };
  return { ...next, winner: checkWinner(next) };
}

/** Records one night choice for `actor` (a player index; null in narrator mode for the mafia as a group). */
function recordChoice(s: MafiaState, role: MafiaRole, actor: number | null, target: number | null): MafiaState {
  if (target == null || !nightTargets(s, role, actor).includes(target)) return s;
  if (role === 'mafia') return { ...s, mafiaPicks: [...s.mafiaPicks, { by: actor ?? -1, target }] };
  if (role === 'doctor') return { ...s, save: target };
  if (role === 'police') return { ...s, check: target };
  return s;
}

export function startMafia(settings: MafiaSettings): MafiaState {
  const players = settings.players.map((p) => p.trim());
  const base: MafiaState = {
    players,
    roles: dealRoles(players.length, settings.mafiaCount, settings.doctor, settings.police),
    alive: players.map(() => true),
    fates: players.map(() => null),
    nightMode: settings.nightMode,
    discussSeconds: settings.discussSeconds,
    phase: 'deal',
    dealIndex: 0,
    day: 1,
    turnOrder: [],
    turn: 0,
    voiceStep: 'mafia',
    mafiaPicks: [],
    save: null,
    check: null,
    killed: null,
    votedOut: null,
    winner: null,
  };
  return base;
}

export function mafiaReducer(state: MafiaState | null, action: MafiaAction): MafiaState | null {
  if (action.type === 'start') return startMafia(action.settings);
  if (!state) return state;

  switch (action.type) {
    case 'nextDeal':
      if (state.phase !== 'deal') return state;
      if (state.dealIndex + 1 < state.players.length) return { ...state, dealIndex: state.dealIndex + 1 };
      return startNight(state, 1);

    case 'turnDone': {
      if (state.phase !== 'night' || state.nightMode !== 'pass') return state;
      const actor = state.turnOrder[state.turn];
      const next = recordChoice(state, state.roles[actor], actor, action.target);
      if (state.turn + 1 < state.turnOrder.length) return { ...next, turn: state.turn + 1 };
      return endNight(next);
    }

    case 'voiceDone': {
      if (state.phase !== 'night' || state.nightMode !== 'voice') return state;
      const step = state.voiceStep;
      const holder = state.roles.findIndex((r, i) => r === step && state.alive[i]);
      const next = recordChoice(state, step, step === 'mafia' ? null : holder, holder < 0 ? null : action.target);
      const steps = voiceSteps(state.roles);
      const k = steps.indexOf(step);
      if (k + 1 < steps.length) return { ...next, voiceStep: steps[k + 1] };
      return endNight(next);
    }

    case 'toDay':
      if (state.phase !== 'morning') return state;
      return state.winner ? { ...state, phase: 'final' } : { ...state, phase: 'day' };

    case 'vote': {
      if (state.phase !== 'day') return state;
      if (action.target == null) return startNight(state, state.day + 1);
      if (!state.alive[action.target]) return state;
      const alive = state.alive.map((a, i) => a && i !== action.target);
      const fates = state.fates.map((f, i) => (i === action.target ? { how: 'vote' as const, day: state.day } : f));
      const next = { ...state, alive, fates, votedOut: action.target, phase: 'voteResult' as const };
      return { ...next, winner: checkWinner(next) };
    }

    case 'toNight':
      if (state.phase !== 'voteResult') return state;
      return state.winner ? { ...state, phase: 'final' } : startNight(state, state.day + 1);
  }
}

export type MafiaProblem = 'errCount' | 'errNames' | 'errDuplicate' | 'errTooManyMafia';

export function validateMafia(s: MafiaSettings): MafiaProblem | null {
  const names = s.players.map((p) => p.trim());
  if (names.length < MIN_PLAYERS || names.length > MAX_PLAYERS) return 'errCount';
  if (names.some((n) => !n)) return 'errNames';
  if (new Set(names.map((n) => n.toLowerCase())).size !== names.length) return 'errDuplicate';
  // The mafia must start outnumbered, or they win before the first night.
  if (s.mafiaCount * 2 >= names.length) return 'errTooManyMafia';
  return null;
}
