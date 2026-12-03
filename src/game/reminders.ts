// Core-rule reminders triggered by the game state: double turns, the underdog,
// reinforcements, reserves, scoring and the last round. Rules paraphrased by us
// (see src/data/rules.ts); check the official rules for exact wording.
import { spearheadById, unitById } from '../data/spearheads';
import type { Spearhead } from '../data/types';
import { t, tn } from '../i18n';
import { hasReinforcements, isDestroyed, isInReserve, opponentGame, unitHealth } from './alerts';
import { reinforcedThisTurn, totalScore, type GameState } from './state';
import { ROUNDS, turnIndex, type Player, type Step } from './timeline';

export type Tone = 'warn' | 'info';

export interface Reminder {
  id: string;
  tone: Tone;
  text: string;
  /** Words that find the matching rule in Rules search. */
  rule?: string;
}

const other = (p: Player): Player => (p === 'me' ? 'opp' : 'me');

/** Underdog gap at which a double turn still allows drawing battle tactic cards. */
const UNDERDOG_DRAW_GAP = 5;

/** VP totals before the current battle round. */
export function totalsBefore(game: GameState): Record<Player, number> {
  const upTo = (p: Player) => totalScore(game.score[p].slice(0, game.round - 1));
  return { me: upTo('me'), opp: upTo('opp') };
}

/** Fewest victory points before this round; a tie means no underdog. */
export function underdog(game: GameState): { player: Player | null; gap: number } {
  const totals = totalsBefore(game);
  const gap = Math.abs(totals.me - totals.opp);
  return { player: totals.me < totals.opp ? 'me' : totals.opp < totals.me ? 'opp' : null, gap };
}

/**
 * Double turn: `p` went second last round and first this round. They draw no battle
 * tactic cards this round, unless they are the underdog by 5 VP or more.
 * `first` lets the caller ask "what if p went first?" before it is picked.
 */
export function drawCheck(game: GameState, p: Player, first: Player = game.firstPlayer[game.round - 1]) {
  const doubleTurn = game.round > 1 && first === p && game.firstPlayer[game.round - 2] === other(p);
  const totals = totalsBefore(game);
  const behind = totals[other(p)] - totals[p];
  return { doubleTurn, behind, allowed: !doubleTurn || behind >= UNDERDOG_DRAW_GAP };
}

function unitNames(sh: Spearhead, indexes: number[]) {
  return indexes.map((i) => unitById(sh.roster[i].unitId)?.name ?? '?').join(', ');
}

/** Destroyed units that can still be replaced with Call for Reinforcements. */
function reinforceable(sh: Spearhead, game: GameState): number[] {
  return sh.roster.flatMap((entry, i) => {
    const unit = unitById(entry.unitId);
    if (!unit || game.reinforced.includes(i) || !hasReinforcements(sh, game, entry, unit)) return [];
    return isDestroyed(game, i, unitHealth(sh, game, entry, unit), entry.models) ? [i] : [];
  });
}

export function ruleReminders(sh: Spearhead, game: GameState, step: Step): Reminder[] {
  if (game.finished) return [];
  const list: Reminder[] = [];
  const last = game.round === ROUNDS;

  if (step.phase === 'startOfRound') {
    // 6. Last round.
    if (last)
      list.push({ id: 'last-round', tone: 'warn', text: t('Last battle round: the game ends after the second turn.') });

    // 7. Underdog.
    const dog = underdog(game);
    if (game.round > 1 && dog.player)
      list.push({
        id: 'underdog',
        tone: 'info',
        text:
          dog.player === 'me'
            ? t('You are the underdog this round ({n} VP behind). Check the twist card and your abilities for underdog bonuses.', { n: dog.gap })
            : t('Your opponent is the underdog this round ({n} VP behind). Their twist card or abilities may give them a bonus.', { n: dog.gap }),
        rule: 'Underdog',
      });

    // 1. Double turn, for whoever is set to go first.
    for (const p of ['me', 'opp'] as Player[]) {
      const d = drawCheck(game, p);
      if (!d.doubleTurn) continue;
      list.push(
        d.allowed
          ? {
              id: `double-${p}`,
              tone: 'info',
              text:
                p === 'me'
                  ? t('Double turn, but you are the underdog by {n} VP: you still draw battle tactic cards.', { n: d.behind })
                  : t('Double turn for your opponent, but they are the underdog by {n} VP: they still draw battle tactic cards.', { n: d.behind }),
              rule: 'Seizing the initiative',
            }
          : {
              id: `double-${p}`,
              tone: 'warn',
              text:
                p === 'me'
                  ? t('Double turn: you went second last round and first now, so you draw no battle tactic cards this round.')
                  : t('Double turn: your opponent went second last round and first now, so they draw no battle tactic cards this round.'),
              rule: 'Seizing the initiative',
            },
      );
    }
  }

  if (step.phase === 'movement' && step.active) {
    // 3. Call for Reinforcements (once per turn, in your movement phase).
    const side = step.active === 'me' ? { sh, game } : (() => {
      const g = opponentGame(game);
      const s = game.opp && spearheadById(game.opp.spearheadId);
      return g && s ? { sh: s, game: g } : null;
    })();
    const units = side && !reinforcedThisTurn(side.game) ? reinforceable(side.sh, side.game) : [];
    if (side && units.length)
      list.push({
        id: 'reinforcements',
        tone: 'info',
        text:
          step.active === 'me'
            ? t('Call for Reinforcements (once per turn): you can bring back {units}.', { units: unitNames(side.sh, units) })
            : t('Your opponent can Call for Reinforcements this turn: {units}.', { units: unitNames(side.sh, units) }),
        rule: 'Call for Reinforcements',
      });

    // 4. My units still in reserve.
    if (step.active === 'me') {
      const waiting = sh.roster.flatMap((e, i) => (isInReserve(game, i, e) ? [i] : []));
      const deadline = sh.optionalReserve?.deadlineRound;
      const doomed = deadline === game.round ? waiting.filter((i) => game.reserved.includes(i)) : [];
      if (doomed.length)
        list.push({
          id: 'reserve-deadline',
          tone: 'warn',
          text: t('Last chance: {units} is destroyed if it has not arrived by the end of this battle round.', { units: unitNames(sh, doomed) }),
        });
      const rest = waiting.filter((i) => !doomed.includes(i));
      if (rest.length)
        list.push({
          id: 'reserve',
          tone: 'info',
          text: tn(rest.length, 'Still in reserve: {units}. Check if it can arrive this turn.', 'Still in reserve: {units}. Check which ones can arrive this turn.', {
            units: unitNames(sh, rest),
          }),
        });
    }
  }

  if (step.phase === 'endOfTurn' && step.active) {
    // 6. Final turn of the game.
    if (last && turnIndex(game.stepIndex) === 2)
      list.push({ id: 'final-turn', tone: 'warn', text: t('Final turn of the game: score everything you can now.') });

    // 5. My battle tactic cards.
    if (step.active === 'me')
      list.push(
        game.tacticHand > 0
          ? {
              id: 'tactics-hand',
              tone: 'info',
              text: tn(
                game.tacticHand,
                'You hold {n} battle tactic card: score it now if you completed it. A card is either scored or played as a command, never both.',
                'You hold {n} battle tactic cards: score the ones you completed now. A card is either scored or played as a command, never both.',
              ),
              rule: 'Battle tactic cards',
            }
          : { id: 'tactics-hand', tone: 'info', text: t('No battle tactic cards in hand: only objectives can score this turn.'), rule: 'Victory points' },
      );
  }

  return list;
}
