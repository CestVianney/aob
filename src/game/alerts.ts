import type { Ability, Spearhead, SpearheadUnitEntry, Unit } from '../data/types';
import { spearheadById, unitById } from '../data/spearheads';
import { turnIndex, type Step } from './timeline';
import { usedScope, type GameState } from './state';

export type AlertSource = 'trait' | 'regiment' | 'enhancement' | 'unit';

export interface Alert {
  key: string;
  ability: Ability;
  source: AlertSource;
  /** Unit name (for unit abilities and the enhancement). */
  unitName?: string;
  used: boolean;
}

export function abilityKey(source: AlertSource, abilityId: string, rosterIndex?: number) {
  return rosterIndex === undefined ? `${source}:${abilityId}` : `${source}:${rosterIndex}:${abilityId}`;
}

/** Does this ability apply at this step, from player "me"'s point of view? */
function matchesStep(ability: Ability, step: Step, round: number): boolean {
  const t = ability.timing;
  // Deployment happens before round 1: show those abilities at the very first step.
  if (t.phase === 'deployment') return round === 1 && step.phase === 'startOfRound';
  if (t.phase === 'passive' || (t.phase !== step.phase && !t.alsoPhases?.includes(step.phase))) return false;
  if (t.fromRound && round < t.fromRound) return false;
  if (t.toRound && round > t.toRound) return false;
  if (step.active === null || t.turn === 'any') return true;
  return t.turn === 'yours' ? step.active === 'me' : step.active === 'opp';
}

interface Candidate {
  ability: Ability;
  source: AlertSource;
  rosterIndex?: number;
  /** Display name, telling apart units that share a warscroll ("Rock-hurler (general)"). */
  unitName?: string;
  /** Warscroll name, used when one entry stands for every unit of that type. */
  baseName?: string;
  /** Gained during the battle by this specific unit. */
  boon?: boolean;
}

/** "Chaos Warriors (unit 2)" / "Rock-hurler (general)" when several roster entries share a warscroll. */
function rosterLabel(sh: Spearhead, index: number, name: string) {
  const entry = sh.roster[index];
  const twins = sh.roster.filter((e) => e.unitId === entry.unitId);
  if (twins.length < 2) return name;
  if (entry.isGeneral) return `${name} (general)`;
  const others = twins.filter((e) => !e.isGeneral);
  if (others.length < 2) return name;
  const nth = sh.roster.slice(0, index + 1).filter((e) => e.unitId === entry.unitId && !e.isGeneral).length;
  return `${name} (unit ${nth})`;
}

/** All abilities available to the army in the current state (living units only). */
export function activeAbilities(sh: Spearhead, game: GameState): Candidate[] {
  const waiting = sh.roster.some((e, i) => isInReserve(game, i, e));
  const list: Candidate[] = sh.battleTraits
    .filter((ability) => !ability.needsReserve || waiting)
    .map((ability) => ({ ability, source: 'trait' as const }));
  const regiment = sh.regimentAbilities.find((a) => a.id === game.regimentId);
  if (regiment) list.push({ ability: regiment, source: 'regiment' });

  sh.roster.forEach((entry, i) => {
    const unit = unitById(entry.unitId);
    if (!unit || isDestroyed(game, i, unitHealth(sh, game, entry, unit), entry.models) || !isOnBattlefield(game, i, entry)) return;
    const label = rosterLabel(sh, i, unit.name);
    unit.abilities.forEach((ability) =>
      list.push({ ability, source: 'unit', rosterIndex: i, unitName: label, baseName: unit.name }),
    );
    (game.boons[i] ?? []).forEach((boonId) => {
      const ability = sh.boons?.options.find((o) => o.id === boonId);
      if (ability) list.push({ ability, source: 'unit', rosterIndex: i, unitName: label, baseName: unit.name, boon: true });
    });
    if (entry.isGeneral) {
      const enh = sh.enhancements.find((a) => a.id === game.enhancementId);
      if (enh) list.push({ ability: enh, source: 'enhancement', unitName: unit.name });
    }
  });
  return list;
}

export function alertsForStep(sh: Spearhead, game: GameState, step: Step): Alert[] {
  const seen = new Set<string>();
  return activeAbilities(sh, game)
    .filter((c) => matchesStep(c.ability, step, game.round))
    .map((c) => {
      // Army-wide limits are shared by every unit with the ability: one alert, one usage key.
      const army = c.ability.timing.limit?.endsWith('Army');
      const key = abilityKey(c.source, c.ability.id, army ? undefined : c.rosterIndex);
      const unitName = army ? (c.baseName ?? c.unitName) : c.unitName;
      return { key, ability: c.ability, source: c.source, unitName, used: isUsed(game, key, c.ability) };
    })
    .filter((a) => {
      if (seen.has(a.key)) return false;
      seen.add(a.key);
      return true;
    });
}

/**
 * The game seen from the opponent's side, so the same alert logic works for their army:
 * their damage, their picks, all units on the battlefield, no usage tracking.
 */
