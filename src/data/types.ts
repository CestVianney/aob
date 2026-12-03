// Spearhead data model.
// Content rule: we store numeric values, keywords, names and timings, but ability
// effects are PARAPHRASED SUMMARIES (never the verbatim GW text).

export type Phase =
  | 'deployment'
  | 'startOfRound'
  | 'startOfTurn'
  | 'hero'
  | 'movement'
  | 'shooting'
  | 'charge'
  | 'combat'
  | 'endOfTurn'
  | 'passive';

/** Whose turn, from the ability owner's point of view. */
export type TurnOwner = 'yours' | 'enemy' | 'any';

export type UsageLimit =
  | 'oncePerPhase'
  | 'oncePerPhaseArmy'
  | 'oncePerTurn'
  | 'oncePerBattle'
  | 'oncePerTurnArmy'
  | 'oncePerBattleArmy';

export interface Timing {
  phase: Phase;
  /** Other phases where it can also be used (e.g. a reaction to any attack: shooting and combat). */
  alsoPhases?: Phase[];
  turn: TurnOwner;
  limit?: UsageLimit;
  /** For reactions: what triggers it (summary). */
  reaction?: string;
  /** Only usable from this battle round onwards. */
  fromRound?: number;
  /** Only available up to this battle round (e.g. "start of the first battle round"). */
  toRound?: number;
}

export interface Ability {
  id: string;
  name: string;
  timing: Timing;
  /** Condition / target selection, summarised. */
  declare?: string;
  /** Effect, paraphrased. */
  effect: string;
  /** Value uncertain after extraction: check against the official card. */
  verify?: string;
  /** Only relevant while at least one friendly unit is still in reserve. */
  needsReserve?: boolean;
  /** Enhancement that sets the general's Health characteristic. */
  setsGeneralHealth?: number;
  /** Regiment ability that gives these units (by unit id) the REINFORCEMENTS keyword. */
  grantsReinforcementsTo?: string[];
}

export interface Weapon {
  name: string;
  type: 'ranged' | 'melee';
  range?: string;
  attacks: string;
  hit: string;
  wound: string;
  rend: string;
  damage: string;
  abilities: string[];
}

export interface Unit {
  id: string;
  name: string;
  move: string;
  health: number;
  save: string;
  control: number;
  ward?: string;
  keywords: string[];
  weapons: Weapon[];
  abilities: Ability[];
  /** Composition, e.g. "4 with Warhammer, 1 with Grandhammer". */
  composition?: string;
  verify?: string;
}

export interface SpearheadUnitEntry {
  unitId: string;
  models: number;
  isGeneral?: boolean;
  /** Not set up during deployment; arrives later (e.g. via a battle trait). */
  reserve?: boolean;
  /** This entry loses the REINFORCEMENTS keyword (e.g. a general taken from a regular unit). */
  noReinforcements?: boolean;}

export interface Counter {
  label: string;
  hint?: string;
  max?: number;
}

export interface Source {
  title: string;
  date: string;
  url: string;
}

export interface Spearhead {
  id: string;
  name: string;
  faction: string;
  /** One line of context, written by us. */
  summary: string;
  roster: SpearheadUnitEntry[];
  battleTraits: Ability[];
  regimentAbilities: Ability[];
  enhancements: Ability[];
  /** The player may send units of their choice into reserve (e.g. Skaven tunnels). */
  optionalReserve?: { label: string; max: number; deadlineRound?: number };
  /** Lasting abilities units can gain during the battle (e.g. Eye of the Gods), tracked per unit. */
  boons?: { title: string; options: Ability[]; /** Only these units (by unit id) can have them. */ unitIds?: string[] };
  /** An army-wide tally shown on the tracker (e.g. Song of the Hunt chords). */
  counter?: Counter;
  /** More tallies when one is not enough (e.g. one per hero). */
  extraCounters?: Counter[];
  source: Source;
}

export const PHASE_LABELS: Record<Phase, string> = {
  deployment: 'Deployment',
  startOfRound: 'Start of battle round',
  startOfTurn: 'Start of turn',
  hero: 'Hero phase',
  movement: 'Movement phase',
  shooting: 'Shooting phase',
  charge: 'Charge phase',
  combat: 'Combat phase',
  endOfTurn: 'End of turn',
  passive: 'Passive',
};

export const LIMIT_LABELS: Record<UsageLimit, string> = {
  oncePerPhase: 'Once per phase',
  oncePerPhaseArmy: 'Once per phase (army)',
  oncePerTurn: 'Once per turn',
  oncePerBattle: 'Once per battle',
  oncePerTurnArmy: 'Once per turn (army)',
  oncePerBattleArmy: 'Once per battle (army)',
};

export const TURN_LABELS: Record<TurnOwner, string> = {
  yours: 'Your turn',
  enemy: 'Enemy turn',
  any: 'Any turn',
};
