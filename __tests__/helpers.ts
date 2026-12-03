// Builds game states for the tests through the real reducer.
import { reducer, type GameState } from '../src/game/state';

type Action = Parameters<typeof reducer>[1];

export const VIGILANT = { spearheadId: 'sce-vigilant-brotherhood', regimentId: 'strike-where-needed', enhancementId: 'hallowed-scrolls' };
export const YNDRASTA = { spearheadId: 'sce-yndrastas-spearhead', regimentId: 'drive-them-back', enhancementId: 'the-prime-huntress' };
export const GNAWFEAST = { spearheadId: 'sk-gnawfeast-clawpack', regimentId: 'warpstone-laced-bullets', enhancementId: 'lead-the-seething-horde' };

export function newGame(army = VIGILANT, opp?: { spearheadId: string }): GameState {
  const g = reducer(null, { type: 'start', ...army, opp });
  if (!g) throw new Error('start failed');
  return g;
}

export function apply(game: GameState, ...actions: Action[]): GameState {
  return actions.reduce<GameState>((g, a) => {
    const next = reducer(g, a);
    if (!next) throw new Error(`${a.type} returned null`);
    return next;
  }, game);
}

/** Same game, moved to a round and step, with optional overrides. */
export function at(game: GameState, round: number, stepIndex: number, patch: Partial<GameState> = {}): GameState {
  return { ...game, round, stepIndex, ...patch };
}

/** Victory points per round for both players. */
export function scores(me: number[], opp: number[]): GameState['score'] {
  const pad = (a: number[]) => [...a, 0, 0, 0, 0].slice(0, 4);
  return { me: pad(me), opp: pad(opp) };
}