export function opponentGame(game: GameState): GameState | null {
  const o = game.opp;
  const sh = o && spearheadById(o.spearheadId);
  if (!o || !sh) return null;
  return {
    ...game,
    spearheadId: o.spearheadId,
    regimentId: o.regimentId ?? '',
    enhancementId: o.enhancementId ?? '',
    damage: o.damage,
    reinforced: o.reinforced,
    reinforcedTurn: o.reinforcedTurn,
    arrived: sh.roster.map((_, i) => i),
    reserved: [],
    boons: {},
    usedBattle: [],
    usedTurn: [],
    usedPhase: [],
  };
}

/** Same step, seen from the other player ("your turn" for them is the enemy turn for us). */
export function mirrorStep(step: Step): Step {
  return { ...step, active: step.active === 'me' ? 'opp' : step.active === 'opp' ? 'me' : null };
}

export interface Upcoming {
  step: Step;
  round: number;
  /** True when it is the very next step (otherwise some empty steps come first). */
  immediate: boolean;
  alerts: Alert[];
}

/**
 * First step after the current one where abilities become available (still usable then),
 * looking ahead through the rest of this round, then the start of the next round.
 */
export function upcomingAlerts(sh: Spearhead, game: GameState, steps: Step[], rounds: number): Upcoming | null {
  const currentTurn = turnIndex(game.stepIndex);
  const candidates: { step: Step; round: number; sameTurn: boolean }[] = steps
    .slice(game.stepIndex + 1)
    .map((step, i) => ({ step, round: game.round, sameTurn: turnIndex(game.stepIndex + 1 + i) === currentTurn }));
  if (game.round < rounds) candidates.push({ step: { phase: 'startOfRound', active: null }, round: game.round + 1, sameTurn: false });

  for (const [i, c] of candidates.entries()) {
    // What the usage lists will look like then: phase limits reset each step, turn limits each turn.
    const then: GameState = { ...game, round: c.round, usedPhase: [], usedTurn: c.sameTurn ? game.usedTurn : [] };
    const alerts = alertsForStep(sh, then, c.step).filter((a) => !a.used);
    if (alerts.length) return { step: c.step, round: c.round, immediate: i === 0, alerts };
  }
  return null;
}

export function passivesFor(sh: Spearhead, game: GameState): Alert[] {
  const seen = new Set<string>();
  return activeAbilities(sh, game)
    .filter((c) => {
      const t = c.ability.timing;
      return t.phase === 'passive' && (!t.fromRound || game.round >= t.fromRound) && (!t.toRound || game.round <= t.toRound);
    })
    // Several units of the same type share one entry; boons belong to one specific unit.
    .map((c) => ({ ...c, unitName: c.boon ? c.unitName : (c.baseName ?? c.unitName) }))
    .filter((c) => {
      const k = `${c.source}:${c.unitName}:${c.ability.id}`;
      if (seen.has(k)) return false;
      seen.add(k);
      return true;
    })
    .map((c) => ({
      key: abilityKey(c.source, c.ability.id, c.rosterIndex),
      ability: c.ability,
      source: c.source,
      unitName: c.unitName,
      used: false,
    }));
}

export function isUsed(game: GameState, key: string, ability: Ability): boolean {
  const limit = ability.timing.limit;
  if (!limit) return false;
  const scope = usedScope(limit);
  const list = scope === 'battle' ? game.usedBattle : scope === 'phase' ? game.usedPhase : game.usedTurn;
  return list.includes(key);
}

/** Starts in reserve: fixed by the roster, or chosen by the player. */
export function startsInReserve(game: GameState, rosterIndex: number, entry: SpearheadUnitEntry) {
  return !!entry.reserve || game.reserved.includes(rosterIndex);
}

/** Reserve units only count once they have arrived. */
export function isOnBattlefield(game: GameState, rosterIndex: number, entry: SpearheadUnitEntry) {
  return !startsInReserve(game, rosterIndex, entry) || game.arrived.includes(rosterIndex);
}

export function isInReserve(game: GameState, rosterIndex: number, entry: SpearheadUnitEntry) {
  return !isOnBattlefield(game, rosterIndex, entry);
}

/** Health per model, including the general's enhancement if it changes it. */
export function unitHealth(sh: Spearhead, game: GameState, entry: SpearheadUnitEntry, unit: Unit) {
  if (!entry.isGeneral) return unit.health;
  const enh = sh.enhancements.find((a) => a.id === game.enhancementId);
  return enh?.setsGeneralHealth ?? unit.health;
}

export function maxDamage(health: number, models: number) {
  return health * models;
}

export function isDestroyed(game: GameState, rosterIndex: number, health: number, models: number) {
  return (game.damage[rosterIndex] ?? 0) >= maxDamage(health, models);
}

/** Models left: damage is allocated one model at a time. */
export function modelsLeft(game: GameState, rosterIndex: number, health: number, models: number) {
  const remaining = maxDamage(health, models) - (game.damage[rosterIndex] ?? 0);
  return Math.max(0, Math.ceil(remaining / health));
}

/** Can this roster entry be replaced via Call for Reinforcements? */
export function hasReinforcements(sh: Spearhead, game: GameState, entry: SpearheadUnitEntry, unit: Unit) {
  if (entry.noReinforcements) return false;
  const regiment = sh.regimentAbilities.find((r) => r.id === game.regimentId);
  return unit.keywords.includes('REINFORCEMENTS') || !!regiment?.grantsReinforcementsTo?.includes(unit.id);
}
