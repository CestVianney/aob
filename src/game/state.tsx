import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, useContext, useEffect, useReducer, useState, type ReactNode } from 'react';
import { ROUNDS, STEPS_PER_ROUND, turnIndex, type Player } from './timeline';

export interface GameState {
  spearheadId: string;
  regimentId: string;
  enhancementId: string;
  round: number; // 1..ROUNDS
  stepIndex: number; // 0..STEPS_PER_ROUND-1
  /** Who goes first, per round (index 0 = round 1). */
  firstPlayer: Player[];
  /** Victory points per round. */
  score: Record<Player, number[]>;
  /** Damage taken, per roster entry. */
  damage: Record<number, number>;
  usedBattle: string[];
  usedTurn: string[];
  /** Abilities used in the current step (once-per-phase limits). */
  usedPhase: string[];
  /** Roster indexes of reserve units that have arrived on the battlefield. */
  arrived: number[];
  /** Roster indexes the player chose to send into reserve (optional reserve rules). */
  reserved: number[];
  /** Roster indexes of units already replaced via Call for Reinforcements. */
  reinforced: number[];
  /** Turn (see turnKey) in which I last used Call for Reinforcements: once per turn. */
  reinforcedTurn?: string;
  /** Boon ids gained, per roster entry. */
  boons: Record<number, string[]>;
  /** Army tally (see Spearhead.counter). */
  counter: number;
  /** Extra tallies (see Spearhead.extraCounters). */
  extraCounters: number[];
  /** Battle tactic cards in my hand (0..3). */
  tacticHand: number;
  /** Rounds in which I already drew back up to 3 cards. */
  drawnRounds: number[];
  /** Cards played as commands (for the record). */
  commandsUsed: number;
  /** End-of-turn scoring already applied, keyed "round:stepIndex". */
  turnScores: Record<string, TurnScore>;
  /** Twist card drawn at the start of each battle round, keyed by round. */
  twists: Record<number, Twist>;
  /** Who controls each objective right now (see OBJECTIVES). */
  objectives: (Player | null)[];
  /** The opponent's army, if entered at setup. */
  opp?: OpponentState;
  /** When the game was started (ms): identifies it in the history. */
  startedAt: number;
  finished: boolean;
}

export interface OpponentState {
  spearheadId: string;
  /** Picked by the opponent before the battle; optional for us to enter. */
  regimentId?: string;
  enhancementId?: string;
  damage: Record<number, number>;
  reinforced: number[];
  /** Turn (see turnKey) in which they last used Call for Reinforcements. */
  reinforcedTurn?: string;
}

export interface Twist {
  name: string;
  /** What it does, in the player's own words. */
  note?: string;
}

export interface TurnScore {
  player: Player;
  /** Victory points added. */
  points: number;
  /** Battle tactic cards scored (taken out of my hand when the player is me). */
  tactics: number;
}

export const MAX_TACTIC_HAND = 3;

/** Identifies the current player turn: "round:turn" (turn 0 = start of round). */
export function turnKey(game: Pick<GameState, 'round' | 'stepIndex'>) {
  return `${game.round}:${turnIndex(game.stepIndex)}`;
}

/** Call for Reinforcements already used this turn (works on opponentGame too). */
export function reinforcedThisTurn(game: GameState) {
  return game.reinforcedTurn === turnKey(game);
}

/** Spearhead realm battlefields: objectives named after godbeasts (Dracothion in the centre). */
export const OBJECTIVES = ['Dracothion', 'Vulcatrix', 'Nagendra', 'Ignax', 'Behemat'];
const noObjectives = () => OBJECTIVES.map(() => null as Player | null);

/** How many objectives each side controls. */
export function objectiveCounts(game: GameState): Record<Player, number> {
  return {
    me: game.objectives.filter((o) => o === 'me').length,
    opp: game.objectives.filter((o) => o === 'opp').length,
  };
}

/** End-of-turn objective VP (Spearhead): 1 for holding 1+, 1 for 2+, 1 for holding more than the opponent. */
export function objectiveChecks(mine: number, theirs: number) {
  return { one: mine >= 1, two: mine >= 2, more: mine > theirs };
}

