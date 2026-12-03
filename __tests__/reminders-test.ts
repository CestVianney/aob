// Rule reminders: what shows up at each step, and Call for Reinforcements once per turn.
import { spearheadById } from '../src/data/spearheads';
import { ruleReminders } from '../src/game/reminders';
import { reinforcedThisTurn, type GameState } from '../src/game/state';
import { roundSteps } from '../src/game/timeline';
import { apply, at, GNAWFEAST, newGame, scores, VIGILANT, YNDRASTA } from './helpers';

// Me going first: step 0 = start of round, 3 = my movement, 7 = my end of turn,
// 10 = enemy movement, 14 = enemy end of turn.
function reminders(game: GameState) {
  const sh = spearheadById(game.spearheadId)!;
  const step = roundSteps(game.firstPlayer[game.round - 1])[game.stepIndex];
  return ruleReminders(sh, game, step);
}
const ids = (game: GameState) => reminders(game).map((r) => r.id);
const text = (game: GameState, id: string) => reminders(game).find((r) => r.id === id)?.text ?? '';

// Indexes in the Vigilant Brotherhood roster.
const PROSECUTORS = 2;
const LIBERATORS = 3;

describe('start of round', () => {
  it('shows nothing special in round 1', () => {
    expect(ids(newGame())).toEqual([]);
  });

  it('flags my double turn and my underdog status', () => {
    const g = at(newGame(), 2, 0, { firstPlayer: ['opp', 'me', 'me', 'me'], score: scores([1], [3]) });
    expect(ids(g)).toEqual(['underdog', 'double-me']);
    expect(reminders(g).find((r) => r.id === 'double-me')?.tone).toBe('warn');
  });

  it('flags the opponent’s double turn, and no underdog on a tie', () => {
    const g = at(newGame(), 3, 0, { firstPlayer: ['opp', 'me', 'opp', 'me'], score: scores([1, 2], [2, 1]) });
    expect(ids(g)).toEqual(['double-opp']);
  });

  it('turns the double turn into a note when the underdog is 5+ behind', () => {
    const g = at(newGame(), 2, 0, { firstPlayer: ['opp', 'me', 'me', 'me'], score: scores([0], [6]) });
    const r = reminders(g).find((x) => x.id === 'double-me');
    expect(r?.tone).toBe('info');
    expect(r?.text).toContain('6 VP');
  });

  it('announces the last round', () => {
    expect(ids(at(newGame(), 4, 0))).toContain('last-round');
  });
});

describe('Call for Reinforcements', () => {
  const destroyed = (g: GameState) => at(g, 2, 3, { damage: { [PROSECUTORS]: 99, [LIBERATORS]: 99 } });

  it('lists my destroyed Reinforcements units in my movement phase', () => {
    const t = text(destroyed(newGame()), 'reinforcements');
    expect(t).toContain('Prosecutors');
    expect(t).toContain('Liberators');
  });

  it('only in the movement phase', () => {
    expect(ids(at(destroyed(newGame()), 2, 2))).not.toContain('reinforcements');
  });

  it('is once per turn: locked after use, available again next turn', () => {
    let g = apply(destroyed(newGame()), { type: 'reinforce', rosterIndex: PROSECUTORS });
    expect(g.damage[PROSECUTORS]).toBe(0);
    expect(reinforcedThisTurn(g)).toBe(true);
    expect(ids(g)).not.toContain('reinforcements');
    // A second unit in the same turn is refused.
    g = apply(g, { type: 'reinforce', rosterIndex: LIBERATORS });
    expect(g.reinforced).toEqual([PROSECUTORS]);
    // Next round, my movement phase again.
    g = at(g, 3, 3);
    expect(reinforcedThisTurn(g)).toBe(false);
    expect(text(g, 'reinforcements')).toContain('Liberators');
    expect(text(g, 'reinforcements')).not.toContain('Prosecutors');
  });

  it('a replacement unit can’t be replaced again', () => {
    let g = apply(destroyed(newGame()), { type: 'reinforce', rosterIndex: PROSECUTORS });
    g = apply(at(g, 3, 3, { damage: { ...g.damage, [PROSECUTORS]: 99 } }), { type: 'reinforce', rosterIndex: PROSECUTORS });
    expect(g.damage[PROSECUTORS]).toBe(99);
  });

  it('tracks the opponent’s once-per-turn use too', () => {
    let g = newGame(VIGILANT, { spearheadId: VIGILANT.spearheadId });
    g = at(g, 2, 10, { opp: { ...g.opp!, damage: { [PROSECUTORS]: 99, [LIBERATORS]: 99 } } });
    expect(text(g, 'reinforcements')).toContain('Your opponent');
    g = apply(g, { type: 'oppReinforce', rosterIndex: PROSECUTORS }, { type: 'oppReinforce', rosterIndex: LIBERATORS });
    expect(g.opp!.reinforced).toEqual([PROSECUTORS]);
    expect(ids(g)).not.toContain('reinforcements');
  });
});

describe('reserves', () => {
  it('lists my units still in reserve in my movement phase', () => {
    const g = at(newGame(YNDRASTA), 3, 3, { arrived: [2] });
    const t = text(g, 'reserve');
    expect(t).toContain('Yndrasta');
    expect(t).not.toContain('Annihilators');
  });

  it('warns in the deadline round of an optional reserve', () => {
    const OGORS = 5;
    let g = apply(newGame(GNAWFEAST), { type: 'toggleReserved', rosterIndex: OGORS });
    expect(ids(at(g, 2, 3))).toEqual(['reserve']);
    g = at(g, 3, 3);
    expect(ids(g)).toEqual(['reserve-deadline']);
    expect(text(g, 'reserve-deadline')).toContain('Rat Ogors');
  });
});

describe('end of turn', () => {
  it('reminds me of the cards in my hand', () => {
    expect(text(at(newGame(), 1, 7, { tacticHand: 2 }), 'tactics-hand')).toContain('2 battle tactic cards');
    expect(text(at(newGame(), 1, 7, { tacticHand: 1 }), 'tactics-hand')).toContain('1 battle tactic card:');
    expect(text(at(newGame(), 1, 7, { tacticHand: 0 }), 'tactics-hand')).toContain('No battle tactic cards');
  });

  it('says nothing about my cards at the end of the enemy turn', () => {
    expect(ids(at(newGame(), 1, 14))).toEqual([]);
  });

  it('flags the final turn of the game only', () => {
    expect(ids(at(newGame(), 4, 14))).toContain('final-turn');
    expect(ids(at(newGame(), 4, 7))).not.toContain('final-turn');
    expect(ids(at(newGame(), 3, 14))).not.toContain('final-turn');
  });

  it('shows nothing once the game is over', () => {
    expect(ids(at(newGame(), 4, 14, { finished: true }))).toEqual([]);
  });
});
