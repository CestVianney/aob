import type { Phase } from '../data/types';

export const ROUNDS = 4;

export type Player = 'me' | 'opp';

export interface Step {
  phase: Phase;
  /** Active player; null for the start of the battle round. */
  active: Player | null;
}

const TURN_PHASES: Phase[] = ['startOfTurn', 'hero', 'movement', 'shooting', 'charge', 'combat', 'endOfTurn'];

/** Steps of one battle round, depending on who goes first. */
export function roundSteps(first: Player): Step[] {
  const second: Player = first === 'me' ? 'opp' : 'me';
  return [
    { phase: 'startOfRound', active: null },
    ...TURN_PHASES.map((phase) => ({ phase, active: first })),
    ...TURN_PHASES.map((phase) => ({ phase, active: second })),
  ];
}

export const STEPS_PER_ROUND = 1 + TURN_PHASES.length * 2;

/** Player turn within the round (0 = start of round, 1 or 2). */
export function turnIndex(stepIndex: number): 0 | 1 | 2 {
  if (stepIndex === 0) return 0;
  return stepIndex <= TURN_PHASES.length ? 1 : 2;
}

/** Generic core-rules reminders, written by us. */
export const STEP_HINTS: Partial<Record<Phase, string>> = {
  startOfRound:
    'In order: priority (round 1: the attacker picks; later: priority roll), work out the underdog, draw the twist card, draw battle tactics, then start-of-round abilities.',
  startOfTurn: 'Start-of-turn effects.',
  hero: 'Hero abilities, prayers, spells.',
  movement: 'Normal moves, Run, Retreat.',
  shooting: 'Shoot with eligible units.',
  charge: 'Declare charges.',
  combat: 'Alternate fights, starting with the active player.',
  endOfTurn: 'Score victory points, end-of-turn effects.',
};