type Action =
  | {
      type: 'start';
      spearheadId: string;
      regimentId: string;
      enhancementId: string;
      opp?: { spearheadId: string; regimentId?: string; enhancementId?: string };
    }
  | { type: 'oppDamage'; rosterIndex: number; delta: number; max: number }
  | { type: 'oppReinforce'; rosterIndex: number }
  | { type: 'cycleObjective'; index: number }
  | { type: 'setTwist'; round: number; twist: Twist | null }
  | { type: 'next' }
  | { type: 'prev' }
  | { type: 'goto'; stepIndex: number }
  | { type: 'setFirst'; player: Player }
  | { type: 'score'; player: Player; delta: number }
  | { type: 'damage'; rosterIndex: number; delta: number; max: number }
  | { type: 'toggleUsed'; key: string; scope: UsedScope }
  | { type: 'toggleArrived'; rosterIndex: number }
  | { type: 'toggleReserved'; rosterIndex: number }
  | { type: 'reinforce'; rosterIndex: number }
  | { type: 'toggleBoon'; rosterIndex: number; boonId: string }
  | { type: 'counter'; delta: number; index?: number; max?: number }
  | { type: 'discardTactic' }
  | { type: 'drawTactics' }
  | { type: 'useCommand' }
  | { type: 'scoreTurn'; key: string; score: TurnScore }
  | { type: 'undoTurnScore'; key: string }
  | { type: 'reset' }
  | { type: 'load'; state: GameState | null };

export type UsedScope = 'battle' | 'turn' | 'phase';

/** Which used-list an ability's limit is tracked in. */
export function usedScope(limit: string): UsedScope {
  return limit.startsWith('oncePerBattle') ? 'battle' : limit.startsWith('oncePerPhase') ? 'phase' : 'turn';
}

const STORAGE_KEY = 'spearhead-game-v1';

const emptyScores = () => Array.from({ length: ROUNDS }, () => 0);

