// Core game rules: scoring, double turn, underdog, battle tactic cards, rounds.
import { drawCheck, underdog } from '../src/game/reminders';
import { objectiveChecks, objectiveCounts, MAX_TACTIC_HAND } from '../src/game/state';
import { apply, at, newGame, scores } from './helpers';

describe('objective scoring', () => {
  it('gives 1 VP for 1+, 1 for 2+, 1 for holding more', () => {
    expect(objectiveChecks(0, 0)).toEqual({ one: false, two: false, more: false });
    expect(objectiveChecks(1, 1)).toEqual({ one: true, two: false, more: false });
    expect(objectiveChecks(2, 1)).toEqual({ one: true, two: true, more: true });
    expect(objectiveChecks(1, 0)).toEqual({ one: true, two: false, more: true });
    expect(objectiveChecks(2, 3)).toEqual({ one: true, two: true, more: false });
  });

  it('cycles objective control nobody → me → opponent → nobody', () => {
    let g = newGame();
    g = apply(g, { type: 'cycleObjective', index: 0 });
    expect(g.objectives[0]).toBe('me');
    g = apply(g, { type: 'cycleObjective', index: 0 }, { type: 'cycleObjective', index: 1 });
    expect(objectiveCounts(g)).toEqual({ me: 1, opp: 1 });
    g = apply(g, { type: 'cycleObjective', index: 0 });
    expect(g.objectives[0]).toBeNull();
  });
});

describe('underdog', () => {
  it('is nobody when tied, as in round 1', () => {
    expect(underdog(newGame()).player).toBeNull();
    expect(underdog(at(newGame(), 2, 0, { score: scores([2], [2]) })).player).toBeNull();
  });

  it('is the player with fewer VP before this round', () => {
    const g = at(newGame(), 3, 0, { score: scores([1, 2, 9], [3, 3]) });
    // Round 3 VP (9) is not counted yet.
    expect(underdog(g)).toEqual({ player: 'me', gap: 3 });
  });
});

describe('double turn (seizing the initiative)', () => {
  const round2 = (first: 'me' | 'opp', me: number[], opp: number[]) =>
    at(newGame(), 2, 0, { firstPlayer: ['opp', first, 'me', 'me'], score: scores(me, opp) });

  it('never applies in round 1', () => {
    expect(drawCheck(newGame(), 'me')).toMatchObject({ doubleTurn: false, allowed: true });
  });

  it('blocks the draw for the player who went second then first', () => {
    expect(drawCheck(round2('me', [1], [3]), 'me')).toEqual({ doubleTurn: true, behind: 2, allowed: false });
  });

  it('still allows the draw for an underdog 5+ VP behind', () => {
    expect(drawCheck(round2('me', [0], [5]), 'me')).toMatchObject({ doubleTurn: true, allowed: true });
    expect(drawCheck(round2('me', [0], [4]), 'me')).toMatchObject({ doubleTurn: true, allowed: false });
  });

  it('does not apply to the player who went first both rounds', () => {
    const g = at(newGame(), 2, 0, { firstPlayer: ['me', 'me', 'me', 'me'] });
    expect(drawCheck(g, 'me').doubleTurn).toBe(false);
    expect(drawCheck(g, 'opp').doubleTurn).toBe(false);
  });

  it('applies to the opponent too', () => {
    const g = at(newGame(), 3, 0, { firstPlayer: ['opp', 'me', 'opp', 'me'] });
    expect(drawCheck(g, 'opp')).toMatchObject({ doubleTurn: true, allowed: false });
    expect(drawCheck(g, 'me').doubleTurn).toBe(false);
  });

  it('can answer "what if" before the first player is picked', () => {
    const g = round2('opp', [1], [1]);
    expect(drawCheck(g, 'me').doubleTurn).toBe(false);
    expect(drawCheck(g, 'me', 'me').doubleTurn).toBe(true);
  });
});

describe('battle tactic cards', () => {
  it('starts with a hand of 3', () => {
    expect(newGame().tacticHand).toBe(MAX_TACTIC_HAND);
  });

  it('a command uses a card; drawing refills to 3', () => {
    let g = apply(newGame(), { type: 'useCommand' }, { type: 'discardTactic' });
    expect(g.tacticHand).toBe(1);
    expect(g.commandsUsed).toBe(1);
    g = apply(at(g, 2, 0), { type: 'drawTactics' });
    expect(g.tacticHand).toBe(3);
    expect(g.drawnRounds).toContain(2);
  });

  it('can’t play a command with an empty hand', () => {
    const g = apply(newGame(), { type: 'useCommand' }, { type: 'useCommand' }, { type: 'useCommand' }, { type: 'useCommand' });
    expect(g.tacticHand).toBe(0);
    expect(g.commandsUsed).toBe(3);
  });

  it('scoring a tactic takes the card out of my hand, and undo puts it back', () => {
    let g = apply(at(newGame(), 1, 7), { type: 'scoreTurn', key: '1:7', score: { player: 'me', points: 3, tactics: 1 } });
    expect(g.score.me[0]).toBe(3);
    expect(g.tacticHand).toBe(2);
    // The same turn can't be scored twice.
    g = apply(g, { type: 'scoreTurn', key: '1:7', score: { player: 'me', points: 3, tactics: 1 } });
    expect(g.score.me[0]).toBe(3);
    g = apply(g, { type: 'undoTurnScore', key: '1:7' });
    expect(g.score.me[0]).toBe(0);
    expect(g.tacticHand).toBe(3);
  });
});

describe('rounds', () => {
  it('moves to the next round after both turns, and ends after round 4', () => {
    let g = newGame();
    for (let i = 0; i < 15; i++) g = apply(g, { type: 'next' });
    expect(g.round).toBe(2);
    expect(g.stepIndex).toBe(0);
    for (let i = 0; i < 15 * 3 - 1; i++) g = apply(g, { type: 'next' });
    expect(g.round).toBe(4);
    expect(g.finished).toBe(false);
    g = apply(g, { type: 'next' });
    expect(g.finished).toBe(true);
  });
});