export function reducer(state: GameState | null, action: Action): GameState | null {
  // Older saves predate some fields.
  if (action.type === 'load')
    return action.state && {
      ...action.state,
      arrived: action.state.arrived ?? [],
      reserved: action.state.reserved ?? [],
      reinforced: action.state.reinforced ?? [],
      boons: action.state.boons ?? {},
      counter: action.state.counter ?? 0,
      extraCounters: action.state.extraCounters ?? [],
      usedPhase: action.state.usedPhase ?? [],
      tacticHand: action.state.tacticHand ?? MAX_TACTIC_HAND,
      drawnRounds: action.state.drawnRounds ?? [1],
      commandsUsed: action.state.commandsUsed ?? 0,
      turnScores: action.state.turnScores ?? {},
      objectives: action.state.objectives ?? noObjectives(),
      twists: action.state.twists ?? {},
      startedAt: action.state.startedAt ?? Date.now(),
    };
  if (action.type === 'reset') return null;
  if (action.type === 'start') {
    return {
      spearheadId: action.spearheadId,
      regimentId: action.regimentId,
      enhancementId: action.enhancementId,
      round: 1,
      stepIndex: 0,
      firstPlayer: Array.from({ length: ROUNDS }, () => 'me' as Player),
      score: { me: emptyScores(), opp: emptyScores() },
      damage: {},
      usedBattle: [],
      usedTurn: [],
      usedPhase: [],
      arrived: [],
      reserved: [],
      reinforced: [],
      boons: {},
      counter: 0,
      extraCounters: [],
      // Start of the first battle round: draw a hand of 3.
      tacticHand: MAX_TACTIC_HAND,
      drawnRounds: [1],
      commandsUsed: 0,
      turnScores: {},
      objectives: noObjectives(),
      twists: {},
      opp: action.opp ? { ...action.opp, damage: {}, reinforced: [] } : undefined,
      startedAt: Date.now(),
      finished: false,
    };
  }
  if (!state) return state;

  switch (action.type) {
    case 'next': {
      if (state.finished) return state;
      let { round, stepIndex } = state;
      const prevTurn = turnIndex(stepIndex);
      stepIndex += 1;
      if (stepIndex >= STEPS_PER_ROUND) {
        if (round >= ROUNDS) return { ...state, finished: true };
        round += 1;
        stepIndex = 0;
      }
      const turnChanged = turnIndex(stepIndex) !== prevTurn || stepIndex === 0;
      return { ...state, round, stepIndex, usedPhase: [], usedTurn: turnChanged ? [] : state.usedTurn };
    }
    case 'prev': {
      if (state.finished) return { ...state, finished: false };
      let { round, stepIndex } = state;
      stepIndex -= 1;
      if (stepIndex < 0) {
        if (round <= 1) return state;
        round -= 1;
        stepIndex = STEPS_PER_ROUND - 1;
      }
      return { ...state, round, stepIndex, usedPhase: [] };
    }
    case 'goto': {
      // Jump within the current battle round.
      const stepIndex = Math.min(STEPS_PER_ROUND - 1, Math.max(0, action.stepIndex));
      const turnChanged = turnIndex(stepIndex) !== turnIndex(state.stepIndex);
      return { ...state, stepIndex, finished: false, usedPhase: [], usedTurn: turnChanged ? [] : state.usedTurn };
    }
    case 'setFirst': {
      const firstPlayer = [...state.firstPlayer];
      firstPlayer[state.round - 1] = action.player;
      return { ...state, firstPlayer };
    }
    case 'score': {
      const arr = [...state.score[action.player]];
      arr[state.round - 1] = Math.max(0, arr[state.round - 1] + action.delta);
      return { ...state, score: { ...state.score, [action.player]: arr } };
    }
    case 'damage': {
      const cur = state.damage[action.rosterIndex] ?? 0;
      const next = Math.min(action.max, Math.max(0, cur + action.delta));
      return { ...state, damage: { ...state.damage, [action.rosterIndex]: next } };
    }
    case 'toggleUsed': {
      const field = action.scope === 'battle' ? 'usedBattle' : action.scope === 'phase' ? 'usedPhase' : 'usedTurn';
      const list = state[field];
      const updated = list.includes(action.key) ? list.filter((k) => k !== action.key) : [...list, action.key];
      return { ...state, [field]: updated };
    }
    case 'toggleArrived': {
      const i = action.rosterIndex;
      const arrived = state.arrived.includes(i) ? state.arrived.filter((x) => x !== i) : [...state.arrived, i];
      return { ...state, arrived };
    }
    case 'toggleReserved': {
      const i = action.rosterIndex;
      const on = state.reserved.includes(i);
      return {
        ...state,
        reserved: on ? state.reserved.filter((x) => x !== i) : [...state.reserved, i],
        arrived: state.arrived.filter((x) => x !== i),
      };
    }
    case 'reinforce': {
      // The replacement unit comes back at full strength.
      const i = action.rosterIndex;
      if (state.reinforced.includes(i) || reinforcedThisTurn(state)) return state;
      // The replacement is a fresh unit: it loses any boons the original had gained.
      return {
        ...state,
        damage: { ...state.damage, [i]: 0 },
        reinforced: [...state.reinforced, i],
        reinforcedTurn: turnKey(state),
        boons: { ...state.boons, [i]: [] },
      };
    }
    case 'counter': {
      const clamp = (v: number) => Math.min(action.max ?? Infinity, Math.max(0, v));
      if (!action.index) return { ...state, counter: clamp(state.counter + action.delta) };
      const extraCounters = [...state.extraCounters];
      extraCounters[action.index - 1] = clamp((extraCounters[action.index - 1] ?? 0) + action.delta);
      return { ...state, extraCounters };
    }
    case 'oppDamage': {
      if (!state.opp) return state;
      const cur = state.opp.damage[action.rosterIndex] ?? 0;
      const next = Math.min(action.max, Math.max(0, cur + action.delta));
      return { ...state, opp: { ...state.opp, damage: { ...state.opp.damage, [action.rosterIndex]: next } } };
    }
    case 'oppReinforce': {
      const opp = state.opp;
      if (!opp || opp.reinforced.includes(action.rosterIndex) || opp.reinforcedTurn === turnKey(state)) return state;
      return {
        ...state,
        opp: {
          ...opp,
          damage: { ...opp.damage, [action.rosterIndex]: 0 },
          reinforced: [...opp.reinforced, action.rosterIndex],
          reinforcedTurn: turnKey(state),
        },
      };
    }
    case 'cycleObjective': {
      // Nobody → me → opponent → nobody.
      const objectives = [...state.objectives];
      const cur = objectives[action.index];
      objectives[action.index] = cur === null ? 'me' : cur === 'me' ? 'opp' : null;
      return { ...state, objectives };
    }
    case 'setTwist': {
      const { [action.round]: _, ...rest } = state.twists;
      return { ...state, twists: action.twist ? { ...rest, [action.round]: action.twist } : rest };
    }
    case 'discardTactic':
      return { ...state, tacticHand: Math.max(0, state.tacticHand - 1) };
    case 'drawTactics':
      return {
        ...state,
        tacticHand: MAX_TACTIC_HAND,
        drawnRounds: state.drawnRounds.includes(state.round) ? state.drawnRounds : [...state.drawnRounds, state.round],
      };
    case 'useCommand':
      if (state.tacticHand === 0) return state;
      return { ...state, tacticHand: state.tacticHand - 1, commandsUsed: state.commandsUsed + 1 };
    case 'scoreTurn': {
      if (state.turnScores[action.key]) return state;
      const { player, points, tactics } = action.score;
      const arr = [...state.score[player]];
      arr[state.round - 1] += points;
      return {
        ...state,
        score: { ...state.score, [player]: arr },
        tacticHand: player === 'me' ? Math.max(0, state.tacticHand - tactics) : state.tacticHand,
        turnScores: { ...state.turnScores, [action.key]: action.score },
      };
    }
    case 'undoTurnScore': {
      const done = state.turnScores[action.key];
      if (!done) return state;
      const round = Number(action.key.split(':')[0]);
      const arr = [...state.score[done.player]];
      arr[round - 1] = Math.max(0, arr[round - 1] - done.points);
      const { [action.key]: _, ...turnScores } = state.turnScores;
      return {
        ...state,
        score: { ...state.score, [done.player]: arr },
        tacticHand: done.player === 'me' ? Math.min(MAX_TACTIC_HAND, state.tacticHand + done.tactics) : state.tacticHand,
        turnScores,
      };
    }
    case 'toggleBoon': {
      const cur = state.boons[action.rosterIndex] ?? [];
      const next = cur.includes(action.boonId) ? cur.filter((b) => b !== action.boonId) : [...cur, action.boonId];
      return { ...state, boons: { ...state.boons, [action.rosterIndex]: next } };
    }
  }
}

interface Ctx {
  game: GameState | null;
  loaded: boolean;
  dispatch: (a: Action) => void;
  /** Revert the last action (kept in memory for this session only). */
  undo: () => void;
  canUndo: boolean;
}

const GameContext = createContext<Ctx | null>(null);

const UNDO_DEPTH = 30;

interface History {
  game: GameState | null;
  past: (GameState | null)[];
}

function historyReducer(h: History, action: Action | { type: 'undo' }): History {
  if (action.type === 'undo') {
    if (!h.past.length) return h;
    return { game: h.past[h.past.length - 1], past: h.past.slice(0, -1) };
  }
  if (action.type === 'load') return { game: reducer(null, action), past: [] };
  const game = reducer(h.game, action);
  if (game === h.game) return h;
  return { game, past: [...h.past.slice(-(UNDO_DEPTH - 1)), h.game] };
}

export function GameProvider({ children }: { children: ReactNode }) {
  const [history, dispatchHistory] = useReducer(historyReducer, { game: null, past: [] });
  const game = history.game;
  const dispatch = dispatchHistory as (a: Action) => void;
  const undo = () => dispatchHistory({ type: 'undo' });
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    AsyncStorage.getItem(STORAGE_KEY)
      .then((raw) => dispatch({ type: 'load', state: raw ? (JSON.parse(raw) as GameState) : null }))
      .catch(() => {})
      .finally(() => setLoaded(true));
  }, []);

  useEffect(() => {
    if (!loaded) return;
    const p = game ? AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(game)) : AsyncStorage.removeItem(STORAGE_KEY);
    p.catch(() => {});
  }, [game, loaded]);

  return (
    <GameContext.Provider value={{ game, loaded, dispatch, undo, canUndo: history.past.length > 0 }}>
      {children}
    </GameContext.Provider>
  );
}

export function useGame() {
  const ctx = useContext(GameContext);
  if (!ctx) throw new Error('useGame must be used inside GameProvider');
  return ctx;
}

export const totalScore = (arr: number[]) => arr.reduce((a, b) => a + b, 0);
